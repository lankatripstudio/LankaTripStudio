import type { CartAddOnItem, ItineraryDayPlan, TourPreferences } from "@/types/travel";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
export const SAVED_DRAFT_EMAIL_KEY = "lts_saved_draft_email";

export interface SavedTripData {
  preferences: TourPreferences;
  departureDate: string;
  dailyPlan: ItineraryDayPlan[];
  cartItems: CartAddOnItem[];
}

export interface SavedDraft {
  id: string;
  fullName: string;
  country: string;
  email: string;
  model: "B";
  stage: "PLAN_FULL_TRIP" | "ADD_ONS_BOOKINGS";
  tripData: SavedTripData;
  createdAt: string;
  updatedAt: string;
}

export type SavedDraftInput = Pick<SavedDraft, "fullName" | "country" | "email" | "model" | "stage" | "tripData">;

async function readResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || "Could not save or load your draft.");
  }
  return response.json();
}

export async function saveDraft(input: SavedDraftInput, id?: string): Promise<SavedDraft> {
  return readResponse<SavedDraft>(await fetch(`${API_BASE}/api/drafts${id ? `/${encodeURIComponent(id)}` : ""}`, {
    method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  }));
}

export async function listDrafts(email: string): Promise<SavedDraft[]> {
  return readResponse<SavedDraft[]>(await fetch(`${API_BASE}/api/drafts?email=${encodeURIComponent(email)}`, { cache: "no-store" }));
}

export async function getDraft(id: string, email: string): Promise<SavedDraft> {
  return readResponse<SavedDraft>(await fetch(`${API_BASE}/api/drafts/${encodeURIComponent(id)}?email=${encodeURIComponent(email)}`, { cache: "no-store" }));
}
