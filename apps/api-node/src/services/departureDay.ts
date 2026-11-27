export type DepartureDayPreference = "visit" | "airport_direct" | "decide_later";
export interface DepartureDayChoice { departureDayPreference: DepartureDayPreference; departureTime: string; departureActivities: string[] }
export const DEFAULT_DEPARTURE_DAY: DepartureDayChoice = { departureDayPreference: "decide_later", departureTime: "", departureActivities: [] };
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
export function parseDepartureDay(input: Record<string, unknown>, finalCity = "Colombo", requireComplete = false): { choice: DepartureDayChoice; error: string | null } {
  const preference = input.departureDayPreference ?? "decide_later";
  if (preference !== "visit" && preference !== "airport_direct" && preference !== "decide_later")
    return { choice: DEFAULT_DEPARTURE_DAY, error: "Choose a valid departure-day preference." };
  const time = input.departureTime ?? "";
  const activities = input.departureActivities ?? [];
  if (typeof time !== "string" || time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    !Array.isArray(activities) || activities.length > 12 || activities.some((item) => typeof item !== "string" || !item.trim() || item.length > 120))
    return { choice: DEFAULT_DEPARTURE_DAY, error: "Enter a valid departure time and activity list." };
  const choice: DepartureDayChoice = { departureDayPreference: preference, departureTime: time,
    departureActivities: preference === "visit" ? [...new Set(activities.map((item: string) => item.trim()))] : [] };
  if (preference === "visit" && ((requireComplete && (!time || !choice.departureActivities.length)) ||
    (time && choice.departureActivities.length * 1.25 > sightseeingWindowHours(time, finalCity))))
    return { choice, error: `The ${finalCity} departure day has too little time for these activities before the CMB airport transfer. Choose fewer activities, a later flight, or direct airport travel.` };
  return { choice, error: null };
}
export function departureDaySummary(choice: DepartureDayChoice): string {
  if (choice.departureDayPreference === "visit") return `Departure day: ${choice.departureActivities.join(", ")}. Transfer to Bandaranaike International Airport (CMB) for the ${choice.departureTime} flight.`;
  if (choice.departureDayPreference === "airport_direct") return "Departure day: Direct transfer to Bandaranaike International Airport (CMB). No sightseeing stops.";
  return "Departure day: Flexible Departure Day — Decide Later, then transfer to Bandaranaike International Airport (CMB).";
}
