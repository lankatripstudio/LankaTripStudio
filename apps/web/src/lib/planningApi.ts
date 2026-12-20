import { readArrivalDayChoice, type ArrivalDayChoice } from "@/lib/arrivalDay";
import { readDepartureDayChoice, type DepartureDayChoice } from "@/lib/departureDay";
import { safeFetch } from "@/lib/net";

// Same-origin: requests go through the website's /api proxy so the sign-in cookie is sent.
const API_BASE = "";
export const GUEST_DRAFT_KEY = "lts_guest_trip_draft_id";
const TOKEN_KEY = "lts_jwt_token";

export interface ListingSummary {
  id: string;
  title: string;
  description: string;
  destination: string;
  category: string;
  starRating: number | null;
  basePriceUsd: number;
  pricingUnit: string;
  allowsDeposit: boolean;
  cancellationPolicyText: string;
  freeCancellationDaysBefore: number | null;
  supplierName: string;
  isVerifiedSupplier: boolean;
  requiresManualCheck: boolean;
  imageUrl: string;
  vehicleType: string;
  vehicleCapacity: number | null;
  driverName: string;
  driverStatus: string;
}

export interface ItineraryItem {
  id: string;
  listingId: string | null;
  title: string;
  destination: string;
  category: string;
  dayNumber: number;
  sortOrder: number;
  serviceDate: string;
  quantity: number;
  unitPriceUsd: number;
  lineTotalUsd: number;
  supplierStatus: string;
  policySnapshot: string;
}

export interface TripDraft extends ArrivalDayChoice, DepartureDayChoice {
  id: string;
  referenceCode: string;
  travelerUserId: string | null;
  leadFullName: string;
  leadEmail: string;
  leadPhone: string;
  leadCountry: string;
  destinationsCsv: string;
  startDate: string | null;
  departureDate: string | null;
  totalDays: number;
  nights: number;
  datesFlexible: boolean;
  adults: number;
  children: number;
  pace: string;
  selectedPath: string;
  status: string;
  estimatedTotalUsd: number;
  items: ItineraryItem[];
  interestsJson: string;
  specialRequests: string | null;
  assignedStaffOrAgencyId: string | null;
  agencyHotelCheckAssistanceRequested: boolean;
  agencyInquirySubmittedAtUtc: string | null;
}

export interface CreateTripDraftPayload extends Partial<ArrivalDayChoice>, Partial<DepartureDayChoice> {
  leadFullName: string;
  leadEmail: string;
  leadPhone: string;
  leadCountry: string;
  destinationsCsv: string;
  startDate: string;
  departureDate: string;
  nights: number;
  datesFlexible: boolean;
  adults: number;
  children: number;
  pace: string;
  interestsJson?: string;
  specialRequests?: string;
  selectedPath: string;
}

function getAuthHeaders(): HeadersInit {
  const token =
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function fetchListings(params?: {
  destination?: string;
  category?: string;
  q?: string;
}): Promise<ListingSummary[]> {
  const search = new URLSearchParams();
  if (params?.destination && params.destination !== "All") {
    search.set("destination", params.destination);
  }
  if (params?.category && params.category !== "All") {
    search.set("category", params.category);
  }
  if (params?.q?.trim()) {
    search.set("q", params.q.trim());
  }

  const query = search.toString();
  const res = await safeFetch(
    `${API_BASE}/api/listings${query ? `?${query}` : ""}`,
    { cache: "no-store" }
  );
  if (!res.ok) throw new Error("Failed to load Sri Lanka catalog.");
  return res.json();
}

export async function createTripDraft(
  payload: CreateTripDraftPayload
): Promise<TripDraft> {
  const res = await safeFetch(`${API_BASE}/api/trip-drafts`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ ...readArrivalDayChoice(), ...readDepartureDayChoice(), ...payload }),
  });
  if (!res.ok) throw new Error("Could not create trip draft.");
  const draft: TripDraft = await res.json();

  if (typeof window !== "undefined" && !draft.travelerUserId) {
    localStorage.setItem(GUEST_DRAFT_KEY, draft.id);
  }
  return draft;
}

export async function fetchTripDraft(id: string): Promise<TripDraft | null> {
  const res = await safeFetch(`${API_BASE}/api/trip-drafts/${id}`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to load trip draft.");
  return res.json();
}

let arrivalSync: Promise<TripDraft | null> = Promise.resolve(null);
let departureSync: Promise<TripDraft | null> = Promise.resolve(null);

export function updateSavedTripArrival(choice: ArrivalDayChoice): Promise<TripDraft | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const draftId = localStorage.getItem(GUEST_DRAFT_KEY);
  if (!draftId) return Promise.resolve(null);
  const request = arrivalSync.catch(() => null).then(async () => {
    const response = await safeFetch(`${API_BASE}/api/trip-drafts/${draftId}`, {
      method: "PATCH", headers: getAuthHeaders(), body: JSON.stringify(choice),
    });
    if (!response.ok) throw new Error("Could not sync the arrival-day choice to your saved trip.");
    return response.json() as Promise<TripDraft>;
  });
  arrivalSync = request;
  return request;
}

export function updateSavedTripDeparture(choice: DepartureDayChoice): Promise<TripDraft | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const draftId = localStorage.getItem(GUEST_DRAFT_KEY);
  if (!draftId) return Promise.resolve(null);
  const request = departureSync.catch(() => null).then(async () => {
    const response = await safeFetch(`${API_BASE}/api/trip-drafts/${draftId}`, {
      method: "PATCH", headers: getAuthHeaders(), body: JSON.stringify(choice),
    });
    if (!response.ok) throw new Error("Could not sync the departure-day choice to your saved trip.");
    return response.json() as Promise<TripDraft>;
  });
  departureSync = request;
  return request;
}

export async function addItineraryItem(
  draftId: string,
  listingId: string,
  dayNumber: number,
  quantity: number = 1,
  serviceDate?: string
): Promise<TripDraft> {
  const res = await safeFetch(`${API_BASE}/api/trip-drafts/${draftId}/items`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ listingId, dayNumber, quantity, serviceDate }),
  });
  if (!res.ok) throw new Error("Could not add item to itinerary.");
  return res.json();
}

export async function removeItineraryItem(
  draftId: string,
  itemId: string
): Promise<TripDraft> {
  const res = await safeFetch(
    `${API_BASE}/api/trip-drafts/${draftId}/items/${itemId}`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || "Could not remove item from itinerary.");
  }
  return res.json();
}
