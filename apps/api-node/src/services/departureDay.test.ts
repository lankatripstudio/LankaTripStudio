import assert from "node:assert/strict";
import test from "node:test";
import { parseDepartureDay, sightseeingWindowHours } from "./departureDay";

test("old clients default to a flexible departure", () => {
  assert.equal(parseDepartureDay({}).choice.departureDayPreference, "decide_later");
});
test("airport cutoff blocks early flights and preserves draft input", () => {
  const incomplete = parseDepartureDay({ departureDayPreference: "visit" }, "Kandy");
  assert.equal(incomplete.error, null);
  assert.ok(parseDepartureDay({ departureDayPreference: "visit" }, "Kandy", true).error);
  assert.equal(sightseeingWindowHours("09:00", "Kandy"), 0);
  assert.ok(parseDepartureDay({ departureDayPreference: "visit", departureTime: "09:00",
    departureActivities: ["Kandy morning walk"] }, "Kandy", true).error);
  assert.equal(parseDepartureDay({ departureDayPreference: "visit", departureTime: "18:00",
    departureActivities: ["Kandy morning walk"] }, "Kandy", true).error, null);
  assert.deepEqual(parseDepartureDay({ departureDayPreference: "airport_direct", departureActivities: ["Walk"] }).choice.departureActivities, []);
});
