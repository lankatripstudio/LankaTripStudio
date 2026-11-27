import type { ArrivalDayChoice } from "@/lib/arrivalDay";
import type { DepartureDayChoice } from "@/lib/departureDay";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export interface CityActivity {
  id: string;
  name: string;
  category: string;
  durationHours: number;
  estimatedPriceUsd: number;
  description: string;
}

export interface City {
  id: string;
  name: string;
  province: string;
  latitude: number;
  longitude: number;
  description: string;
  imageUrl: string;
  activities: CityActivity[];
}

export interface AgencyPackage {
  id: string;
  supplierId: string;
  title: string;
  durationNights: number;
  destinationsCsv: string;
  priceFromUsd: number;
  highlights: string[];
}

export interface RouteStop {
  cityId: string;
  city: string;
  latitude: number;
  longitude: number;
  stayNights: number;
  stayPriority: number;
  sortOrder: number;
}

export interface ModelARoute extends ArrivalDayChoice, DepartureDayChoice {
  tripDraftId: string;
  destinationsCsv: string;
  totalDistanceKm: number;
  estimatedRoadKm: number;
  estimatedDriveHours: number;
  driveLegs: { from: string; to: string; roadKm: number; driveHours: number }[];
  routeWarnings: string[];
  stops: RouteStop[];
  days: { dayNumber: number; city: string; activities: string[]; summary: string }[];
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `Request failed (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export async function fetchCities(): Promise<City[]> {
  return readJson<City[]>(await fetch(`${API_BASE}/api/catalog/cities`, { cache: "no-store" }));
}

export async function fetchCitiesByActivities(activities: string[]): Promise<City[]> {
  const search = new URLSearchParams({ activities: activities.join(",") });
  return readJson<City[]>(await fetch(`${API_BASE}/api/catalog/cities/by-activities?${search}`, { cache: "no-store" }));
}

export async function fetchAgencyPackages(supplierId: string): Promise<AgencyPackage[]> {
  return readJson<AgencyPackage[]>(await fetch(`${API_BASE}/api/catalog/agencies/${supplierId}/packages`, { cache: "no-store" }));
}

export async function optimizeModelARoute(payload: {
  tripDraftId: string;
  agencySupplierId: string;
  destinations: { cityId: string; stayNights: number; stayPriority: number }[];
  interests: string[];
} & Partial<ArrivalDayChoice> & Partial<DepartureDayChoice>): Promise<ModelARoute> {
  return readJson<ModelARoute>(await fetch(`${API_BASE}/api/planning/model-a/optimize-route`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }));
}

export async function fetchModelARoute(tripId: string): Promise<ModelARoute | null> {
  const response = await fetch(`${API_BASE}/api/planning/model-a/${tripId}/route`, { cache: "no-store" });
  if (response.status === 404) return null;
  return readJson<ModelARoute>(response);
}

export async function submitAgencyInquiry(tripId: string, hotelCheckAssistanceRequested: boolean): Promise<{
  routeSummary: string;
  agencyEmailSent: boolean;
  operationsEmailSent: boolean;
}> {
  return readJson(await fetch(`${API_BASE}/api/planning/model-a/${tripId}/submit-inquiry`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hotelCheckAssistanceRequested }),
  }));
}
