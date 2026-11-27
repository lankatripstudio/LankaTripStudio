export type ArrivalDayPreference = "visit" | "rest" | "decide_later";
export interface ArrivalDayChoice {
  arrivalDayPreference: ArrivalDayPreference;
  arrivalColomboActivities: string[];
}

export function parseArrivalDay(input: Record<string, unknown>): ArrivalDayChoice | null {
  const preference = input.arrivalDayPreference ?? "decide_later";
  if (preference !== "visit" && preference !== "rest" && preference !== "decide_later") return null;
  const activities = input.arrivalColomboActivities ?? [];
  if (!Array.isArray(activities) || activities.length > 30 || activities.some((item) =>
    typeof item !== "string" || !item.trim() || item.length > 120)) return null;
  return { arrivalDayPreference: preference,
    arrivalColomboActivities: preference === "visit" ? [...new Set(activities.map((item: string) => item.trim()))] : [] };
}

export function arrivalDaySummary(choice: ArrivalDayChoice): string {
  if (choice.arrivalDayPreference === "visit") return `Day 1 — Arrival in Colombo: ${choice.arrivalColomboActivities.length
    ? choice.arrivalColomboActivities.join(", ") : "Colombo activities to be selected"}`;
  if (choice.arrivalDayPreference === "rest") return "Day 1 — Arrival in Colombo (Rest & Recovery Day): Airport transfer, hotel check-in and rest; no sightseeing.";
  return "Day 1 — Arrival in Colombo (Flexible Day — Decide Later): Arrival-day activities remain open.";
}
