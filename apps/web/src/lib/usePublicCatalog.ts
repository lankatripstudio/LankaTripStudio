"use client";

import { useEffect, useState } from "react";
import type { BusinessListing, CategoryType, CityData } from "@/types/travel";
import { categoryFallbackImage } from "@/lib/imageFallback";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5158";
interface ApiCity { id: string; name: string; province: string; latitude: number; longitude: number;
  description: string; imageUrl: string; activities: { id: string; name: string; category: string;
    durationHours: number; estimatedPriceUsd: number; description: string; imageUrl?: string }[] }
interface ApiListing { id: string; title: string; description: string; destination: string; category: string;
  starRating: number | null; basePriceUsd: number; pricingUnit: string; imageUrl: string }
interface ApiActivity { id: string; title: string; city: string; category: string; durationHours: number;
  priceUsd: number; description: string; imageUrl: string }

function imageUrl(value: string): string { return value.startsWith("/uploads/") ? `${API_BASE}${value}` : value; }
function category(value: string, title = "", description = ""): CategoryType {
  if (value === "Stay") return "Hotel";
  if (value === "Restaurant") return "Restaurant";
  if (value === "ClubOrPub") return /^Sample night club listing/i.test(description)
    || /night.?club|dance|\bdj\b|music club|music lounge/i.test(title) ? "NightClub" : "Pub";
  if (value === "ShowOrEvent") return "Show";
  if (value === "CarRental" || value === "LocalTransport") return "Transport";
  if (value === "Gem and Jewelleries") return "Gem and Jewelleries";
  return "Adventure";
}
function interestCategory(value: string): string {
  const normalized: Record<string, string> = { Heritage: "Cultural & Heritage", Wildlife: "Wildlife & Safari",
    Beaches: "Beaches & Relaxation", Adventure: "Adventure & Sports", Culinary: "Food & Culinary",
    Nature: "Nature & Scenery" };
  return normalized[value] ?? value;
}
function toBusiness(item: ApiListing): BusinessListing {
  const type = category(item.category, item.title, item.description);
  return { id: item.id, category: type, name: item.title, city: item.destination,
    image: imageUrl(item.imageUrl) || categoryFallbackImage(type), rating: item.starRating ?? 0, reviewsCount: 0,
    basePrice: item.basePriceUsd, pricingUnit: item.pricingUnit, description: item.description,
    tags: [item.category], googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.destination)}` };
}
function toActivity(item: ApiActivity): BusinessListing {
  const type = category(item.category, item.title, item.description);
  return { id: item.id, category: type, name: item.title, city: item.city,
    image: imageUrl(item.imageUrl) || categoryFallbackImage(item.category), rating: 0, reviewsCount: 0, basePrice: item.priceUsd,
    pricingUnit: "person", description: item.description, tags: [item.category],
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.city)}` };
}

export function usePublicCatalog() {
  const [cities, setCities] = useState<CityData[]>([]);
  const [listings, setListings] = useState<BusinessListing[]>([]);
  const [activities, setActivities] = useState<BusinessListing[]>([]);
  const [domains, setDomains] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    let request = 0;
    const refresh = () => {
      const version = ++request;
      setCities([]); setListings([]); setActivities([]); setDomains([]); setLoading(true);
      void Promise.all([fetch(`${API_BASE}/api/catalog/cities`, { cache: "no-store" }),
      fetch(`${API_BASE}/api/catalog/listings`, { cache: "no-store" }),
      fetch(`${API_BASE}/api/catalog/activities`, { cache: "no-store" }),
      fetch(`${API_BASE}/api/catalog/domains`, { cache: "no-store" })]).then(async ([cityResponse, listingResponse, activityResponse, domainResponse]) => {
      if (!cityResponse.ok || !listingResponse.ok || !activityResponse.ok || !domainResponse.ok) throw new Error("Catalog unavailable");
      const [apiCities, apiListings, apiActivities, apiDomains] = await Promise.all([
        cityResponse.json() as Promise<ApiCity[]>, listingResponse.json() as Promise<ApiListing[]>,
        activityResponse.json() as Promise<ApiActivity[]>, domainResponse.json() as Promise<{ domainKey: string }[]>]);
      if (!active || version !== request) return;
      setCities(apiCities.map((city) => ({ id: city.id, name: city.name, region: city.province,
        lat: city.latitude, lng: city.longitude, description: city.description, imageUrl: imageUrl(city.imageUrl),
        primaryInterests: [...new Set(city.activities.map((activity) => interestCategory(activity.category)))],
        places: city.activities.map((activity) => ({ id: activity.id, name: activity.name,
          category: interestCategory(activity.category), description: activity.description, durationHours: activity.durationHours,
          imageUrl: imageUrl(activity.imageUrl || city.imageUrl) })) })));
      setListings(apiListings.map(toBusiness));
      setActivities(apiActivities.map(toActivity));
      setDomains(apiDomains.map((domain) => domain.domainKey));
      setError(null);
      setLoading(false);
    }).catch(() => { if (active && version === request) { setError("The live catalog is unavailable. Please try again shortly."); setLoading(false); } });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => { active = false; window.removeEventListener("focus", refresh); };
  }, []);
  return { cities, listings, activities, domains, loading, error };
}
