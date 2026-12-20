import assert from "node:assert/strict";
import test from "node:test";
import { dateAfter, tripDays } from "@/lib/tripDates";

test("trip days include both arrival and departure dates", () => {
  assert.equal(tripDays("2026-12-01", "2026-12-07"), 7);
  assert.equal(dateAfter("2026-12-01", 6), "2026-12-07");
  assert.equal(tripDays("2026-12-31", "2027-01-02"), 3);
});

test("invalid dates do not produce a trip length", () => {
  assert.equal(tripDays("2026-02-30", "2026-03-04"), null);
  assert.equal(tripDays("2026-12-07", "2026-12-01"), null);
});
