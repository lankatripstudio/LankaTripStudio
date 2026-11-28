"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { listDrafts, SAVED_DRAFT_EMAIL_KEY, type SavedDraft } from "@/lib/savedDraftsApi";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";

export default function HistoryPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const knownEmail = localStorage.getItem(SAVED_DRAFT_EMAIL_KEY) || user?.email || "";
    if (!knownEmail) return;
    void Promise.resolve().then(() => { setEmail(knownEmail); setLoading(true); });
    void listDrafts(knownEmail).then((items) => {
      setDrafts(items); setSelectedId(items[0]?.id ?? null); setError("");
    }).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load drafts."))
      .finally(() => setLoading(false));
  }, [user?.email]);

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const items = await listDrafts(email.trim());
      localStorage.setItem(SAVED_DRAFT_EMAIL_KEY, email.trim());
      setDrafts(items); setSelectedId(items[0]?.id ?? null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load drafts."); }
    finally { setLoading(false); }
  }

  const selected = drafts.find((draft) => draft.id === selectedId);
  const route = selected ? [...new Set((selected.tripData.dailyPlan || []).map((day) => day.city))] : [];
  const destinations = (draft: SavedDraft) => [...new Set((draft.tripData.dailyPlan || []).map((day) => day.city))].length
    ? [...new Set(draft.tripData.dailyPlan.map((day) => day.city))]
    : draft.tripData.preferences.selectedDestinations || [];

  return <main className="min-h-screen bg-[#d8e3e2] px-4 py-10 text-[#0d2b2a] sm:px-6">
    <div className="mx-auto max-w-6xl">
      <h1 className="font-editorial text-3xl font-bold sm:text-4xl">History and Graph</h1>
      <p className="mt-2 text-sm text-[#46636c]">Find saved plans, review their route, and continue where you left off.</p>
      <form onSubmit={search} className="mt-6 flex max-w-xl gap-2">
        <label className="sr-only" htmlFor="draft-email">Email address</label>
        <input id="draft-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email used to save your draft" className="min-w-0 flex-1 rounded-xl border border-[#0d2b2a]/20 bg-white p-3 text-sm" />
        <button type="submit" disabled={loading} className="rounded-xl bg-[#0d2b2a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Find drafts</button>
      </form>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm">Loading drafts…</p>}
      {!loading && drafts.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-sm">No saved drafts found for this email.</p>}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-4">{drafts.map((draft) => <article key={draft.id} className={`rounded-2xl border bg-white p-5 shadow-sm ${selectedId === draft.id ? 'border-[#0d2b2a]' : 'border-transparent'}`}>
          <button type="button" onClick={() => setSelectedId(draft.id)} className="w-full text-left">
            <span className="text-xs font-bold uppercase text-[#0d7a59]">{draft.stage === 'ADD_ONS_BOOKINGS' ? 'Add-Ons & Bookings' : 'Plan Full Trip'}</span>
            <h2 className="mt-1 text-xl font-bold">{draft.fullName}</h2>
            <p className="text-sm text-[#46636c]">{draft.country} · {draft.tripData.preferences.tier || 'Medium'}</p>
            <p className="mt-2 text-sm">{destinations(draft).join(' → ') || 'Destinations to be planned'}</p>
            <p className="mt-2 text-xs text-[#46636c]">Updated {new Date(draft.updatedAt).toLocaleString()}</p>
          </button>
          <Link href={`/plan?model=B&draft=${encodeURIComponent(draft.id)}`} className="mt-4 inline-block rounded-full bg-[#f6ff52] px-5 py-2.5 text-xs font-extrabold">Continue Draft →</Link>
        </article>)}</div>
        {selected && <section className="h-fit rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-xl font-bold">Route summary</h2>
          <p className="mt-1 text-sm text-[#46636c]">{selected.tripData.preferences.startDate || 'Date to be chosen'} · {selected.tripData.preferences.adults} adults · {selected.tripData.preferences.children} children</p>
          <div className="mt-4"><SriLankaRouteMap destinations={route.length ? route : destinations(selected)} height="320px" showRoute /></div>
          <p className="mt-3 text-sm font-semibold">{(route.length ? route : destinations(selected)).join(' → ') || 'Choose destinations in your draft.'}</p>
        </section>}
      </div>
    </div>
  </main>;
}
