import assert from "node:assert/strict";
import test from "node:test";
import { buildModelCItinerary, type ModelCSetup } from "@/lib/modelCPlanning";

test("Model C schedules Colombo arrival, a city booking, and direct airport departure", () => {
  const setup: ModelCSetup = { fullName: "Traveler", email: "traveler@example.com", phone: "+94123456789",
    arrivalDate: "2026-12-01", departureDate: "2026-12-03", cities: ["Colombo", "Kandy"],
    bookings: [{ id: "booking-1", listingId: "listing-1", category: "Hotel", title: "Kandy stay",
      city: "Kandy", dayNumber: 2, date: "2026-12-02", price: 100, quantity: 1, details: {}, image: "" }] };
  const days = buildModelCItinerary(setup, { arrivalDayPreference: "visit", arrivalColomboActivities: ["Gangaramaya Temple"] },
    { departureDayPreference: "airport_direct", departureTime: "", departureActivities: [] });
  assert.equal(days.length, 3);
  assert.equal(days[0].city, "Colombo");
  assert.deepEqual(days[0].activities, ["Gangaramaya Temple"]);
  assert.equal(days[1].city, "Kandy");
  assert.deepEqual(days[1].activities, ["Kandy stay"]);
  assert.deepEqual(days[2].activities, []);
  assert.match(days[2].afternoon, /Direct transfer to Bandaranaike/);
});
