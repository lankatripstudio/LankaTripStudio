import assert from "node:assert/strict";
import test from "node:test";
import { CITIES_DATABASE, generateExpertItinerary } from "@/lib/knowledgeBase";
import type { TourPreferences } from "@/types/travel";
import { itineraryDays, shortestRoute, suggestedActivityIds, suggestedStops } from "@/lib/modelAPlanning";
import { CMB, COLOMBO, haversineKm as routeHaversine, maxDestinations, assessRoute } from "@/lib/routeFeasibility";

test("suggested interest routes fit the selected duration and schedule each chosen activity", () => {
  for (const duration of [7, 10, 14]) {
    const interests = ["Cultural & Heritage", "Nature & Scenery"];
    const stops = suggestedStops(interests, duration);
    const activities = suggestedActivityIds(stops, interests);
    const route = shortestRoute(stops);
    const days = itineraryDays(route.stops, interests, "2026-12-01", activities);

    assert.equal(stops.reduce((sum, stop) => sum + stop.stayNights, 0), duration - 1);
    assert.equal(days.length, duration);
    assert.equal(route.stops[0].cityId, "colombo");
    assert.deepEqual(new Set(route.stops.map((stop) => stop.cityId)).size, stops.length);
    assert.equal(days[0].date, "2026-12-01");
    assert.equal(days.at(-1)?.date, new Date(Date.UTC(2026, 11, duration)).toISOString().slice(0, 10));
    const scheduled = days.flatMap((day) => day.activities);
    const chosen = CITIES_DATABASE.flatMap((city) => city.places).filter((place) => activities.includes(place.id));
    for (const place of chosen) assert.equal(scheduled.filter((name) => name === place.name).length, 1);
  }
});

test("the route finds the shortest Colombo-to-CMB path", () => {
  const stops = ["colombo", "kandy", "sigiriya", "ella"].map((cityId) =>
    ({ cityId, stayNights: 2, priority: 2 as const }));
  const route = shortestRoute(stops);
  const sameStopsDifferentOrder = shortestRoute([...stops].reverse());
  assert.equal(route.stops[0].cityId, "colombo");
  assert.equal(route.distanceKm, sameStopsDifferentOrder.distanceKm);
  assert.deepEqual(route.stops.map((stop) => stop.cityId), sameStopsDifferentOrder.stops.map((stop) => stop.cityId));
  const city = (id: string) => CITIES_DATABASE.find((item) => item.id === id)!;
  const permutations = [
    ["kandy", "sigiriya", "ella"], ["kandy", "ella", "sigiriya"],
    ["sigiriya", "kandy", "ella"], ["sigiriya", "ella", "kandy"],
    ["ella", "kandy", "sigiriya"], ["ella", "sigiriya", "kandy"],
  ];
  const minimum = Math.min(...permutations.map((order) => {
    const cities = [COLOMBO, ...order.map((id) => ({ id, name: city(id).name, lat: city(id).lat, lng: city(id).lng })), CMB];
    return cities.slice(1).reduce((distance, destination, index) => distance + routeHaversine(cities[index], destination), 0);
  }));
  assert.equal(route.distanceKm, Math.round(minimum));
});

test("duration caps and road-adjusted route limits are enforced", () => {
  assert.deepEqual([1, 3, 4, 5, 6, 8, 9, 11, 12, 14, 15, 20].map(maxDestinations),
    [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7]);
  const cities = ["kandy", "sigiriya", "ella", "galle"].map((id) => ({
    id, name: cityById(id).name, lat: cityById(id).lat, lng: cityById(id).lng,
  }));
  const tooMany = assessRoute(cities, 7);
  assert.match(tooMany.errors.join(" "), /at most 3 destinations/);
  const shortRoute = assessRoute(cities.slice(0, 2), 7);
  assert.equal(shortRoute.ordered[0].name, "Colombo");
  assert.equal(shortRoute.legs.at(-1)?.to, "Bandaranaike International Airport (CMB)");
  assert.ok(shortRoute.legs.every((leg) => leg.roadKm >= leg.directKm));
});

function cityById(id: string) { return CITIES_DATABASE.find((city) => city.id === id)!; }

test("arrival day reflects visit, rest, and flexible choices without extending the trip", () => {
  const interests = ["Cultural & Heritage"];
  const stops = shortestRoute(suggestedStops(interests, 7)).stops;
  const chosen = suggestedActivityIds(stops, interests);
  const visits = ["Gangaramaya Temple", "Galle Face Green"];
  const visitDays = itineraryDays(stops, interests, "2026-12-01", chosen,
    { arrivalDayPreference: "visit", arrivalColomboActivities: visits });
  assert.equal(visitDays.length, 7);
  assert.equal(visitDays[0].city, "Colombo");
  assert.equal(visitDays[0].title, "Arrival in Colombo");
  assert.deepEqual(visitDays[0].activities, visits);

  for (const preference of ["rest", "decide_later"] as const) {
    const days = itineraryDays(stops, interests, "2026-12-01", chosen,
      { arrivalDayPreference: preference, arrivalColomboActivities: [] });
    assert.equal(days.length, 7);
    assert.equal(days[0].city, "Colombo");
    assert.deepEqual(days[0].activities, []);
    assert.match(days[0].title, preference === "rest" ? /Rest & Recovery Day/ : /Flexible Day/);
  }
});

test("the final day follows the departure choice", () => {
  const interests = ["Cultural & Heritage"];
  const stops = shortestRoute(suggestedStops(interests, 7)).stops;
  const selected = suggestedActivityIds(stops, interests);
  const direct = itineraryDays(stops, interests, "2026-12-01", selected, undefined,
    { departureDayPreference: "airport_direct", departureTime: "", departureActivities: [] });
  assert.equal(direct.length, 7);
  assert.deepEqual(direct.at(-1)?.activities, []);
  assert.match(direct.at(-1)?.title ?? "", /Direct transfer to Bandaranaike/);
  const visit = itineraryDays(stops, interests, "2026-12-01", selected, undefined,
    { departureDayPreference: "visit", departureTime: "18:00", departureActivities: ["Morning walk"] });
  assert.deepEqual(visit.at(-1)?.activities, ["Morning walk"]);
  assert.match(visit.at(-1)?.afternoon ?? "", /Transfer to Bandaranaike International Airport/);
});

test("Model B keeps the departure day free of sightseeing on a direct airport transfer", () => {
  const preferences: TourPreferences = {
    planningType: "destination", duration: "3 Days", durationDays: 3, startDate: "2026-12-01",
    adults: 2, children: 0, childrenAges: [], tier: "Medium", interests: ["Cultural & Heritage"], selectedDestinations: ["Kandy"],
    flightArrivalTime: "10:00", arrivalDayPreference: "visit", arrivalColomboActivities: ["Gangaramaya Temple"],
    departureDayPreference: "airport_direct", departureTime: "", departureActivities: [],
    pace: "Moderate", activityDensity: "balanced", physicalIntensity: "Moderate",
    mealPlan: "Half Board", specialRequirements: "", user: { name: "", email: "", phone: "" },
  };
  const days = generateExpertItinerary(preferences);
  assert.equal(days.length, 3);
  assert.deepEqual(days[0].suggestedActivities, ["Gangaramaya Temple"]);
  assert.equal(days[1].city, "Kandy");
  assert.equal(days[2].city, "Kandy");
  assert.deepEqual(days.at(-1)?.places, []);
  assert.deepEqual(days.at(-1)?.suggestedActivities, []);
  assert.match(days.at(-1)?.description ?? "", /Direct transfer to Bandaranaike/);
});
