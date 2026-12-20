import { safeFetch } from "@/lib/net";
// Same-origin: requests go through the website's /api proxy so the sign-in cookie is sent.
const API_BASE = "";
const TOKEN_KEY = "lts_jwt_token";

export interface SupplierProfile {
  id: string;
  supplierCode: string;
  ownerUserId: string;
  businessName: string;
  primaryCategory: string;
  cityDistrict: string;
  contactEmail: string;
  contactPhone: string;
  sltdaLicenseNumber: string | null;
  licenseExpiryDate: string | null;
  verificationStatus: string;
  agreementStatus: string;
  hasApprovedAgreementPdf: boolean;
  commissionRate: number;
  bankAccountMasked: string | null;
}

export interface UpsertSupplierProfilePayload {
  businessName: string;
  primaryCategory: string;
  cityDistrict: string;
  contactEmail: string;
  contactPhone: string;
  sltdaLicenseNumber?: string;
  licenseExpiryDate?: string | null;
  bankAccountMasked?: string;
}

export interface PartnerListing {
  id: string;
  title: string;
  description: string;
  category: string;
  destination: string;
  starRating: number | null;
  basePriceUsd: number;
  pricingUnit: string;
  requiresManualCheck: boolean;
  allowsDeposit: boolean;
  cancellationPolicyText: string;
  freeCancellationDaysBefore: number | null;
  isPublished: boolean;
  imageUrl: string;
  vehicleType: string;
  vehicleCapacity: number | null;
  driverName: string;
  driverStatus: string;
}

export function resolveListingImageUrl(imageUrl: string): string {
  return imageUrl.startsWith("/uploads/")
    ? `${API_BASE.replace(/\/$/, "")}${imageUrl}`
    : imageUrl;
}

export async function uploadListingImage(file: File): Promise<string> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  const form = new FormData();
  form.append("file", file);
  const res = await safeFetch(`${API_BASE}/api/catalog/upload-image`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Could not upload the image.");
  }
  const data: { imageUrl: string } = await res.json();
  return data.imageUrl;
}

export interface CreatePartnerListingPayload {
  title: string;
  description: string;
  category: string;
  destination: string;
  starRating: number | null;
  basePriceUsd: number;
  pricingUnit: string;
  requiresManualCheck: boolean;
  allowsDeposit: boolean;
  cancellationPolicyText: string;
  freeCancellationDaysBefore: number | null;
  imageUrl: string;
  vehicleType?: string;
  vehicleCapacity?: number | null;
  driverName?: string;
  driverStatus?: string;
}

export interface SupplierAvailabilityRequest {
  itineraryItemId: string;
  tripReferenceCode: string;
  leadFullName: string;
  listingTitle: string;
  destination: string;
  serviceDate: string;
  quantity: number;
  estimatedPriceUsd: number;
  confirmedPriceUsd: number | null;
  supplierStatus: string;
  supplierReplyDeadlineUtc: string | null;
}

export interface PlannerTripSummary {
  id: string;
  referenceCode: string;
  leadFullName: string;
  leadEmail: string;
  destinationsCsv: string;
  startDate: string | null;
  nights: number;
  adults: number;
  children: number;
  selectedPath: string;
  status: string;
  assignedStaffOrAgencyId: string | null;
  itemsCount: number;
  estimatedTotalUsd: number;
}

function getAuthHeaders(): HeadersInit {
  const token =
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// --- Supplier Portal Endpoints ---

export async function fetchSupplierProfile(): Promise<SupplierProfile | null> {
  const res = await safeFetch(`${API_BASE}/api/partner/supplier/profile`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to load supplier profile.");
  return res.json();
}

export async function upsertSupplierProfile(
  payload: UpsertSupplierProfilePayload
): Promise<SupplierProfile> {
  const res = await safeFetch(`${API_BASE}/api/partner/supplier/profile`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Could not save supplier profile.");
  }
  return res.json();
}

export async function fetchPartnerListings(): Promise<PartnerListing[]> {
  const res = await safeFetch(`${API_BASE}/api/partner/supplier/listings`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load partner listings.");
  return res.json();
}

export async function createSupplierListing(
  payload: CreatePartnerListingPayload
): Promise<PartnerListing> {
  const res = await safeFetch(`${API_BASE}/api/partner/supplier/listings`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Could not publish listing.");
  }
  return res.json();
}

export async function fetchAvailabilityRequests(): Promise<
  SupplierAvailabilityRequest[]
> {
  const res = await safeFetch(
    `${API_BASE}/api/partner/supplier/availability-requests`,
    {
      headers: getAuthHeaders(),
      cache: "no-store",
    }
  );
  if (!res.ok) throw new Error("Failed to load availability requests.");
  return res.json();
}

export async function respondToAvailability(
  itemId: string,
  decision: "Confirmed" | "Declined" | "NeedsReplacement",
  confirmedPriceUsd?: number
): Promise<void> {
  const res = await safeFetch(
    `${API_BASE}/api/partner/supplier/availability-requests/${itemId}/respond`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ decision, confirmedPriceUsd }),
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Could not submit availability response.");
  }
}

// --- Planner & Agency Workspace Endpoints ---

export async function fetchPlannerTrips(): Promise<PlannerTripSummary[]> {
  const res = await safeFetch(`${API_BASE}/api/partner/planner/trips`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load trip queue.");
  return res.json();
}

export async function claimPlannerTrip(draftId: string): Promise<void> {
  const res = await safeFetch(
    `${API_BASE}/api/partner/planner/trips/${draftId}/claim`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );
  if (!res.ok) throw new Error("Could not claim trip draft.");
}

export async function dispatchSlaChecks(draftId: string): Promise<void> {
  const res = await safeFetch(
    `${API_BASE}/api/partner/planner/trips/${draftId}/dispatch-sla-checks`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );
  if (!res.ok) throw new Error("Could not dispatch SLA checks.");
}

export async function updatePlannerItem(
  itemId: string,
  confirmedPriceUsd: number,
  supplierStatus: string
): Promise<void> {
  const res = await safeFetch(`${API_BASE}/api/partner/planner/items/${itemId}`, {
    method: "PATCH",
    headers: getAuthHeaders(),
    body: JSON.stringify({ confirmedPriceUsd, supplierStatus }),
  });
  if (!res.ok) throw new Error("Could not update itinerary item.");
}
