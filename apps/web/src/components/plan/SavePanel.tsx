"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Check, Save } from "lucide-react";
import type { PlannerState } from "@/lib/planner";
import type { ItineraryDayPlan } from "@/types/travel";
import { saveDraft } from "@/lib/savedDraftsApi";
import { useAuth } from "@/context/AuthContext";
import { useT, TRich } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

export function SavePanel({ state, days, onSaved, onClose }: { state: PlannerState; days: ItineraryDayPlan[]; onSaved: (id: string) => void; onClose: () => void }) {
  const formId = useId();
  const { t } = useT();
  const { user } = useAuth();
  const [form, setForm] = useState({ fullName: user?.fullName ?? "", email: user?.email ?? "", country: "" });
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.fullName.trim() || !form.country.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) {
      setError(t("it.saveErr")); return;
    }
    setStatus("saving");
    try {
      const draft = await saveDraft({ fullName: form.fullName.trim(), email: form.email.trim(), country: form.country.trim(),
        model: "B", stage: "PLAN_FULL_TRIP",
        tripData: { preferences: state.preferences, departureDate: state.departureDate, dailyPlan: days, cartItems: [] } }, state.savedDraftId);
      onSaved(draft.id);
      setStatus("saved");
    } catch (caught) {
      setError((caught as Error).message); setStatus("idle");
    }
  };
  if (status === "saved") {
    return (
      <div className="flex items-center gap-3 rounded-[1.5rem] bg-ok-soft p-5 text-sm ring-1 ring-ok/20">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ok text-white"><Check size={18} /></span>
        <p><TRich k={user ? "it.savedUser" : "it.saved"} nodes={{ link: <Link href="/my-trips" className="font-semibold underline">{t("nav.myTrips")}</Link> }} /></p>
        <button type="button" onClick={onClose} className="ml-auto text-xs font-semibold text-ink-soft hover:text-ink">{t("it.close")}</button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="rounded-[1.5rem] bg-white p-5 ring-1 ring-line md:p-6" noValidate>
      <h3 className="text-lg font-bold">{t("it.saveTitle")}</h3>
      <p className="mt-1 text-sm text-ink-soft">{t("it.save.x")}</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Field label={t("iq.name")} htmlFor={`${formId}-name`}><Input id={`${formId}-name`} autoComplete="name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
        <Field label={t("iq.email")} htmlFor={`${formId}-email`}><Input id={`${formId}-email`} type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        <Field label={t("it.country")} htmlFor={`${formId}-country`}><Input id={`${formId}-country`} autoComplete="country-name" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></Field>
      </div>
      {error && <Alert className="mt-4">{error}</Alert>}
      <div className="mt-4 flex gap-2">
        <Button type="submit" disabled={status === "saving"}>{status === "saving" ? <Spinner /> : <Save size={17} />} {t("it.saveTrip")}</Button>
        <Button type="button" variant="ghost" onClick={onClose}>{t("it.cancel")}</Button>
      </div>
    </form>
  );
}

