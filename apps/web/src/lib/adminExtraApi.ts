import { API_BASE } from "@/lib/site";
import { safeFetch } from "@/lib/net";

export interface AdminInquiry {
  id: string; agencyId: string | null; fullName: string | null; email: string | null; phone: string | null;
  arrivalDate: string; departureDate: string; travelExperience: string; preferredContactChannel: string;
  notes: string | null; status: string; createdAt: string;
  planData?: { cities?: string[]; interests?: string[] } | null;
}

function headers(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem("lts_jwt_token") : null;
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

export async function fetchInquiries(): Promise<AdminInquiry[]> {
  const response = await safeFetch(`${API_BASE}/api/inquiries`, { headers: headers(), cache: "no-store" });
  if (!response.ok) throw new Error(`Could not load enquiries (${response.status}).`);
  return response.json();
}
