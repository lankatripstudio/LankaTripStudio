"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { BusinessListing, CategoryType, CityData, InterestData, PartnerData } from "@/types/travel";
import { API_BASE } from "@/lib/site";
import { safeFetch } from "@/lib/net";

const FRESH_MS = 5 * 60 * 1000; // re-check the catalog at most every 5 minutes

interface ApiActivity {
  id: string; name: string; category: string; durationHours: number; estimatedPriceUsd: number; description: string; imageUrl?: string;
  latitude?: number | null; longitude?: number | null; locationVerified?: boolean; tags?: string[]; provider?: string;
  partnerUrl?: string; whyChosen?: string; rank?: number;
}
interface ApiCity {
  id: string; name: string; province: string; latitude: number; longitude: number; description: string; imageUrl: string;
  interests?: string[]; minNights?: number; idealNights?: number; maxNights?: number; popularity?: number;
  isFeatured?: boolean; sortOrder?: number; activities: ApiActivity[];
}
interface ApiListing { id: string; title: string; description: string; destination: string; category: string;
  starRating: number | null; basePriceUsd: number; pricingUnit: string; imageUrl: string }
interface ApiFlatActivity { id: string; title: string; city: string; category: string; durationHours: number;
  priceUsd: number; description: string; imageUrl: string }

/** Uploaded files live on the API server; everything else (https links, /images/…) is used as it is. */
export function mediaUrl(value?: string | null): string {
  if (!value) return "";
  return value.startsWith("/uploads/") ? `${API_BASE}${value}` : value;
}
function category(value: string): CategoryType {
  if (value === "Stay") return "Hotel";
  if (value === "Restaurant") return "Restaurant";
  if (value === "ClubOrPub") return "Pub";
  if (value === "ShowOrEvent") return "Show";
  if (value === "CarRental" || value === "LocalTransport") return "Transport";
  if (value === "Gem and Jewelleries") return "Gem and Jewelleries";
  return "Adventure";
}
function toBusiness(item: ApiListing): BusinessListing {
  return { id: item.id, category: category(item.category), name: item.title, city: item.destination,
    image: mediaUrl(item.imageUrl), rating: item.starRating ?? 0, reviewsCount: 0,
    basePrice: item.basePriceUsd, pricingUnit: item.pricingUnit, description: item.description,
    tags: [item.category], googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.destination)}` };
}
function toActivity(item: ApiFlatActivity): BusinessListing {
  return { id: item.id, category: category(item.category), name: item.title, city: item.city,
    image: mediaUrl(item.imageUrl), rating: 0, reviewsCount: 0, basePrice: item.priceUsd,
    pricingUnit: "person", description: item.description, tags: [item.category],
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.city)}` };
}
function toCity(city: ApiCity): CityData {
  const cityImage = mediaUrl(city.imageUrl);
  const activityInterests = city.activities.map((activity) => activity.category);
  return {
    id: city.id, name: city.name, region: city.province, lat: city.latitude, lng: city.longitude,
    description: city.description, imageUrl: cityImage,
    // Interests set on the destination come first, then any extra ones its activities cover.
    primaryInterests: [...new Set([...(city.interests ?? []), ...activityInterests])],
    places: city.activities.map((activity) => ({ id: activity.id, name: activity.name, category: activity.category,
      description: activity.description, durationHours: activity.durationHours, imageUrl: mediaUrl(activity.imageUrl),
      lat: activity.latitude ?? null, lng: activity.longitude ?? null, locationVerified: activity.locationVerified ?? true,
      tags: activity.tags ?? [], provider: activity.provider ?? "", partnerUrl: activity.partnerUrl ?? "",
      whyChosen: activity.whyChosen ?? "", rank: activity.rank ?? 0 })),
    stay: city.idealNights ? { minNights: city.minNights ?? 1, idealNights: city.idealNights, maxNights: city.maxNights ?? city.idealNights + 1,
      popularity: city.popularity ?? 3 } : undefined,
    featured: Boolean(city.isFeatured), sortOrder: city.sortOrder ?? 0,
  };
}

interface CatalogState {
  cities: CityData[]; listings: BusinessListing[]; activities: BusinessListing[]; domains: string[];
  interests: InterestData[]; partners: PartnerData[];
  loading: boolean; error: string | null;
}

/*
 * One shared catalog for the whole app. Every component reads the same data,
 * the API is called once (not once per component), and a refresh never blanks the page.
 */
const EMPTY: CatalogState = { cities: [], listings: [], activities: [], domains: [], interests: [], partners: [], loading: true, error: null };
let state: CatalogState = EMPTY;
let loadedAt = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

async function getJson<T>(path: string, fallback?: T): Promise<T> {
  const response = await safeFetch(`${API_BASE}${path}`, { cache: "no-store" });
  if (!response.ok) {
    if (fallback !== undefined) return fallback;
    throw new Error("Catalog unavailable");
  }
  return response.json() as Promise<T>;
}

async function load() {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const [apiCities, apiListings, apiActivities, apiDomains, interests, partners] = await Promise.all([
        getJson<ApiCity[]>("/api/catalog/cities"),
        getJson<ApiListing[]>("/api/catalog/listings", []),
        getJson<ApiFlatActivity[]>("/api/catalog/activities", []),
        getJson<{ domainKey: string }[]>("/api/catalog/domains", []),
        getJson<InterestData[]>("/api/catalog/interests", []),
        getJson<PartnerData[]>("/api/catalog/partners", [])]);
      state = {
        cities: apiCities.map(toCity),
        listings: apiListings.map(toBusiness),
        activities: apiActivities.map(toActivity),
        domains: apiDomains.map((domain) => domain.domainKey),
        interests: interests.map((item) => ({ ...item, imageUrl: mediaUrl(item.imageUrl) })),
        partners,
        loading: false, error: null,
      };
      loadedAt = Date.now();
    } catch {
      // Keep any data we already have; only show the error when there is nothing to show.
      state = { ...state, loading: false, error: state.cities.length ? null : "The live catalog is unavailable. Please try again shortly." };
    } finally {
      inflight = null;
      emit();
    }
  })();
  return inflight;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePublicCatalog() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  useEffect(() => {
    if (Date.now() - loadedAt > FRESH_MS) void load();
    const onFocus = () => { if (Date.now() - loadedAt > FRESH_MS) void load(); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);
  return snapshot;
}

/** Interest names to offer: from the catalog's interests list, else whatever the destinations use. */
export function interestNames(catalog: Pick<CatalogState, "interests" | "cities">): string[] {
  if (catalog.interests.length) return catalog.interests.map((item) => item.name);
  return [...new Set(catalog.cities.flatMap((city) => city.primaryInterests))];
}
