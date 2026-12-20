"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Lock, Map } from "lucide-react";
import { listMyTrips, type SavedDraft } from "@/lib/savedDraftsApi";
import { saveState } from "@/lib/planner";
import { useAuth } from "@/context/AuthContext";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Alert, EmptyState, Spinner } from "@/components/ui/Feedback";
import { useT, dateLocale } from "@/lib/i18n";

export function MyTrips() {
  const { t, lang } = useT();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [drafts, setDrafts] = useState<SavedDraft[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Your trips are private: the ones saved with your account, plus the ones saved in this browser.
  useEffect(() => {
    if (isLoading) return;
    let live = true;
    listMyTrips(Boolean(user)).then((list) => { if (live) { setDrafts(list); setError(null); } })
      .catch((caught: Error) => { if (live) setError(caught.message); });
    return () => { live = false; };
  }, [user, isLoading]);

  const open = (draft: SavedDraft) => {
    saveState({ step: 3, model: "B", preferences: draft.tripData.preferences, departureDate: draft.tripData.departureDate,
      itinerary: draft.tripData.dailyPlan, savedDraftId: draft.id });
    router.push("/plan");
  };

  return (
    <div className="container-page py-12 md:py-16">
      {!user && !isLoading && (
        <div className="card flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-sm text-ink-soft"><Lock size={17} className="mt-0.5 shrink-0 text-lagoon" />
            {t("my.private")}</p>
          <ButtonLink href="/login" variant="secondary" className="shrink-0">{t("nav.signIn")}</ButtonLink>
        </div>
      )}
      {error && <Alert className="mt-6">{error}</Alert>}
      {!drafts && !error && <div className="mt-8 flex items-center gap-2 text-ink-soft"><Spinner /> {t("my.loading")}</div>}

      {drafts && drafts.length === 0 && (
        <div className="mt-8"><EmptyState title={t("my.none")} icon={<Map size={20} />} action={<ButtonLink href="/plan">{t("my.plan")}</ButtonLink>}>
          {t("my.build")}
        </EmptyState></div>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {drafts?.map((draft) => {
          const days = draft.tripData.dailyPlan ?? [];
          const route = [...new Set(days.map((day) => day.city))];
          return (
            <article key={draft.id} className="card flex flex-col p-6">
              <p className="flex items-center gap-1.5 text-sm text-ink-faint"><CalendarDays size={15} />
                {draft.tripData.preferences?.startDate} → {draft.tripData.departureDate} · {t("it.days", { n: days.length })}</p>
              <h2 className="mt-2 text-2xl">{route.join(" → ") || t("my.untitled")}</h2>
              <p className="mt-2 text-sm text-ink-soft">{t("my.savedBy", { name: draft.fullName, date: new Date(draft.updatedAt).toLocaleDateString(dateLocale(lang)) })}</p>
              <Button variant="secondary" onClick={() => open(draft)} className="mt-6 w-fit">{t("my.open")} <ArrowRight size={16} /></Button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
