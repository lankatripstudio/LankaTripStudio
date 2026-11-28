import type { ItineraryDayPlan, TourPreferences } from "@/types/travel";

export interface PlannedHotel {
  id: string;
  listingId: string;
  title: string;
  city: string;
  tier: "Normal" | "Budget" | "Luxury";
  stopIndex: number;
  basePriceUsd: number | null;
}

export interface GeneratedPlanPayload {
  model: "A" | "B";
  arrivalDate: string;
  departureDate: string;
  guestsSummary: { adults: number; children: number; childrenAges: number[] };
  tier: "Budget" | "Medium" | "Luxury" | null;
  destinations: { city: string; stayNights: number }[];
  itineraryData: {
    days: ItineraryDayPlan[];
    arrivalDayPreference: string;
    arrivalColomboActivities: string[];
    departureDayPreference: string;
    departureTime: string;
    departureActivities: string[];
    bookedHotels: Omit<PlannedHotel, "id">[];
  };
}

export function orderedStops(days: ItineraryDayPlan[]): { city: string; stayNights: number }[] {
  const stops: { city: string; stayNights: number }[] = [];
  days.forEach((day) => {
    const last = stops.at(-1);
    if (last?.city === day.city) last.stayNights++;
    else stops.push({ city: day.city, stayNights: 1 });
  });
  if (stops.length) stops[stops.length - 1].stayNights = Math.max(0, stops[stops.length - 1].stayNights - 1);
  return stops;
}

export function stopIndexForDay(days: ItineraryDayPlan[], dayIndex: number): number {
  let stopIndex = 0;
  for (let i = 1; i <= dayIndex && i < days.length; i++) if (days[i].city !== days[i - 1].city) stopIndex++;
  return stopIndex;
}

export function buildGeneratedPlan(model: "A" | "B", preferences: TourPreferences,
  departureDate: string, days: ItineraryDayPlan[], hotels: PlannedHotel[]): GeneratedPlanPayload {
  return {
    model, arrivalDate: preferences.startDate, departureDate,
    guestsSummary: { adults: preferences.adults, children: preferences.children,
      childrenAges: preferences.childrenAges.filter((age): age is number => age !== null) },
    tier: preferences.tier,
    destinations: orderedStops(days),
    itineraryData: {
      days: days.map((day) => ({ ...day, places: day.places ?? [], suggestedActivities: day.suggestedActivities ?? [] })),
      arrivalDayPreference: preferences.arrivalDayPreference,
      arrivalColomboActivities: preferences.arrivalColomboActivities ?? [],
      departureDayPreference: preferences.departureDayPreference,
      departureTime: preferences.departureTime ?? "",
      departureActivities: preferences.departureActivities ?? [],
      bookedHotels: hotels.map(({ id: _id, ...hotel }) => hotel),
    },
  };
}
