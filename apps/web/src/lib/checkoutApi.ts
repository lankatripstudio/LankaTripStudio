const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const TOKEN_KEY = "lts_jwt_token";
export const LAST_BOOKING_REF_KEY = "lts_last_booking_reference";

export interface Quote {
  id: string;
  tripDraftId: string;
  referenceCode: string;
  version: number;
  itemsSubtotalUsd: number;
  taxesUsd: number;
  serviceFeeUsd: number;
  platformCommissionDisclosedUsd: number;
  totalUsd: number;
  eligibleDepositUsd: number | null;
  expiresAtUtc: string;
  isAccepted: boolean;
}

export interface PaymentLedgerEntry {
  id: string;
  gatewayProvider: string;
  gatewayTransactionRef: string;
  entryType: string;
  amount: number;
  currency: string;
  isSettled: boolean;
  maskedCardLast4: string | null;
  createdAtUtc: string;
}

export interface Voucher {
  id: string;
  voucherCode: string;
  itineraryItemId: string;
  itemTitle: string;
  destination: string;
  serviceDate: string;
  quantity: number;
  status: string;
  supplierConfirmationRef: string;
  issuedAtUtc: string;
}

export interface Booking {
  id: string;
  bookingReference: string;
  tripDraftId: string;
  quoteId: string | null;
  operationalStatus: string;
  paymentStatus: string;
  totalAmountUsd: number;
  paidAmountUsd: number;
  balanceDueUsd: number;
  currency: string;
  payments: PaymentLedgerEntry[];
  vouchers: Voucher[];
  leadFullName: string;
  leadEmail: string;
  leadPhone: string;
  destinationsCsv: string;
  nights: number;
  adults: number;
}

export interface CheckoutPayload {
  tripDraftId: string;
  quoteId: string;
  paymentOption: "Deposit" | "Full";
  gatewayProvider: "PayHere" | "Stripe";
  maskedCardLast4?: string;
}

function getAuthHeaders(): HeadersInit {
  const token =
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function generateQuote(tripDraftId: string): Promise<Quote> {
  const res = await fetch(`${API_BASE}/api/quotes/generate/${tripDraftId}`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to generate quote.");
  }
  return res.json();
}

export async function fetchLatestQuote(
  tripDraftId: string
): Promise<Quote | null> {
  const res = await fetch(`${API_BASE}/api/quotes/by-draft/${tripDraftId}`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to load quote.");
  return res.json();
}

export async function submitCheckout(payload: CheckoutPayload): Promise<Booking> {
  const res = await fetch(`${API_BASE}/api/bookings/checkout`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Checkout failed.");
  }
  const booking: Booking = await res.json();
  if (typeof window !== "undefined") {
    localStorage.setItem(LAST_BOOKING_REF_KEY, booking.bookingReference);
  }
  return booking;
}

export async function fetchBookingByReference(
  reference: string
): Promise<Booking | null> {
  const res = await fetch(
    `${API_BASE}/api/bookings/${encodeURIComponent(reference)}`,
    {
      headers: getAuthHeaders(),
      cache: "no-store",
    }
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to load booking.");
  return res.json();
}

export async function fetchMyBookings(): Promise<Booking[]> {
  const res = await fetch(`${API_BASE}/api/bookings/my`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (res.status === 401) return [];
  if (!res.ok) throw new Error("Failed to load your bookings.");
  return res.json();
}
