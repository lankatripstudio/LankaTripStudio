"use client";

import { useCallback, useEffect, useState } from "react";
import type { BusinessListing, CategoryType, CityData } from "@/types/travel";
import { catalogImageUrl as imageUrl, fetchCatalog } from "@/lib/catalogApi";

interface ApiCity { id: string; name: string; province: string; latitude: number; longitude: number;
  description: string; imageUrl: string; activities: { id: string; name: string; category: string;
    durationHours: number; estimatedPriceUsd: number; description: string; imageUrl?: string }[] }
interface ApiListing { id: string; title: string; description: string; destination: string; category: string;
  starRating: number | null; basePriceUsd: number; pricingUnit: string; imageUrl: string }
interface ApiActivity { id: string; title: string; city: string; category: string; durationHours: number;
  priceUsd: number; description: string; imageUrl: string }

function category(value: string): CategoryType {
  if (value === "Stay") return "Hotel";
  if (value === "Restaurant") return "Restaurant";
  if (value === "ClubOrPub") return "Pub";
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
  return { id: item.id, category: category(item.category), name: item.title, city: item.destination,
    image: imageUrl(item.imageUrl), rating: item.starRating ?? 0, reviewsCount: 0,
    basePrice: item.basePriceUsd, pricingUnit: item.pricingUnit, description: item.description,
    tags: [item.category], googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.destination)}` };
}
function toActivity(item: ApiActivity): BusinessListing {
  return { id: item.id, category: category(item.category), name: item.title, city: item.city,
    image: imageUrl(item.imageUrl), rating: 0, reviewsCount: 0, basePrice: item.priceUsd,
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
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = AbortSignal.timeout(12000);
    const signal = AbortSignal.any([controller.signal, timeout]);
    void Promise.all([
      fetchCatalog<ApiCity[]>("cities", signal),
      fetchCatalog<ApiListing[]>("listings", signal),
      fetchCatalog<ApiActivity[]>("activities", signal),
      fetchCatalog<{ domainKey: string }[]>("domains", signal),
    ]).then(([apiCities, apiListings, apiActivities, apiDomains]) => {
      if (controller.signal.aborted) return;
      const nextCities = apiCities.map((city) => ({ id: city.id, name: city.name, region: city.province,
        lat: city.latitude, lng: city.longitude, description: city.description, imageUrl: imageUrl(city.imageUrl),
        primaryInterests: [...new Set(city.activities.map((activity) => interestCategory(activity.category)))],
        places: city.activities.map((activity) => ({ id: activity.id, name: activity.name,
          category: interestCategory(activity.category), description: activity.description, durationHours: activity.durationHours,
          imageUrl: imageUrl(activity.imageUrl || city.imageUrl) })) }));
      const nextListings = apiListings.map(toBusiness);
      const nextActivities = apiActivities.map(toActivity);
      const nextDomains = apiDomains.map((domain) => domain.domainKey);
      setCities(nextCities);
      setListings(nextListings);
      setActivities(nextActivities);
      setDomains(nextDomains);
    }).catch((cause: unknown) => {
      if (controller.signal.aborted) return;
      setCities([]);
      setListings([]);
      setActivities([]);
      setDomains([]);
      setError(timeout.aborted ? "The live catalog took too long to respond." :
        cause instanceof Error && cause.message.startsWith("The live catalog")
          ? cause.message : "The live catalog is unavailable. Please try again shortly.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
      controller.abort();
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (loading) return;
    window.addEventListener("focus", retry);
    return () => window.removeEventListener("focus", retry);
  }, [loading, retry]);

  return { cities, listings, activities, domains, loading, error, retry };
}
