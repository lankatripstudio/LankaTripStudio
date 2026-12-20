import assert from "node:assert/strict";
import test from "node:test";
import { arrivalDaySummary, parseArrivalDay } from "./arrivalDay";

test("older planning clients receive a flexible arrival day", () => {
  assert.deepEqual(parseArrivalDay({}), { arrivalDayPreference: "decide_later", arrivalColomboActivities: [] });
});

test("Colombo selections are kept only for a visit arrival", () => {
  const visit = parseArrivalDay({ arrivalDayPreference: "visit",
    arrivalColomboActivities: [" Gangaramaya Temple ", "Gangaramaya Temple", "Galle Face Green"] });
  assert.deepEqual(visit?.arrivalColomboActivities, ["Gangaramaya Temple", "Galle Face Green"]);
  assert.match(arrivalDaySummary(visit!), /Gangaramaya Temple, Galle Face Green/);
  assert.deepEqual(parseArrivalDay({ arrivalDayPreference: "rest", arrivalColomboActivities: ["Galle Face Green"] }),
    { arrivalDayPreference: "rest", arrivalColomboActivities: [] });
  assert.equal(parseArrivalDay({ arrivalDayPreference: "unknown" }), null);
});
