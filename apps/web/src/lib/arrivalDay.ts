export type ArrivalDayPreference = "visit" | "rest" | "decide_later";

export interface ArrivalDayChoice {
  arrivalDayPreference: ArrivalDayPreference;
  arrivalColomboActivities: string[];
}

export const ARRIVAL_DAY_KEY = "lts_arrival_day_choice";
export const DEFAULT_ARRIVAL_DAY: ArrivalDayChoice = {
  arrivalDayPreference: "decide_later",
  arrivalColomboActivities: [],
};

export function readArrivalDayChoice(): ArrivalDayChoice {
  if (typeof window === "undefined") return DEFAULT_ARRIVAL_DAY;
  try {
    const saved = JSON.parse(localStorage.getItem(ARRIVAL_DAY_KEY) ?? "null");
    if (!saved || !["visit", "rest", "decide_later"].includes(saved.arrivalDayPreference)) return DEFAULT_ARRIVAL_DAY;
    return {
      arrivalDayPreference: saved.arrivalDayPreference,
      arrivalColomboActivities: saved.arrivalDayPreference === "visit" && Array.isArray(saved.arrivalColomboActivities)
        ? saved.arrivalColomboActivities.filter((value: unknown): value is string => typeof value === "string") : [],
    };
  } catch { return DEFAULT_ARRIVAL_DAY; }
}

export function saveArrivalDayChoice(choice: ArrivalDayChoice): void {
  if (typeof window !== "undefined") localStorage.setItem(ARRIVAL_DAY_KEY, JSON.stringify(choice));
}

export function arrivalDayTitle(preference: ArrivalDayPreference): string {
  if (preference === "visit") return "Arrival in Colombo";
  if (preference === "rest") return "Arrival in Colombo (Rest & Recovery Day)";
  return "Arrival in Colombo (Flexible Day — Decide Later)";
}

export function arrivalDayNote(choice: ArrivalDayChoice): string {
  if (choice.arrivalDayPreference === "visit") return choice.arrivalColomboActivities.length
    ? `Visit ${choice.arrivalColomboActivities.join(", ")}.` : "Choose Colombo places to visit on arrival day.";
  if (choice.arrivalDayPreference === "rest") return "Transfer from Bandaranaike International Airport to your Colombo hotel, check in, and rest. No sightseeing is scheduled.";
  return "Transfer from Bandaranaike International Airport to Colombo. Arrival-day activities remain open for you to decide later.";
}
