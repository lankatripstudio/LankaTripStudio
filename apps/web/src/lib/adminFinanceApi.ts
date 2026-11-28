const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const TOKEN_KEY = "lts_jwt_token";

export interface AdminSupplierItem {
  id: string;
  supplierCode: string;
  businessName: string;
  primaryCategory: string;
  cityDistrict: string;
  contactEmail: string;
  contactPhone: string;
  sltdaLicenseNumber: string | null;
  licenseExpiryDate: string | null;
  verificationStatus: string;
  agreementStatus: string;
  hasSignedAgreement: boolean;
  commissionRate: number;
  listingsCount: number;
  createdAtUtc: string;
}

export interface AdminCatalogItem {
  id: string;
  isVisible: boolean;
  name?: string;
  title?: string;
  province?: string;
  cityId?: string;
  cityName?: string;
  category?: string;
  destination?: string;
  destinationsCsv?: string;
  supplierName?: string;
}
export interface AdminCatalog {
  domains: string[];
  destinations: AdminCatalogItem[];
  activities: AdminCatalogItem[];
  packages: AdminCatalogItem[];
  listings: AdminCatalogItem[];
}

export interface AuditLogItem {
  id: string;
  timestampUtc: string;
  actorUserId: string;
  actorRole: string;
  action: string;
  entityName: string;
  entityId: string;
  afterJson: string | null;
  source: string;
}

export interface FinanceLedgerItem {
  id: string;
  bookingId: string;
  bookingReference: string;
  gatewayProvider: string;
  gatewayTransactionRef: string;
  entryType: string;
  amount: number;
  currency: string;
  gatewayFee: number;
  netAmount: number;
  isSettled: boolean;
  maskedCardLast4: string | null;
  bookingPaymentStatus: string;
  createdAtUtc: string;
}

export interface FinanceOverview {
  grossCollectedUsd: number;
  totalGatewayFeesUsd: number;
  netSettledUsd: number;
  pendingSettlementUsd: number;
  totalRefundedUsd: number;
  ledgerEntries: FinanceLedgerItem[];
}

function getAuthHeaders(): HeadersInit {
  const token =
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function adminJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}/api/admin${path}`, { ...init, headers: getAuthHeaders(), cache: "no-store" });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || `Admin request failed (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export function fetchAdminCatalog(): Promise<AdminCatalog> { return adminJson<AdminCatalog>("/catalog"); }
export function createAdminDestination(input: { name: string; province: string; latitude: number; longitude: number;
  description: string; imageUrl: string; isVisible: boolean }) {
  return adminJson<{ id: string }>("/destinations", { method: "POST", body: JSON.stringify(input) });
}
export function createAdminActivity(input: { title: string; cityId: string; category: string; durationHours: number;
  priceUsd: number | null; description: string; imageUrl: string; isVisible: boolean }) {
  return adminJson<{ id: string }>("/activities", { method: "POST", body: JSON.stringify(input) });
}
export function updateAdminVisibility(type: "destinations" | "activities" | "packages" | "listings", id: string, isVisible: boolean) {
  return adminJson<{ id: string }>(`/visibility/${type}/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify({ isVisible }) });
}
export async function downloadSupplierAgreementPdf(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/admin/suppliers/${encodeURIComponent(id)}/agreement-pdf`, { headers: getAuthHeaders() });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || "Could not download the Partner Agreement PDF.");
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url; link.download = `LankaTripStudio-${id}-Agreement.pdf`; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function uploadAdminCatalogImage(file: File): Promise<string> {
  const token = localStorage.getItem(TOKEN_KEY);
  const body = new FormData(); body.append("file", file);
  const response = await fetch(`${API_BASE}/api/catalog/upload-image`, { method: "POST", body,
    headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) throw new Error("Could not upload the image.");
  const result = await response.json() as { imageUrl: string };
  return result.imageUrl;
}

// --- Admin Operations ---

export async function fetchAdminSuppliers(): Promise<AdminSupplierItem[]> {
  const res = await fetch(`${API_BASE}/api/admin/suppliers`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load suppliers.");
  return res.json();
}

export async function updateSupplierVerification(
  supplierId: string,
  verificationStatus: string,
  commissionRate?: number
): Promise<void> {
  const res = await fetch(
    `${API_BASE}/api/admin/suppliers/${supplierId}/verification`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ verificationStatus, commissionRate }),
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Could not update supplier status.");
  }
}

export async function fetchAuditLogs(take: number = 50): Promise<AuditLogItem[]> {
  const res = await fetch(`${API_BASE}/api/admin/audit-logs?take=${take}`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load audit logs.");
  return res.json();
}

// --- Finance & Settlement ---

export async function fetchFinanceOverview(): Promise<FinanceOverview> {
  const res = await fetch(`${API_BASE}/api/finance/overview`, {
    headers: getAuthHeaders(),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load finance overview.");
  return res.json();
}

export async function toggleLedgerSettled(ledgerId: string): Promise<void> {
  const res = await fetch(
    `${API_BASE}/api/finance/ledger/${ledgerId}/toggle-settled`,
    {
      method: "POST",
      headers: getAuthHeaders(),
    }
  );
  if (!res.ok) throw new Error("Could not update settlement state.");
}

export async function issueBookingRefund(
  bookingId: string,
  refundAmountUsd: number,
  reason: string
): Promise<void> {
  const res = await fetch(
    `${API_BASE}/api/finance/bookings/${bookingId}/refund`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ refundAmountUsd, reason }),
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Refund failed.");
  }
}
