"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Map } from "lucide-react";
import { listDrafts, SAVED_DRAFT_EMAIL_KEY, type SavedDraft } from "@/lib/savedDraftsApi";
import { saveState } from "@/lib/planner";
import { useAuth } from "@/context/AuthContext";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Alert, EmptyState, Spinner } from "@/components/ui/Feedback";

export function MyTrips() {
  const router = useRouter();
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [drafts, setDrafts] = useState<SavedDraft[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (value: string) => {
    if (!/^\S+@\S+\.\S+$/.test(value)) { setError("Enter the email you used when saving your trip."); return; }
    setLoading(true); setError(null);
    try { setDrafts(await listDrafts(value.trim())); localStorage.setItem(SAVED_DRAFT_EMAIL_KEY, value.trim()); }
    catch (caught) { setError((caught as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    let stored = "";
    try { stored = localStorage.getItem(SAVED_DRAFT_EMAIL_KEY) ?? ""; } catch { /* ignore */ }
    const initial = user?.email || stored;
    if (initial) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEmail(initial);
      void load(initial);
    }
  }, [user?.email]);

  const open = (draft: SavedDraft) => {
    saveState({ step: 3, model: "B", preferences: draft.tripData.preferences, departureDate: draft.tripData.departureDate,
      itinerary: draft.tripData.dailyPlan, savedDraftId: draft.id });
    router.push("/plan");
  };

  return (
    <div className="container-page py-12 md:py-16">
      <form onSubmit={(event) => { event.preventDefault(); void load(email); }} className="card flex flex-col gap-3 p-4 sm:flex-row">
        <label htmlFor="trips-email" className="sr-only">Email</label>
        <Input id="trips-email" type="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
        <Button type="submit" disabled={loading} className="sm:w-48">{loading ? <Spinner /> : "Find my trips"}</Button>
      </form>
      {error && <Alert className="mt-6">{error}</Alert>}

      {drafts && drafts.length === 0 && (
        <div className="mt-8"><EmptyState title="No saved trips for this email" icon={<Map size={20} />} action={<ButtonLink href="/plan">Plan a trip</ButtonLink>}>
          Build a route in the planner and choose “Save this trip”.
        </EmptyState></div>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {drafts?.map((draft) => {
          const days = draft.tripData.dailyPlan ?? [];
          const route = [...new Set(days.map((day) => day.city))];
          return (
            <article key={draft.id} className="card flex flex-col p-6">
              <p className="flex items-center gap-1.5 text-sm text-ink-faint"><CalendarDays size={15} />
                {draft.tripData.preferences?.startDate} → {draft.tripData.departureDate} · {days.length} days</p>
              <h2 className="mt-2 text-2xl">{route.join(" → ") || "Untitled trip"}</h2>
              <p className="mt-2 text-sm text-ink-soft">Saved by {draft.fullName} · updated {new Date(draft.updatedAt).toLocaleDateString("en-GB")}</p>
              <Button variant="secondary" onClick={() => open(draft)} className="mt-6 w-fit">Open in planner <ArrowRight size={16} /></Button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
