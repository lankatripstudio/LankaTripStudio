import { API_BASE } from "@/lib/site";

const TOKEN_KEY = "lts_jwt_token";

export interface AdminDomain { domainKey: string; label: string; isVisible: boolean }

export interface AdminDestination {
  id: string; name: string; province: string; latitude: number; longitude: number; description: string; imageUrl: string;
  isVisible: boolean; domainKey: string | null; interests: string[]; minNights: number; idealNights: number; maxNights: number;
  popularity: number; isFeatured: boolean; sortOrder: number; activityCount: number; updatedAt: string;
  slug: string; region: string; tagline: string; story: string; bestTime: string; gallery: string[]; visitRank: number;
}

export interface AdminActivity {
  id: string; title: string; cityId: string; cityName: string; category: string; durationHours: number; priceUsd: number | null;
  description: string; imageUrl: string; isVisible: boolean; domainKey: string | null; latitude: number | null; longitude: number | null;
  locationVerified: boolean; tags: string[]; provider: string; partnerUrl: string; trackingLink: string; whyChosen: string;
  rank: number; lastCheckedAt: string | null; updatedAt: string;
}

export interface AdminInterest {
  id: string; name: string; description: string; imageUrl: string; domainKey: string; sortOrder: number; isVisible: boolean; activityCount: number;
}

export interface AdminPartner {
  id: string; name: string; role: string; website: string; logoUrl: string; description: string; sortOrder: number; isVisible: boolean;
}

export interface AdminFullCatalog {
  domains: AdminDomain[];
  destinations: AdminDestination[];
  activities: AdminActivity[];
  interests: AdminInterest[];
  partners: AdminPartner[];
}

export type CatalogKind = "destinations" | "activities" | "interests" | "partners";
export interface ImportResult { created: number; updated: number; errors: { row: number; message: string }[] }

export async function adminJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/admin${path}`, { ...init, cache: "no-store",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  } catch {
    throw new Error("We can't reach the server right now. Check your connection and try again in a moment.");
  }
  if (response.status === 401 || response.status === 403) {
    // AdminShell shows a pop-up with a "Sign in again" button.
    if (typeof window !== "undefined") window.dispatchEvent(new Event("lts:session-expired"));
    throw new Error("Your admin session has ended. Sign in again.");
  }
  if (response.status === 429) throw new Error("Too many requests at once. Please wait a moment and try again.");
  if (response.status === 503) throw new Error("The service is briefly unavailable. Please try again in a moment.");
  if (response.status === 404) throw new Error("That item no longer exists. Reload the page.");
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || `The request failed (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export const fetchFullCatalog = () => adminJson<AdminFullCatalog>("/catalog");

export function saveCatalogItem<T>(kind: CatalogKind, id: string | null, input: Record<string, unknown>): Promise<T> {
  return adminJson<T>(id ? `/${kind}/${encodeURIComponent(id)}` : `/${kind}`, { method: id ? "PUT" : "POST", body: JSON.stringify(input) });
}

export const deleteCatalogItem = (kind: CatalogKind, id: string) =>
  adminJson<{ id: string }>(`/${kind}/${encodeURIComponent(id)}`, { method: "DELETE" });

export const setCatalogVisibility = (kind: CatalogKind, id: string, isVisible: boolean) =>
  adminJson<{ id: string }>(`/visibility/${kind}/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ isVisible }) });

export const setDestinationFeatured = (id: string, isFeatured: boolean) =>
  adminJson<{ id: string }>(`/featured/destinations/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ isFeatured }) });

export const importCatalogRows = (kind: CatalogKind, rows: Record<string, string>[]) =>
  adminJson<ImportResult>(`/import/${kind}`, { method: "POST", body: JSON.stringify({ rows }) });

export async function uploadCatalogImage(file: File): Promise<string> {
  const token = localStorage.getItem(TOKEN_KEY);
  const body = new FormData(); body.append("file", file);
  const response = await fetch(`${API_BASE}/api/catalog/upload-image`, { method: "POST", body,
    headers: token ? { Authorization: `Bearer ${token}` } : {} }).catch(() => null);
  if (!response) throw new Error("The API is not reachable.");
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || "Could not upload the image.");
  }
  return (await response.json() as { imageUrl: string }).imageUrl;
}

/** Turns a stored image value into something an <img> can load (uploads live on the API server). */
export function imageSrc(value: string | null | undefined): string {
  if (!value) return "";
  return value.startsWith("/uploads/") ? `${API_BASE}${value}` : value;
}
