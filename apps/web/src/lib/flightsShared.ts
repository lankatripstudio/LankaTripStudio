/** Flight helpers that are safe in the browser (no server-only imports). */
export interface AirportOption { code: string; name: string; city: string; country: string; countryCode: string; kind: "large" | "medium" | "city" }
export interface FlightRoute {
  slug: string; title: string; summary: string; description: string; tips: string[]; image: string;
  origin: AirportOption; destination: AirportOption;
}

export const API_PUBLIC = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5158").replace(/\/+$/, "");
export const IATA = /^[A-Z]{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The visitor's own date as YYYY-MM-DD, `days` from today. */
export function localDay(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function niceDate(value: string, locale = "en-GB") {
  if (!DATE.test(value)) return "";
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

/** Returns a message for the first problem, or null when the search can go ahead. */
export function checkSearch(from: string, to: string, date: string, maxDaysAhead: number): { field: "from" | "to" | "date"; message: string; key: string; vars?: Record<string, number> } | null {
  if (!IATA.test(from)) return { field: "from", key: "fs.e.from", message: "Choose the airport you're flying from." };
  if (!IATA.test(to)) return { field: "to", key: "fs.e.to", message: "Choose the airport you're flying to." };
  if (from === to) return { field: "to", key: "fs.e.same", message: "Choose a different arrival airport." };
  if (!DATE.test(date)) return { field: "date", key: "fs.e.date", message: "Choose your departure date." };
  if (date < localDay(0)) return { field: "date", key: "fs.e.past", message: "The departure date can't be in the past." };
  if (date > localDay(maxDaysAhead - 2)) return { field: "date", key: "fs.e.far", vars: { n: Math.floor((maxDaysAhead - 2) / 30) }, message: `Choose a date within the next ${Math.floor((maxDaysAhead - 2) / 30)} months.` };
  return null;
}

/** Our own address for a search. The server checks it again and adds the tracking. */
export function flightHref(from: string, to: string, date: string, options: { route?: string; fromPage?: string } = {}) {
  const query = new URLSearchParams({ from, to, date });
  if (options.route) query.set("route", options.route);
  if (options.fromPage) query.set("from_page", options.fromPage);
  return `/go/flight?${query.toString()}`;
}

export const airportLabel = (a: AirportOption) => a.kind === "city" ? `${a.city} · all airports` : a.name;
export const placeLine = (a: AirportOption) => [a.city, a.country].filter(Boolean).join(", ");
