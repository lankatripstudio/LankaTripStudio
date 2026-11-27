import type { CartAddOnItem } from "@/types/travel";
import type { ArrivalDayChoice } from "@/lib/arrivalDay";
import { arrivalDayNote, arrivalDayTitle } from "@/lib/arrivalDay";
import type { DepartureDayChoice } from "@/lib/departureDay";
import { departureDayNote, departureDayTitle } from "@/lib/departureDay";
import { assessNamedRoute } from "@/lib/routePlanning";
import { dateAfter, tripDays } from "@/lib/tripDates";
import { CITIES_DATABASE } from "@/lib/knowledgeBase";

export const MODEL_C_SETUP_KEY = "lts_model_c_trip_setup";

export interface ModelCSetup {
  fullName: string;
  email: string;
  phone: string;
  arrivalDate: string;
  departureDate: string;
  cities: string[];
  bookings: CartAddOnItem[];
}

export interface ModelCDay {
  dayNumber: number;
  date: string;
  city: string;
  morning: string;
  afternoon: string;
  evening: string;
  activities: string[];
  title: string;
}

export function buildModelCItinerary(setup: ModelCSetup, arrival: ArrivalDayChoice, departure: DepartureDayChoice): ModelCDay[] {
  const totalDays = tripDays(setup.arrivalDate, setup.departureDate);
  if (!totalDays || totalDays < 2 || totalDays > 31) return [];
  const route = assessNamedRoute(setup.cities, totalDays);
  if (route.errors.length) return [];
  const cities = route.ordered.map((city) => city.name);
  const middleDays = totalDays - 2;
  const days: ModelCDay[] = [];
  for (let index = 0; index < totalDays; index++) {
    const dayNumber = index + 1;
    const cityIndex = index === 0 ? 0 : index === totalDays - 1 ? cities.length - 1
      : Math.min(cities.length - 1, Math.floor(index * cities.length / (middleDays + 1)));
    const city = cities[cityIndex];
    const previous = days.at(-1)?.city;
    const bookings = setup.bookings.filter((item) => item.dayNumber === dayNumber);
    const bookedNames = bookings.map((item) => item.title);
    const suggestedPlaces = CITIES_DATABASE.find((item) => item.name === city)?.places.slice(0, 2).map((place) => place.name) ?? [];
    const transfer = previous && previous !== city ? route.legs.find((leg) => leg.from === previous && leg.to === city) : undefined;
    const date = dateAfter(setup.arrivalDate, index);
    if (index === 0) {
      days.push({ dayNumber, date, city: "Colombo", title: arrivalDayTitle(arrival.arrivalDayPreference),
        morning: "Arrive at Bandaranaike International Airport (CMB) and transfer to Colombo.",
        afternoon: arrivalDayNote(arrival), evening: "Settle into your Colombo stay.",
        activities: arrival.arrivalDayPreference === "visit" ? arrival.arrivalColomboActivities : [] });
    } else if (index === totalDays - 1) {
      days.push({ dayNumber, date, city, title: departureDayTitle(departure),
        morning: departure.departureDayPreference === "visit" ? departure.departureActivities.join(", ") : "Prepare for departure.",
        afternoon: departureDayNote(departure), evening: "Flight departure from CMB.",
        activities: departure.departureDayPreference === "visit" ? departure.departureActivities : [] });
    } else {
      days.push({ dayNumber, date, city, title: transfer ? `Travel from ${previous} to ${city}` : `Explore ${city}`,
        morning: transfer ? `Drive from ${previous} to ${city}; allow about ${transfer.driveHours} hours on the road.` : `Explore ${city} at your own pace.`,
        afternoon: bookedNames.length ? `Selected bookings: ${bookedNames.join(", ")}.` :
          `Free time in ${city}. Optional nearby ideas: ${suggestedPlaces.join(", ") || "explore local highlights"}.`,
        evening: `Stay overnight in ${city}.`, activities: bookedNames });
    }
  }
  return days;
}
