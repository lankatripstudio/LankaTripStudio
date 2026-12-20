export const COLOMBO_TIME_ZONE = "Asia/Colombo";
const COLOMBO_OFFSET_MINUTES = 330;
const SLOT_MINUTES = 30;
const FIRST_HOUR = 9;
const LAST_HOUR = 21;

export function parseDateOnly(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

export function validTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 100) return false;
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; }
  catch { return false; }
}

export function colomboSlots(date: string): Date[] {
  const day = parseDateOnly(date);
  if (!day) return [];
  const midnightUtc = day.getTime() - COLOMBO_OFFSET_MINUTES * 60_000;
  const slots: Date[] = [];
  for (let minute = FIRST_HOUR * 60; minute < LAST_HOUR * 60; minute += SLOT_MINUTES) {
    slots.push(new Date(midnightUtc + minute * 60_000));
  }
  return slots;
}

export function localDate(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function timeLabel(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone, hour: "numeric", minute: "2-digit", hour12: true,
  }).format(date);
}

export function dateTimeLabel(date: Date, timeZone: string): string {
  return `${localDate(date, timeZone)} at ${timeLabel(date, timeZone)}`;
}

export function slotDto(date: Date, timeZone: string) {
  return {
    slotStartUtc: date.toISOString(),
    localDate: localDate(date, timeZone),
    localTimeLabel: timeLabel(date, timeZone),
    colomboTimeLabel: timeLabel(date, COLOMBO_TIME_ZONE),
  };
}
