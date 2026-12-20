import { adminJson } from "@/lib/adminCatalogApi";

export interface AdminHotel {
  id: string; slug: string; name: string; destinationIds: string[]; area: string; description: string; whySelected: string;
  stars: number | null; tier: string; bookingScore: number | null; bookingReviews: number | null; agodaScore: number | null; agodaReviews: number | null;
  bookingUrl: string; agodaUrl: string; websiteUrl: string; images: string[]; latitude: number | null; longitude: number | null;
  rank: number; isVisible: boolean; reviewNote: string; source: string; lastCheckedAt: string | null; updatedAt: string;
  googlePlaceId: string; googleName: string; googleStatus: string;
}
export interface AdminTour {
  id: string; slug: string; title: string; destinationIds: string[]; summary: string; description: string; whySelected: string; important: string;
  interest: string; tags: string[]; duration: string; rating: number | null; reviewCount: number | null; priceFromUsd: number | null;
  partnerUrl: string; images: string[]; latitude: number | null; longitude: number | null; rank: number; isVisible: boolean;
  reviewNote: string; source: string; lastCheckedAt: string | null; updatedAt: string;
}
export interface AdminPlace { id: string; name: string; slug: string; region: string; isVisible: boolean }
export interface TravelCatalog { hotels: AdminHotel[]; tours: AdminTour[]; destinations: AdminPlace[] }

export interface LinkPreview {
  ok: boolean; message?: string; partner?: string; partnerName?: string; cleanUrl?: string; changed?: boolean;
  commissionLink?: string | null; tracked?: boolean; missing?: string[];
  suggestion?: { name: string; place: string; tourId: string; destinationId: string | null };
  duplicate?: { name: string; slug: string } | null;
}
export interface AffiliateSettings {
  pid: string; clickDomain: string; impressions: boolean;
  programs: { partnerKey: string; name: string; advertiserId: string; aid: string; enabled: boolean; kind: string; ready: boolean }[];
}
export interface ClickReport {
  days: number; total: number; byPartner: { partnerKey: string; tracked: boolean; clicks: number }[];
  topItems: { type: string; id: string; name: string; clicks: number }[]; byDay: { day: string; clicks: number }[];
}

export const fetchTravelCatalog = () => adminJson<TravelCatalog>("/travel/catalog");
export const saveHotel = (id: string | null, input: Record<string, unknown>) =>
  adminJson<AdminHotel>(id ? `/travel/hotels/${id}` : "/travel/hotels", { method: id ? "PUT" : "POST", body: JSON.stringify(input) });
export const saveTour = (id: string | null, input: Record<string, unknown>) =>
  adminJson<AdminTour>(id ? `/travel/tours/${id}` : "/travel/tours", { method: id ? "PUT" : "POST", body: JSON.stringify(input) });
export const deleteTravelItem = (type: "hotels" | "tours", id: string) => adminJson<{ deleted: boolean }>(`/travel/${type}/${id}`, { method: "DELETE" });
export const setTravelVisibility = (type: "hotels" | "tours", id: string, isVisible: boolean) =>
  adminJson<{ isVisible: boolean }>(`/travel/${type}/${id}/visibility`, { method: "PATCH", body: JSON.stringify({ isVisible }) });
export const previewLink = (url: string, kind: "hotel" | "activity" | "any", exceptId?: string | null) =>
  adminJson<LinkPreview>("/affiliate/preview", { method: "POST", body: JSON.stringify({ url, kind, exceptId: exceptId ?? undefined }) });
export const fetchAffiliate = () => adminJson<AffiliateSettings>("/affiliate");
export const saveAffiliate = (input: { pid: string; impressions?: boolean; programs: { partnerKey: string; aid: string; advertiserId: string; enabled: boolean }[] }) =>
  adminJson<{ saved: boolean }>("/affiliate", { method: "PUT", body: JSON.stringify(input) });
export const fetchClicks = (days: number) => adminJson<ClickReport>(`/affiliate/clicks?days=${days}`);

export interface GoogleStatus {
  hasKey: boolean; keyEnd: string; matched: number; check: number; none: number; total: number;
  job: { running: boolean; done: number; total: number; matched: number; check: number; none: number; errors: number; lastError: string };
}
export interface GoogleCandidate { id: string; name: string; address: string; photoCount: number; nameScore: number; distanceKm: number | null; types: string[] }
export const fetchGoogle = () => adminJson<GoogleStatus>("/affiliate/google");
export const saveGoogleKey = (key: string) => adminJson<{ saved: boolean }>("/affiliate/google", { method: "PUT", body: JSON.stringify({ key }) });
export const googleMatchAll = (redo = false) => adminJson<GoogleStatus["job"]>("/travel/hotels/google-match-all", { method: "POST", body: JSON.stringify({ redo }) });
export const googleSearch = (id: string, query?: string) => adminJson<GoogleCandidate[]>(`/travel/hotels/${id}/google-search`, { method: "POST", body: JSON.stringify(query ? { query } : {}) });
export const setGooglePlace = (id: string, placeId: string, name: string) =>
  adminJson<AdminHotel>(`/travel/hotels/${id}/google`, { method: "PUT", body: JSON.stringify({ placeId, name }) });

export const fetchSiteText = () => adminJson<{ text: Record<string, string> }>("/site-text");
export const saveSiteText = (text: Record<string, string>) =>
  adminJson<{ text: Record<string, string> }>("/site-text", { method: "PUT", body: JSON.stringify({ text }) });
