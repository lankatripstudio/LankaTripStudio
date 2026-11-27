import assert from "node:assert/strict";
import test from "node:test";
import { assessRoute, estimateLeg, maxDestinations, COLOMBO, CMB } from "./routeFeasibility";

test("destination caps follow trip length", () => {
  assert.deepEqual([3, 4, 6, 9, 12, 15, 18].map(maxDestinations), [1, 2, 3, 4, 5, 6, 7]);
});
test("route starts in Colombo, ends at CMB, and rejects long-haul combinations", () => {
  const kandy = { id: "kandy", name: "Kandy", lat: 7.2906, lng: 80.6337 };
  const leg = estimateLeg(COLOMBO, kandy);
  assert.ok(Math.abs(leg.roadKm - leg.directKm * 1.35) <= 2);
  const route = assessRoute([kandy], 5);
  assert.equal(route.ordered[0].name, "Colombo");
  assert.equal(route.legs.at(-1)?.to, CMB.name);
  const yala = { id: "yala", name: "Yala", lat: 6.37, lng: 81.52 };
  assert.ok(assessRoute([kandy, yala], 3).errors.length > 0);
  const jaffna = { id: "jaffna", name: "Jaffna", lat: 9.6615, lng: 80.0255 };
  assert.match(assessRoute([jaffna], 7).errors.join(" "), /transfer exceeds 6.5 hours/);
});
