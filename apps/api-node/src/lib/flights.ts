/**
 * Flight search links (Booking.com flights, powered by KAYAK).
 *
 * One shared builder, as the engineer guide asks. The tested link format is
 *   https://booking.kayak.com/flights/{FROM}-{TO}/{YYYY-MM-DD}?ucs=1hw5jk&sort=bestflight_a&aid={AID}
 * Only one-way searches for 1 adult in Economy are built until other formats are verified.
 *
 * How the link carries our tracking is an admin setting (Affiliate links → Flights):
 *   "direct" (default) the tested link exactly as in the guide, with aid= only. The guide says
 *            not to add the PID to this format unless Booking.com confirms it is needed.
 *   "cj"     the same link wrapped in our CJ deep link (PID + AID). Only switch to this after
 *            Booking.com/CJ confirm deep links to booking.kayak.com are allowed and you have tested it.
 */
import { db } from "../db";
import { findAirport, IATA } from "./airports";
import { trackingConfig } from "./affiliate";

export const FLIGHT_BASE = "https://booking.kayak.com/flights/";
const FIXED = { ucs: "1hw5jk", sort: "bestflight_a" };
export type FlightLinkMode = "cj" | "direct";
const MODE_KEY = "flights.linkMode";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_DAYS_AHEAD = 360;

let modeCache: { at: number; mode: FlightLinkMode } | null = null;
export async function flightLinkMode(): Promise<FlightLinkMode> {
  if (modeCache && Date.now() - modeCache.at < 30_000) return modeCache.mode;
  const row = await db.appSetting.findUnique({ where: { key: MODE_KEY } });
  const mode: FlightLinkMode = row?.value === "cj" ? "cj" : "direct";
  modeCache = { at: Date.now(), mode };
  return mode;
}
export async function setFlightLinkMode(mode: FlightLinkMode) {
  await db.appSetting.upsert({ where: { key: MODE_KEY }, create: { key: MODE_KEY, value: mode }, update: { value: mode } });
  modeCache = null;
}

/** Today as YYYY-MM-DD in a time zone (the earliest place on Earth for "not in the past"). */
function isoDay(offsetDays = 0, timeZone = "Pacific/Kiritimati") {
  const date = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** A real calendar date, not in the past anywhere in the world, and within the bookable window. */
export function checkDate(value: string): string | null {
  if (!DATE.test(value)) return "Choose a departure date.";
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return "Choose a valid date.";
  if (value < isoDay(0, "Etc/GMT+12")) return "The departure date can't be in the past.";
  if (value > isoDay(MAX_DAYS_AHEAD)) return `Choose a date within the next ${MAX_DAYS_AHEAD} days.`;
  return null;
}

export function checkRoute(from: string, to: string): string | null {
  const origin = from.toUpperCase(), destination = to.toUpperCase();
  if (!IATA.test(origin) || !findAirport(origin)) return "Choose the airport you're flying from.";
  if (!IATA.test(destination) || !findAirport(destination)) return "Choose the airport you're flying to.";
  if (origin === destination) return "The departure and arrival airports must be different.";
  return null;
}

/** The tested Booking.com flights link, with values checked and encoded. */
export function flightSearchUrl(from: string, to: string, date: string, aid: string) {
  const url = new URL(`${FLIGHT_BASE}${encodeURIComponent(from.toUpperCase())}-${encodeURIComponent(to.toUpperCase())}/${encodeURIComponent(date)}`);
  url.searchParams.set("ucs", FIXED.ucs);
  url.searchParams.set("sort", FIXED.sort);
  if (/^\d{4,12}$/.test(aid)) url.searchParams.set("aid", aid);
  return url.toString();
}

export interface FlightLink { url: string; searchUrl: string; tracked: boolean; mode: FlightLinkMode; missing: string[] }

/** Builds the link a visitor is sent to for one search. Throws nothing: problems come back in `missing`. */
export async function flightLink(from: string, to: string, date: string, sid: string): Promise<FlightLink> {
  const [config, mode] = await Promise.all([trackingConfig(), flightLinkMode()]);
  const program = config.aids.booking;
  const aid = program?.aid ?? "";
  const missing: string[] = [];
  if (!/^\d{4,12}$/.test(aid)) missing.push("Booking.com AID");
  if (program && !program.enabled) missing.push("Booking.com tracking is switched off");
  if (mode === "cj" && !/^\d{4,12}$/.test(config.pid)) missing.push("PID");
  const searchUrl = flightSearchUrl(from, to, date, missing.includes("Booking.com AID") ? "" : aid);
  if (missing.length) return { url: searchUrl, searchUrl, tracked: false, mode, missing };
  if (mode === "direct") return { url: searchUrl, searchUrl, tracked: true, mode, missing };
  const url = `https://${config.clickDomain}/click-${config.pid}-${aid}?url=${encodeURIComponent(searchUrl)}&sid=${encodeURIComponent(sid)}`;
  return { url, searchUrl, tracked: true, mode, missing };
}
