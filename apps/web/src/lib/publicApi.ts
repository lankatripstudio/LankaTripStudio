import { API_BASE } from "@/lib/site";
import { safeFetch } from "@/lib/net";

export interface AgencySummary {
  id: string;
  businessName: string;
  cityDistrict: string;
  sltdaLicenseNumber: string | null;
  isVerified: boolean;
  summary: string;
  packages: { packageId: string; title: string; durationNights: number; destinationsCsv: string; priceFromUsd: number; highlights: string }[];
}

export interface ListingDetail {
  id: string; title: string; description: string; destination: string; category: string;
  starRating: number | null; basePriceUsd: number; pricingUnit: string; supplierName: string;
  isVerifiedSupplier: boolean; cancellationPolicyText?: string | null; imageUrl: string;
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await safeFetch(`${API_BASE}${path}`, { cache: "no-store", ...init });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || `Request failed (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export const fetchAgencies = () => json<AgencySummary[]>("/api/catalog/agencies");
export const fetchListing = (id: string) => json<ListingDetail>(`/api/catalog/listings/${encodeURIComponent(id)}`);

export interface InquiryInput {
  agencyId?: string | null;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  arrivalDate: string;
  departureDate: string;
  travelExperience: "Budget" | "Medium" | "Luxury";
  preferredContactChannel: "whatsapp" | "email";
  notes?: string;
  arrivalDayPreference?: "visit" | "rest" | "decide_later";
  arrivalColomboActivities?: string[];
  departureDayPreference?: "visit" | "airport_direct" | "decide_later";
  departureTime?: string;
  departureActivities?: string[];
  finalCity?: string;
  planDetails?: {
    interests: string[]; activities: string[]; cities: string[];
    days: { dayNumber: number; date: string; city: string; morning: string; afternoon: string; evening: string }[];
  };
}

export const submitInquiry = (input: InquiryInput) =>
  json<{ id?: string; message?: string }>("/api/inquiries", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });
