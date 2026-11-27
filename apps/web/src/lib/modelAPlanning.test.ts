import assert from "node:assert/strict";
import test from "node:test";
import { CITIES_DATABASE } from "@/lib/knowledgeBase";
import { haversineKm, itineraryDays, shortestRoute, suggestedActivityIds, suggestedStops } from "@/lib/modelAPlanning";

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

test("the route finds the shortest open path after Colombo", () => {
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
    const cities = ["colombo", ...order];
    return cities.slice(1).reduce((distance, id, index) =>
      distance + haversineKm(city(cities[index]), city(id)), 0);
  }));
  assert.equal(route.distanceKm, Math.round(minimum));
});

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
