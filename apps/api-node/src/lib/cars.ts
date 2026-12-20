/**
 * Car rental links (cars.booking.com).
 *
 * A Booking.com car link holds the search in base64 JSON: pick-up place (coordinates + name), dates
 * and a signature, then the car offer number:
 *   https://cars.booking.com/package/deal/{base64 search}/{offerId}
 * The signature only covers the copied dates. Booking.com accepts the same search without it, so we
 * rebuild the link at click time with the visitor's own dates. If an offer is not available on those
 * dates, Booking.com shows the other cars for the same place and dates.
 *
 * Tracking (admin → Car rental → link format):
 *   "cj"     (default) wrapped in our CJ deep link with PID + Booking.com AID, like hotel links
 *   "direct" the cars.booking.com link with aid= added
 */
import { db } from "../db";
import { trackingConfig } from "./affiliate";

const HOST = "cars.booking.com";
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const FEATURES = ["INCLUDE_NUMBER_OF_SUITCASES", "RETURN_EXTRAS_WITH_PRICING_IN_MULTI_CAR_RESPONSE", "APPLE_CARD_ENABLED", "RETURN_MOCKED_LOYALTY"];
export const CAR_MAX_DAYS_AHEAD = 330;
export const CAR_MAX_RENTAL_DAYS = 90;
export type CarLinkMode = "cj" | "direct";

export interface CarPlace { lat: number; lng: number; name: string; vehicleId: string }

/** Reads a pasted cars.booking.com deal or search link. Returns null for anything else. */
export function readCarLink(raw: string): CarPlace | null {
  let url: URL;
  try { url = new URL(raw.trim()); } catch { return null; }
  if (url.protocol !== "https:" || url.hostname !== HOST) return null;
  const match = url.pathname.match(/^\/(?:package\/deal|search-results)\/([A-Za-z0-9+/=_-]{20,4000})(?:\/(\d{3,15}))?\/?$/);
  if (!match) return null;
  let data: { pickUpLocation?: string; pickUpLocationType?: string; searchMetadata?: string };
  try { data = JSON.parse(Buffer.from(match[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")); } catch { return null; }
  if (data.pickUpLocationType !== "LATLONG" || typeof data.pickUpLocation !== "string") return null;
  const [lat, lng] = data.pickUpLocation.split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 5 || lat > 10.5 || lng < 79 || lng > 82.5) return null;
  let name = "";
  try { name = String(JSON.parse(data.searchMetadata ?? "{}").pickUpLocationName ?? ""); } catch { /* optional */ }
  return { lat, lng, name: name.slice(0, 120) || "Sri Lanka", vehicleId: match[2] ?? "" };
}

/** Today in Sri Lanka as YYYY-MM-DD. */
function today(offsetDays = 0) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(Date.now() + offsetDays * 86_400_000));
}
/** Dates used when the visitor hasn't chosen any: a week from today, three days, 10:00 (changeable on Booking.com). */
export function defaultCarDates(): [string, string] {
  return [`${today(7)}T10:00`, `${today(10)}T10:00`];
}
const minutes = (value: string) => Date.parse(`${value}:00Z`) / 60_000;

/** Checks pick-up and drop-off (local Sri Lanka time, YYYY-MM-DDTHH:mm). Returns a message or null. */
export function checkCarDates(pickUp: string, dropOff: string): string | null {
  if (!DATE_TIME.test(pickUp) || Number.isNaN(minutes(pickUp)) || new Date(`${pickUp}:00Z`).toISOString().slice(0, 16) !== pickUp) return "Choose your pick-up date and time.";
  if (!DATE_TIME.test(dropOff) || Number.isNaN(minutes(dropOff)) || new Date(`${dropOff}:00Z`).toISOString().slice(0, 16) !== dropOff) return "Choose your drop-off date and time.";
  if (pickUp.slice(0, 10) < today()) return "The pick-up date can't be in the past.";
  if (pickUp.slice(0, 10) > today(CAR_MAX_DAYS_AHEAD)) return `Choose a pick-up date within the next ${Math.floor(CAR_MAX_DAYS_AHEAD / 30)} months.`;
  const length = minutes(dropOff) - minutes(pickUp);
  if (length < 60) return "Drop-off must be after pick-up.";
  if (length > CAR_MAX_RENTAL_DAYS * 1440) return `Rentals can be up to ${CAR_MAX_RENTAL_DAYS} days.`;
  return null;
}

/** The cars.booking.com link for a place and the visitor's dates (and a car offer, when we have one). */
export function carSearchUrl(place: CarPlace, pickUp: string, dropOff: string, withVehicle = true) {
  const location = `${place.lat},${place.lng}`;
  const days = Math.max(1, Math.ceil((minutes(dropOff) - minutes(pickUp)) / 1440));
  const search = {
    driversAge: 30, dropOffDateTime: `${dropOff}:00`, dropOffLocation: location, dropOffLocationType: "LATLONG",
    pickUpDateTime: `${pickUp}:00`, pickUpLocation: location, pickUpLocationType: "LATLONG", rentalDurationInDays: days,
    searchMetadata: JSON.stringify({ pickUpLocationName: place.name, dropOffLocationName: place.name }), serviceFeatures: FEATURES,
  };
  const encoded = Buffer.from(JSON.stringify(search), "utf8").toString("base64");
  const vehicle = withVehicle && /^\d{3,15}$/.test(place.vehicleId) ? `/${place.vehicleId}` : "";
  return `https://${HOST}/${vehicle ? "package/deal" : "search-results"}/${encoded}${vehicle}`;
}

const MODE_KEY = "cars.linkMode";
let modeCache: { at: number; mode: CarLinkMode } | null = null;
export async function carLinkMode(): Promise<CarLinkMode> {
  if (modeCache && Date.now() - modeCache.at < 30_000) return modeCache.mode;
  const row = await db.appSetting.findUnique({ where: { key: MODE_KEY } });
  const mode: CarLinkMode = row?.value === "direct" ? "direct" : "cj";
  modeCache = { at: Date.now(), mode };
  return mode;
}
export async function setCarLinkMode(mode: CarLinkMode) {
  await db.appSetting.upsert({ where: { key: MODE_KEY }, create: { key: MODE_KEY, value: mode }, update: { value: mode } });
  modeCache = null;
}

export interface CarLink { url: string; searchUrl: string; tracked: boolean; mode: CarLinkMode; missing: string[] }

/** The link a visitor is sent to, with tracking. Problems come back in `missing` (the plain link still works). */
export async function carLink(place: CarPlace, pickUp: string, dropOff: string, sid: string, withVehicle = true): Promise<CarLink> {
  const [config, mode] = await Promise.all([trackingConfig(), carLinkMode()]);
  const program = config.aids.booking;
  const aid = program?.aid ?? "";
  const missing: string[] = [];
  if (!/^\d{4,12}$/.test(aid)) missing.push("Booking.com AID");
  if (program && !program.enabled) missing.push("Booking.com tracking is switched off");
  if (mode === "cj" && !/^\d{4,12}$/.test(config.pid)) missing.push("PID");
  const searchUrl = carSearchUrl(place, pickUp, dropOff, withVehicle);
  if (missing.length) return { url: searchUrl, searchUrl, tracked: false, mode, missing };
  if (mode === "direct") {
    const url = new URL(searchUrl);
    url.searchParams.set("aid", aid);
    return { url: url.toString(), searchUrl, tracked: true, mode, missing };
  }
  const url = `https://${config.clickDomain}/click-${config.pid}-${aid}?url=${encodeURIComponent(searchUrl)}&sid=${encodeURIComponent(sid)}`;
  return { url, searchUrl, tracked: true, mode, missing };
}
