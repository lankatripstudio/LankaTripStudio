/**
 * Hotel photos from Google Maps, through the official Places API (New).
 *
 * - Only the Google place ID is stored in our database (Google's terms allow keeping place IDs).
 * - Photo lists are fetched from Google when a page needs them and kept in memory for a short time.
 * - The browser never sees our API key: /api/travel/hotel-photo/... asks Google for a short-lived photo
 *   address and redirects to it.
 * - Every photo is shown with the author credit Google returns, as Google requires.
 */
import { db } from "../db";

const BASE = "https://places.googleapis.com/v1";
let keyCache: { at: number; key: string } | null = null;

export async function placesKey(): Promise<string> {
  if (keyCache && Date.now() - keyCache.at < 30_000) return keyCache.key;
  const row = await db.appSetting.findUnique({ where: { key: "google.placesKey" } });
  const key = (row?.value || process.env.GOOGLE_PLACES_API_KEY || "").trim();
  keyCache = { at: Date.now(), key };
  return key;
}
export function clearPlacesKeyCache() { keyCache = null; }

export interface PlacePhoto { name: string; width: number; height: number; credit: string; creditUrl: string }
export interface PlaceCandidate { id: string; name: string; address: string; lat: number; lng: number; types: string[]; photoCount: number }

async function google<T>(url: string, init: RequestInit & { fieldMask?: string } = {}): Promise<T> {
  const key = await placesKey();
  if (!key) throw Object.assign(new Error("Add the Google Places API key in admin → Affiliate links → Google photos."), { status: 400 });
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000),
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, ...(init.fieldMask ? { "X-Goog-FieldMask": init.fieldMask } : {}) } });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error?: { message?: string } };
    throw Object.assign(new Error(`Google: ${body.error?.message ?? response.statusText}`), { status: response.status === 403 ? 400 : 502 });
  }
  return response.json() as Promise<T>;
}

interface RawPlace { id: string; displayName?: { text: string }; formattedAddress?: string; location?: { latitude: number; longitude: number };
  types?: string[]; photos?: { name: string; widthPx: number; heightPx: number; authorAttributions?: { displayName: string; uri: string }[] }[] }

export async function searchHotel(query: string, near?: { lat: number; lng: number }): Promise<PlaceCandidate[]> {
  const body: Record<string, unknown> = { textQuery: query, maxResultCount: 5, regionCode: "lk", languageCode: "en" };
  if (near) body.locationBias = { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 30000 } };
  const data = await google<{ places?: RawPlace[] }>(`${BASE}/places:searchText`, { method: "POST", body: JSON.stringify(body),
    fieldMask: "places.id,places.displayName,places.formattedAddress,places.location,places.types,places.photos" });
  return (data.places ?? []).map((p) => ({ id: p.id, name: p.displayName?.text ?? "", address: p.formattedAddress ?? "",
    lat: p.location?.latitude ?? 0, lng: p.location?.longitude ?? 0, types: p.types ?? [], photoCount: p.photos?.length ?? 0 }));
}

const photoCache = new Map<string, { at: number; photos: PlacePhoto[] }>();
const PHOTO_TTL = 60 * 60 * 1000;

export async function placePhotos(placeId: string): Promise<PlacePhoto[]> {
  const hit = photoCache.get(placeId);
  if (hit && Date.now() - hit.at < PHOTO_TTL) return hit.photos;
  const data = await google<RawPlace>(`${BASE}/places/${encodeURIComponent(placeId)}`, { fieldMask: "photos" });
  const photos = (data.photos ?? []).slice(0, 10).map((p) => ({ name: p.name, width: p.widthPx, height: p.heightPx,
    credit: p.authorAttributions?.[0]?.displayName ?? "Google Maps", creditUrl: p.authorAttributions?.[0]?.uri ?? "" }));
  if (photoCache.size > 2000) photoCache.clear();
  photoCache.set(placeId, { at: Date.now(), photos });
  return photos;
}

/** A short-lived Google address for one photo, sized for the page. */
export async function photoUri(photoName: string, width: number): Promise<string> {
  if (!/^places\/[\w-]+\/photos\/[\w-]+$/.test(photoName)) throw Object.assign(new Error("Not found."), { status: 404 });
  const key = await placesKey();
  if (!key) throw Object.assign(new Error("Not found."), { status: 404 });
  const url = `${BASE}/${photoName}/media?maxWidthPx=${Math.min(4800, Math.max(200, width))}&skipHttpRedirect=true&key=${encodeURIComponent(key)}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw Object.assign(new Error("Photo not available."), { status: 404 });
  const data = await response.json() as { photoUri?: string };
  if (!data.photoUri || !/^https:\/\//.test(data.photoUri)) throw Object.assign(new Error("Photo not available."), { status: 404 });
  return data.photoUri;
}

const STOP = new Set(["hotel", "hotels", "resort", "the", "and", "by", "villa", "villas", "sri", "lanka", "&", "-", "guest", "house", "boutique", "spa"]);
const words = (text: string) => new Set(text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)));
export function nameMatch(a: string, b: string): number {
  const x = words(a), y = words(b);
  if (!x.size || !y.size) return 0;
  let common = 0;
  for (const w of x) if (y.has(w) || [...y].some((v) => v.length > 3 && w.length > 3 && (v.startsWith(w) || w.startsWith(v)))) common++;
  return common / Math.max(x.size, 1);
}
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const LODGING = /lodging|hotel|resort|guest_house|bed_and_breakfast|hostel|campground|cottage|motel|inn|farmstay|apartment/;

/** Finds the hotel on Google and decides: "matched" (safe), "check" (an admin should confirm) or "none". */
export async function matchHotel(hotel: { name: string; area: string }, place: { name: string; lat: number; lng: number }) {
  const candidates = await searchHotel(`${hotel.name}, ${hotel.area || place.name}, Sri Lanka`, { lat: place.lat, lng: place.lng });
  const scored = candidates.map((c) => ({ c, name: nameMatch(hotel.name, c.name), dist: km({ lat: place.lat, lng: place.lng }, { lat: c.lat, lng: c.lng }),
    lodging: c.types.some((t) => LODGING.test(t)) }))
    .sort((a, b) => b.name - a.name || a.dist - b.dist);
  const best = scored[0];
  if (!best) return { status: "none" as const, candidates };
  const safe = best.name >= 0.75 && best.dist <= 40 && best.lodging && best.c.photoCount > 0;
  const possible = best.name >= 0.4 && best.dist <= 60;
  return { status: safe ? "matched" as const : possible ? "check" as const : "none" as const, best: best.c, candidates };
}
