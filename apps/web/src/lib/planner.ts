/**
 * Trip planner state and rules, kept separate from the UI so any design can reuse them.
 * The expert system itself lives in expertEngine.ts / knowledgeBase.ts.
 */
import type { CityData, ItineraryDayPlan, PaceType, TourPreferences } from "@/types/travel";
import { generateExpertItinerary } from "@/lib/knowledgeBase";
import { planDestinations, tooManyPinned } from "@/lib/expertEngine";
import { assessNamedRoute } from "@/lib/routePlanning";
import { dateAfter, todayLocalYYYYMMDD, tripDays } from "@/lib/tripDates";
import { sightseeingWindowHours } from "@/lib/departureDay";

export const PLANNER_STORAGE_KEY = "lts_planner_state_v2";

export interface PlannerState {
  step: number;
  /** Always "B": travellers plan the route themselves and book with partners. */
  model: "B";
  preferences: TourPreferences;
  departureDate: string;
  itinerary: ItineraryDayPlan[] | null;
  savedDraftId?: string;
}

export const STEPS = ["Dates & travellers", "Your style", "Arrival & departure", "Your route"] as const;

export function defaultPreferences(): TourPreferences {
  return {
    planningType: "experience", duration: "", durationDays: 10, startDate: "", adults: 2, children: 0, childrenAges: [],
    tier: "Medium", interests: [], selectedDestinations: [], flightArrivalTime: "", arrivalDayPreference: "decide_later",
    arrivalColomboActivities: [], departureDayPreference: "decide_later", departureTime: "", departureActivities: [],
    pace: "Moderate", mealPlan: "Half Board", specialRequirements: "", user: { name: "", email: "", phone: "", country: "" },
  };
}

/** Builds the starting state, using query values from the home page or a destination page. */
export function initialState(query: URLSearchParams): PlannerState {
  const preferences = defaultPreferences();
  const days = Number(query.get("days"));
  const pace = query.get("pace") as PaceType | null;
  const interests = query.get("interests");
  const cities = query.get("cities");
  if (pace && ["Relaxed", "Moderate", "Fast"].includes(pace)) preferences.pace = pace;
  if (interests) preferences.interests = interests.split(",").map((item) => item.trim()).filter(Boolean);
  if (query.get("mode") === "destination" || cities) {
    preferences.planningType = "destination";
    preferences.selectedDestinations = (cities ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  }
  let departureDate = "";
  if (Number.isInteger(days) && days >= 3 && days <= 31) {
    preferences.startDate = dateAfter(todayLocalYYYYMMDD(), 30);
    departureDate = dateAfter(preferences.startDate, days - 1);
  }
  return { step: 0, model: "B", preferences, departureDate, itinerary: null };
}

export function tripLength(state: Pick<PlannerState, "preferences" | "departureDate">): number {
  return tripDays(state.preferences.startDate, state.departureDate) ?? 0;
}

/** Preferences exactly as the expert system receives them. */
export function planningPreferences(state: PlannerState, cities: CityData[]): TourPreferences {
  const available = new Set(cities.flatMap((city) => city.primaryInterests));
  const days = tripLength(state);
  return {
    ...state.preferences,
    durationDays: days,
    duration: String(days),
    interests: state.preferences.interests.filter((interest) => available.size === 0 || available.has(interest)),
    selectedDestinations: state.preferences.planningType === "destination" ? state.preferences.selectedDestinations : [],
  };
}

/** Returns the first problem with a step, or null when the step is complete. */
export function validateStep(step: number, state: PlannerState, cities: CityData[]): string | null {
  const p = state.preferences;
  const days = tripLength(state);
  if (step === 0) {
    if (!p.startDate || p.startDate < todayLocalYYYYMMDD()) return "Choose an arrival date today or later.";
    if (!state.departureDate || state.departureDate < p.startDate) return "Choose a departure date on or after your arrival.";
    if (days < 3 || days > 31) return "Trips can be 3 to 31 days long. Please adjust your dates.";
    if (p.adults < 1) return "Please include at least one adult.";
    if (p.childrenAges.length !== p.children || p.childrenAges.some((age) => age === null || !Number.isInteger(age) || age < 0 || age > 12))
      return "Enter each child's age as a whole number from 0 to 12.";
    return null;
  }
  if (step === 1) {
    if (!cities.length) return "Destinations are still loading. Please wait a moment.";
    if (p.planningType === "experience") {
      const available = new Set(cities.flatMap((city) => city.primaryInterests));
      if (!p.interests.some((interest) => available.size === 0 || available.has(interest))) return "Choose at least one thing you love.";
      return null;
    }
    const picked = p.selectedDestinations.filter((name) => name !== "Colombo");
    if (!picked.length) return "Choose at least one place you want to visit.";
    if (picked.some((name) => !cities.some((city) => city.name === name))) return "Remove places that are no longer available.";
    if (tooManyPinned(picked, days, cities)) return assessNamedRoute(picked, days, cities).errors.join(" ");
    const plan = planDestinations({ totalDays: days, pace: p.pace, interests: p.interests, pinned: picked, mode: "destination" }, cities);
    if (plan.errors.length) return plan.errors.join(" ");
    return null;
  }
  if (step === 2) {
    if (p.arrivalDayPreference === "visit" && !p.arrivalColomboActivities.length) return "Choose at least one Colombo place for your arrival day.";
    if (p.departureDayPreference === "visit") {
      if (!p.departureTime) return "Add your flight time so we can plan the last morning.";
      if (!p.departureActivities.length) return "Choose at least one place for your last day, or go straight to the airport.";
      const finalCity = finalCityFor(state, cities);
      if (p.departureActivities.length * 1.25 > sightseeingWindowHours(p.departureTime, finalCity))
        return `There isn't enough time before your flight for that many stops in ${finalCity}. Choose fewer, or go straight to the airport.`;
    }
    return null;
  }
  return null;
}

/** Where the last night is spent (needed to offer last-day activities). */
export function finalCityFor(state: PlannerState, cities: CityData[]): string {
  try {
    const prefs = { ...planningPreferences(state, cities), departureDayPreference: "decide_later" as const, departureActivities: [] };
    return generateExpertItinerary(prefs, cities).at(-1)?.city ?? "Colombo";
  } catch {
    return "Colombo";
  }
}

export function buildItinerary(state: PlannerState, cities: CityData[]): ItineraryDayPlan[] {
  return generateExpertItinerary(planningPreferences(state, cities), cities);
}

/** Converts an itinerary into the enquiry format the API checks (one entry per day, starting in Colombo). */
export function enquiryPlanDetails(state: PlannerState, days: ItineraryDayPlan[]) {
  const route = [...new Set(days.map((day) => day.city))];
  return {
    interests: state.preferences.interests.slice(0, 12),
    activities: [...new Set(days.flatMap((day) => day.suggestedActivities))].slice(0, 30),
    cities: route.slice(0, 10),
    days: days.map((day) => {
      const names = day.suggestedActivities;
      const half = Math.ceil(names.length / 2);
      return { dayNumber: day.dayNumber, date: day.date, city: day.city,
        morning: (names.slice(0, half).join(", ") || day.title).slice(0, 4000),
        afternoon: (names.slice(half).join(", ") || day.description).slice(0, 4000), evening: "" };
    }),
  };
}

export function saveState(state: PlannerState) {
  try { sessionStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
}

export function loadState(): PlannerState | null {
  try {
    const raw = sessionStorage.getItem(PLANNER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlannerState;
    return parsed?.preferences ? { ...parsed, model: "B", preferences: { ...defaultPreferences(), ...parsed.preferences } } : null;
  } catch {
    return null;
  }
}

export function clearState() {
  try { sessionStorage.removeItem(PLANNER_STORAGE_KEY); } catch { /* storage unavailable */ }
}
