import type { CartAddOnItem, ItineraryDayPlan, TourPreferences } from "@/types/travel";
import { safeFetch } from "@/lib/net";

// Same-origin: requests go through the website's /api proxy so the sign-in cookie is sent.
const API_BASE = "";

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

/** Trips saved in this browser: their ids and private keys (the server only accepts the key). */
const LOCAL_KEY = "lts_saved_trips";
interface LocalTrip { id: string; key: string }
function localTrips(): LocalTrip[] {
  try {
    const list = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]") as LocalTrip[];
    return Array.isArray(list) ? list.filter((item) => item && typeof item.id === "string" && /^[a-f0-9]{64}$/.test(item.key)) : [];
  } catch { return []; }
}
function rememberTrip(id: string, key: string) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify([{ id, key }, ...localTrips().filter((item) => item.id !== id)].slice(0, 50))); } catch { /* private mode */ }
}
const keyFor = (id: string) => localTrips().find((item) => item.id === id)?.key;
const keyHeader = (id?: string): Record<string, string> => { const key = id ? keyFor(id) : undefined; return key ? { "X-Draft-Key": key } : {}; };

export async function saveDraft(input: SavedDraftInput, id?: string): Promise<SavedDraft> {
  const saved = await readResponse<SavedDraft & { accessKey?: string }>(await safeFetch(`${API_BASE}/api/drafts${id ? `/${encodeURIComponent(id)}` : ""}`, {
    method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json", ...keyHeader(id) }, body: JSON.stringify(input),
  }));
  if (saved.accessKey) rememberTrip(saved.id, saved.accessKey);
  return saved;
}

/** Trips saved with the signed-in account, plus the ones saved in this browser. Newest first, no duplicates. */
export async function listMyTrips(signedIn: boolean): Promise<SavedDraft[]> {
  const local = localTrips();
  const [account, here] = await Promise.all([
    signedIn ? readResponse<SavedDraft[]>(await safeFetch(`${API_BASE}/api/drafts`, { cache: "no-store" })) : Promise.resolve([] as SavedDraft[]),
    local.length ? readResponse<SavedDraft[]>(await safeFetch(`${API_BASE}/api/drafts/lookup`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: local }) })) : Promise.resolve([] as SavedDraft[]),
  ]);
  const seen = new Set<string>();
  return [...account, ...here].filter((draft) => !seen.has(draft.id) && Boolean(seen.add(draft.id)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getDraft(id: string): Promise<SavedDraft> {
  return readResponse<SavedDraft>(await safeFetch(`${API_BASE}/api/drafts/${encodeURIComponent(id)}`, { cache: "no-store", headers: keyHeader(id) }));
}
