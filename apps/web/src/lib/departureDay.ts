export type DepartureDayPreference = "visit" | "airport_direct" | "decide_later";
export interface DepartureDayChoice { departureDayPreference: DepartureDayPreference; departureTime: string; departureActivities: string[] }
export const DEPARTURE_DAY_KEY = "lts_departure_day_choice";
export const DEFAULT_DEPARTURE_DAY: DepartureDayChoice = { departureDayPreference: "decide_later", departureTime: "", departureActivities: [] };

export function readDepartureDayChoice(): DepartureDayChoice {
  if (typeof window === "undefined") return DEFAULT_DEPARTURE_DAY;
  try {
    const value = JSON.parse(localStorage.getItem(DEPARTURE_DAY_KEY) ?? "null");
    if (!value || !["visit", "airport_direct", "decide_later"].includes(value.departureDayPreference)) return DEFAULT_DEPARTURE_DAY;
    return { departureDayPreference: value.departureDayPreference,
      departureTime: typeof value.departureTime === "string" ? value.departureTime : "",
      departureActivities: value.departureDayPreference === "visit" && Array.isArray(value.departureActivities)
        ? value.departureActivities.filter((item: unknown): item is string => typeof item === "string") : [] };
  } catch { return DEFAULT_DEPARTURE_DAY; }
}
export function saveDepartureDayChoice(choice: DepartureDayChoice) {
  if (typeof window !== "undefined") localStorage.setItem(DEPARTURE_DAY_KEY, JSON.stringify(choice));
}
export function airportTransferHours(city: string): number {
  const name = city.toLowerCase();
  if (name.includes("colombo")) return 0.75;
  if (name.includes("negombo")) return 0.6;
  if (name.includes("kandy") || name.includes("galle")) return 3.25;
  if (name.includes("ella") || name.includes("nuwara")) return 4.5;
  if (name.includes("yala")) return 5.5;
  return 3.5;
}
export function sightseeingWindowHours(time: string, city: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return 0;
  const [hour, minute] = time.split(":").map(Number);
  return Math.max(0, (hour * 60 + minute - 180 - airportTransferHours(city) * 60 - 8 * 60) / 60);
}
export function departureDayTitle(choice: DepartureDayChoice): string {
  if (choice.departureDayPreference === "visit") return "Departure Day — Activities & Airport Transfer";
  if (choice.departureDayPreference === "airport_direct") return "Direct transfer to Bandaranaike International Airport (CMB)";
  return "Flexible Departure Day — Decide Later";
}
export function departureDayNote(choice: DepartureDayChoice): string {
  if (choice.departureDayPreference === "visit") return `${choice.departureActivities.join(", ")}. Transfer to Bandaranaike International Airport (CMB). Arrive at least 3 hours before the ${choice.departureTime} flight.`;
  if (choice.departureDayPreference === "airport_direct") return "Direct transfer to Bandaranaike International Airport (CMB). No sightseeing stops are scheduled.";
  return "Flexible Departure Day — Decide Later. Decide on activities before your transfer to Bandaranaike International Airport (CMB).";
}
