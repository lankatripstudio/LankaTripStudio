/**
 * Destinations, activities and hotels for the public pages.
 * Server-side fetchers are cached for a minute; booking buttons always go through /go/... so
 * pages never contain partner tracking values.
 */
import { cacheLife, cacheTag } from "next/cache";

export interface PlaceRef { slug: string; name: string; region: string }
export interface DestinationCard {
  slug: string; name: string; region: string; province: string; tagline: string; image: string; images: string[];
  interests: string[]; bestTime: string; visitRank: number; latitude: number; longitude: number; idealNights: number;
  activityCount: number; hotelCount: number; distanceKm?: number;
}
export interface ActivityCard {
  slug: string; title: string; summary: string; interest: string; tags: string[]; duration: string;
  rating: number | null; reviewCount: number | null; priceFromUsd: number | null; image: string; fallbackImage: string;
  destinations: PlaceRef[]; partner: string | null;
}
export interface HotelCard {
  slug: string; name: string; area: string; tier: string; stars: number | null; whySelected: string; description: string;
  bookingScore: number | null; bookingReviews: number | null; agodaScore: number | null; agodaReviews: number | null;
  image: string; fallbackImage: string; imageSource?: "own" | "google" | ""; destinations: PlaceRef[]; partners: string[]; hasWebsite: boolean;
}
export interface Highlight { name: string; interest: string; description: string; image: string; hours: number; latitude: number | null; longitude: number | null }
export interface DestinationDetail extends DestinationCard {
  rankPosition: number; description: string; story: string[]; gallery: string[];
  nights: { min: number; ideal: number; max: number }; highlights: Highlight[];
  activities: ActivityCard[]; hotels: HotelCard[]; nearby: DestinationCard[];
}
export interface PlaceInfo extends PlaceRef { tagline: string; image: string; latitude: number; longitude: number; bestTime: string }
export interface ActivityDetail extends Omit<ActivityCard, "destinations"> {
  description: string[]; whySelected: string; important: string; images: string[]; gallery: string[]; galleryIsDestination: boolean;
  destinations: PlaceInfo[]; latitude: number | null; longitude: number | null; lastCheckedAt: string | null;
  nearbyActivities: ActivityCard[]; nearbyHotels: HotelCard[];
}
export interface HotelDetail extends Omit<HotelCard, "destinations" | "description"> {
  description: string[]; images: string[]; gallery: string[]; galleryIsDestination: boolean; destinations: PlaceInfo[];
  websiteUrl: string; latitude: number | null; longitude: number | null; lastCheckedAt: string | null;
  googlePhotos: { src: string; credit: string; creditUrl: string }[];
  primaryDestination: PlaceRef | null; nearbyHotels: HotelCard[]; nearbyActivities: ActivityCard[];
}
export interface SearchEntry { type: "destination" | "activity" | "hotel"; slug: string; title: string; subtitle: string; keywords: string }

/** Where the server reaches the API (can be a private address). Falls back to the public one. */
export const API_SERVER = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5158").replace(/\/+$/, "");
export const API_PUBLIC = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5158").replace(/\/+$/, "");

class NotFound extends Error {}

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${API_SERVER}/api/travel${path}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 404) throw new NotFound(path);
  if (!response.ok) throw new Error(`The travel service answered ${response.status} for ${path}`);
  return response.json() as Promise<T>;
}
/** null when the item does not exist (or is hidden); errors (API down) still throw so they are not cached. */
async function getOrNull<T>(path: string): Promise<T | null> {
  try { return await get<T>(path); } catch (error) { if (error instanceof NotFound) return null; throw error; }
}

function cleanHotelName(name: string) {
  return name.replace(/\s*Opens in new window\s*$/i, "").trim();
}
function cleanHotelCard(hotel: HotelCard): HotelCard {
  return { ...hotel, name: cleanHotelName(hotel.name) };
}

export async function getDestinations() {
  "use cache"; cacheLife("minutes"); cacheTag("travel");
  return get<DestinationCard[]>("/destinations");
}
export async function getDestination(slug: string) {
  "use cache"; cacheLife("minutes"); cacheTag("travel");
  const destination = await getOrNull<DestinationDetail>(`/destinations/${encodeURIComponent(slug)}`);
  return destination ? { ...destination, hotels: destination.hotels.map(cleanHotelCard) } : null;
}
export async function getActivities() {
  "use cache"; cacheLife("minutes"); cacheTag("travel");
  return get<ActivityCard[]>("/activities");
}
export async function getActivity(slug: string) {
  "use cache"; cacheLife("minutes"); cacheTag("travel");
  const activity = await getOrNull<ActivityDetail>(`/activities/${encodeURIComponent(slug)}`);
  return activity ? { ...activity, nearbyHotels: activity.nearbyHotels.map(cleanHotelCard) } : null;
}
export async function getHotels() {
  "use cache"; cacheLife("minutes"); cacheTag("travel");
  const hotels = await get<HotelCard[]>("/hotels");
  return hotels.map(cleanHotelCard);
}
export async function getHotel(slug: string) {
  "use cache"; cacheLife("minutes"); cacheTag("travel");
  const hotel = await getOrNull<HotelDetail>(`/hotels/${encodeURIComponent(slug)}`);
  return hotel ? {
    ...hotel,
    name: cleanHotelName(hotel.name),
    nearbyHotels: hotel.nearbyHotels.map(cleanHotelCard),
  } : null;
}

export const isSlug = (value: string) => /^[a-z0-9][a-z0-9-]{0,119}$/.test(value);

/** Page-shell settings from the admin. Never throws: a missing setting must not break a page. */
export interface SiteConfig { cjImpressionsPid: string | null; text: Record<string, string> }
export async function getSiteConfig(): Promise<SiteConfig> {
  "use cache"; cacheLife("minutes"); cacheTag("travel");
  try {
    const config = await get<Partial<SiteConfig>>("/site-config");
    const text = config.text && typeof config.text === "object" ? config.text : {};
    return { cjImpressionsPid: config.cjImpressionsPid ?? null, text };
  } catch { return { cjImpressionsPid: null, text: {} }; }
}
