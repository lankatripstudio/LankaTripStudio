import assert from "node:assert/strict";
import test from "node:test";
import { CITIES_DATABASE, generateExpertItinerary } from "@/lib/knowledgeBase";
import { dayTripFrom, planDestinations, stayProfile, targetDestinationCount, tooManyPinned } from "@/lib/expertEngine";
import { assessRoute, maxDestinations } from "@/lib/routeFeasibility";
import type { PaceType, TourPreferences } from "@/types/travel";

function prefs(overrides: Partial<TourPreferences>): TourPreferences {
  return {
    planningType: "experience", duration: "", durationDays: 10, startDate: "2026-12-10", adults: 2, children: 0,
    childrenAges: [], tier: "Medium", interests: ["Cultural & Heritage"], selectedDestinations: [],
    flightArrivalTime: "10:00", arrivalDayPreference: "decide_later", arrivalColomboActivities: [],
    departureDayPreference: "airport_direct", departureTime: "", departureActivities: [], pace: "Moderate",
    mealPlan: "Half Board", specialRequirements: "", user: { name: "", email: "", phone: "" }, ...overrides,
  };
}

test("interest mode picks cities that match the interests", () => {
  const plan = planDestinations({ totalDays: 8, pace: "Moderate", interests: ["Wildlife & Safari"], pinned: [], mode: "experience" }, CITIES_DATABASE);
  assert.ok(plan.stops.length > 0);
  for (const stop of plan.stops) assert.ok(stop.city.primaryInterests.includes("Wildlife & Safari")
    || stop.city.places.some((place) => /wildlife|safari|whale|leopard|elephant/i.test(`${place.category} ${place.name}`)), stop.city.name);
});

test("'I know cities' keeps the user's picks and fills the missing destinations", () => {
  for (const days of [8, 12, 15]) {
    const plan = planDestinations({ totalDays: days, pace: "Fast", interests: [], pinned: ["Kandy"], mode: "destination" }, CITIES_DATABASE);
    assert.ok(plan.stops.some((stop) => stop.city.name === "Kandy" && stop.pinned));
    assert.equal(plan.stops.length, Math.min(targetDestinationCount(days, "Fast"), CITIES_DATABASE.length - 1), `days ${days}`);
    assert.ok(plan.autoAdded.length >= 1);
  }
});

test("auto-filled cities stay close (Haversine) to the picked ones", () => {
  // Picked Galle in the south: the first auto-added city should be a southern neighbour, not Sigiriya.
  const plan = planDestinations({ totalDays: 5, pace: "Fast", interests: ["Beaches & Relaxation"], pinned: ["Galle"], mode: "destination" }, CITIES_DATABASE);
  assert.equal(plan.autoAdded[0]?.name, "Mirissa");
});

test("pace changes how many cities and how long each stay is", () => {
  const plan = (pace: PaceType) => planDestinations({ totalDays: 10, pace, interests: ["Cultural & Heritage", "Nature & Scenery"], pinned: [], mode: "experience" }, CITIES_DATABASE);
  const avg = (pace: PaceType) => { const stops = plan(pace).stops; return stops.reduce((sum, stop) => sum + stop.nights, 0) / stops.length; };
  assert.ok(plan("Relaxed").stops.length < plan("Fast").stops.length);
  assert.ok(avg("Relaxed") > avg("Fast"));
});

test("generated itineraries always fill every day and stay feasible", () => {
  for (const pace of ["Relaxed", "Moderate", "Fast"] as PaceType[]) for (const days of [3, 5, 7, 10, 14, 21]) {
    for (const mode of ["experience", "destination"] as const) {
      const plan = generateExpertItinerary(prefs({ durationDays: days, pace, planningType: mode,
        selectedDestinations: mode === "destination" ? ["Ella"] : [] }));
      assert.equal(plan.length, days);
      assert.equal(plan[0].city, "Colombo");
      const cities = [...new Set(plan.slice(1).map((day) => day.city))].filter((name) => name !== "Colombo");
      assert.ok(cities.length <= maxDestinations(days));
      const catalogCities = cities.map((name) => CITIES_DATABASE.find((city) => city.name === name)!);
      assert.equal(assessRoute(catalogCities.map((c) => ({ id: c.id, name: c.name, lat: c.lat, lng: c.lng })), days).errors.length, 0);
      // No place is suggested twice in one trip.
      const names = plan.flatMap((day) => day.suggestedActivities);
      assert.equal(new Set(names).size, names.length, `${pace} ${days} ${mode}`);
      if (mode === "destination") assert.ok(cities.includes("Ella"));
    }
  }
});

test("Relaxed follows the city's day priority: Galle (2) gives Day 1 Galle, Day 2 Galle, then another place", () => {
  const plan = generateExpertItinerary(prefs({ durationDays: 8, pace: "Relaxed", planningType: "destination",
    selectedDestinations: ["Galle"], interests: [] }));
  const galleDays = plan.filter((day) => day.city === "Galle").map((day) => day.dayNumber);
  assert.ok(galleDays.length >= 2, "Galle gets its 2-day priority");
  assert.deepEqual(galleDays, galleDays.map((_, index) => galleDays[0] + index), "Galle days are consecutive");
  const next = plan[galleDays.at(-1)!];
  assert.ok(next && next.city !== "Galle" || galleDays.at(-1) === plan.length, "then the trip moves on");
});

test("Relaxed stays longer than Packed in the same city, and interests add a day", () => {
  const stay = (pace: PaceType, interests: string[]) => planDestinations({ totalDays: 10, pace, interests,
    pinned: ["Kandy"], mode: "destination" }, CITIES_DATABASE).stops.find((stop) => stop.city.name === "Kandy")!.nights;
  assert.ok(stay("Relaxed", []) > stay("Fast", []));
  assert.ok(stay("Relaxed", ["Cultural & Heritage"]) >= stay("Relaxed", ["Beaches & Relaxation"]));
});

test("Packed visits more cities and more sights per day than Relaxed", () => {
  const run = (pace: PaceType) => generateExpertItinerary(prefs({ durationDays: 10, pace, interests: ["Cultural & Heritage", "Nature & Scenery"] }));
  const cities = (pace: PaceType) => new Set(run(pace).map((day) => day.city)).size;
  const sights = (pace: PaceType) => run(pace).slice(1, -1).map((day) => day.suggestedActivities.length);
  const average = (pace: PaceType) => sights(pace).reduce((a, b) => a + b, 0) / sights(pace).length;
  assert.ok(cities("Fast") > cities("Relaxed"));
  assert.ok(average("Fast") > average("Relaxed"));
  assert.ok(Math.max(...sights("Relaxed")) <= 2);
  assert.ok(Math.max(...sights("Fast")) <= 4);
});

test("picking only a far city (Sigiriya) is fixed by adding a stop in between instead of failing", () => {
  for (const pace of ["Relaxed", "Moderate", "Fast"] as PaceType[]) {
    const plan = planDestinations({ totalDays: 7, pace, interests: [], pinned: ["Sigiriya"], mode: "destination" }, CITIES_DATABASE);
    assert.deepEqual(plan.errors, [], pace);
    assert.ok(plan.stops.some((stop) => stop.city.name === "Sigiriya" && stop.pinned));
    assert.ok(plan.autoAdded.length >= 1);
    const days = generateExpertItinerary(prefs({ durationDays: 7, pace, planningType: "destination", selectedDestinations: ["Sigiriya"], interests: [] }));
    assert.equal(days.length, 7);
  }
});

test("too many picked cities is still reported, and a 3-day trip to a far city alone is rejected clearly", () => {
  assert.ok(tooManyPinned(["Kandy", "Galle"], 3, CITIES_DATABASE));
  assert.ok(!tooManyPinned(["Kandy"], 3, CITIES_DATABASE));
  assert.throws(() => generateExpertItinerary(prefs({ durationDays: 3, planningType: "destination", selectedDestinations: ["Yala"], interests: [] })));
});

test("trips up to 16 days have no empty sightseeing days and no city beyond its maximum stay", () => {
  const interestSets = [["Cultural & Heritage", "Nature & Scenery"], ["Wildlife & Safari", "Beaches & Relaxation"], ["Beaches & Relaxation"]];
  for (const pace of ["Relaxed", "Moderate", "Fast"] as PaceType[]) for (let days = 4; days <= 16; days++) for (const interests of interestSets) {
    const plan = generateExpertItinerary(prefs({ durationDays: days, pace, interests }));
    const middle = plan.slice(1, -1);
    assert.ok(middle.every((day) => day.suggestedActivities.length > 0), `${pace} ${days} ${interests}`);
    const counts = new Map<string, number>();
    middle.forEach((day) => counts.set(day.city, (counts.get(day.city) ?? 0) + 1));
    for (const [name, count] of counts) assert.ok(count <= stayProfile(CITIES_DATABASE.find((city) => city.name === name)!).maxNights, `${name} ${count}`);
  }
});

test("a city that runs out of sights gets a nearby day trip instead of an empty day", () => {
  const ella = CITIES_DATABASE.find((city) => city.name === "Ella")!;
  const trip = dayTripFrom(ella, CITIES_DATABASE, new Set(["colombo", "ella"]), new Set(), ["Nature & Scenery"], "Moderate");
  assert.ok(trip);
  assert.ok(trip!.km <= 75);
  assert.notEqual(trip!.city.name, "Ella");
});
