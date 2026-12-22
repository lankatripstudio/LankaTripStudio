import assert from "node:assert/strict";
import test from "node:test";
import { generatedLocations, groupByDestination } from "@/lib/destinationOrder";

const catalog = [{ slug: "ella", name: "Ella" }, { slug: "kandy", name: "Kandy" }, { slug: "colombo", name: "Colombo" }];

test("generated days determine first-visit order, independent of catalog or preference order", () => {
  assert.deepEqual(generatedLocations([{ city: "Colombo" }, { city: " Kandy " }, { city: "kandy" }, { city: "Ella" }, { city: "Colombo" }], catalog), [catalog[2], catalog[1], catalog[0]]);
});

test("missing, malformed, duplicate and unknown locations are safe without inventing a route", () => {
  for (const input of [null, undefined, {}, "Kandy", []]) assert.deepEqual(generatedLocations(input, catalog), []);
  assert.deepEqual(generatedLocations([null, {}, { city: 42 }, { city: " " }, { city: "Unknown Town" }, { city: "unknown town" }], catalog), [{ slug: "unknown-town", name: "Unknown Town" }]);
});

test("partial catalog entries retain the generated location and a usable identity", () => {
  const partial = [null, { name: "Kandy" }, { slug: "ella" }] as unknown as typeof catalog;
  assert.deepEqual(generatedLocations([{ city: "Kandy" }, { city: "Ella" }], partial), [catalog[1], catalog[0]]);
});

test("activities stay associated with their actual destination and preserve within-stop order", () => {
  const activities = [
    { slug: "ella-walk", destinations: [catalog[0]] },
    { slug: "kandy-temple", destinations: [catalog[1]] },
    { slug: "other", destinations: [{ slug: "galle", name: "Galle" }] },
    { slug: "kandy-garden", destinations: [catalog[1]] },
  ];
  const groups = groupByDestination(activities, [catalog[1], catalog[0]], (item) => item.destinations);
  assert.deepEqual(groups.map((group) => [group.location.slug, group.items.map((item) => item.slug)]), [["kandy", ["kandy-temple", "kandy-garden"]], ["ella", ["ella-walk"]]]);
});

test("duplicate and multi-location listings appear once at the earliest matching generated stop", () => {
  const activity = { slug: "shared", destinations: [catalog[0], catalog[1]] };
  const groups = groupByDestination([activity, activity], [catalog[1], catalog[0]], (item) => item.destinations);
  assert.deepEqual(groups.map((group) => group.items.length), [1, 0]);
});

test("missing references are excluded and an authoritative mismatched slug cannot match by name", () => {
  const items = [
    { slug: "missing", destinations: null },
    { slug: "wrong", destinations: [{ slug: "galle", name: "Kandy" }] },
    { slug: "name-only", destinations: [{ slug: "", name: " kandy " }] },
  ];
  assert.deepEqual(groupByDestination(items, [catalog[1]], (item) => item.destinations)[0].items.map((item) => item.slug), ["name-only"]);
});

test("vehicle groups follow generated route order, filter other locations and retain empty stops", () => {
  const cars = [{ slug: "ella-car", destination: catalog[0] }, { slug: "airport-car", destination: catalog[2] }];
  const groups = groupByDestination(cars, [catalog[1], catalog[0]], (car) => [car.destination]);
  assert.deepEqual(groups.map((group) => [group.location.slug, group.items.map((item) => item.slug)]), [["kandy", []], ["ella", ["ella-car"]]]);
  assert.deepEqual(cars.map((car) => car.slug), ["ella-car", "airport-car"]);
});
