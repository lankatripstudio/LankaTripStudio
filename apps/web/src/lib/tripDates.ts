const DAY_MS = 86_400_000;

export function todayLocalYYYYMMDD(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

export function parseTripDate(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value ? timestamp : null;
}

export function tripDays(arrivalDate: string, departureDate: string): number | null {
  const arrival = parseTripDate(arrivalDate);
  const departure = parseTripDate(departureDate);
  if (arrival === null || departure === null || departure < arrival) return null;
  return Math.round((departure - arrival) / DAY_MS) + 1;
}

export function dateAfter(arrivalDate: string, days: number): string {
  const arrival = parseTripDate(arrivalDate);
  return arrival === null || !Number.isInteger(days) ? "" : new Date(arrival + days * DAY_MS).toISOString().slice(0, 10);
}
