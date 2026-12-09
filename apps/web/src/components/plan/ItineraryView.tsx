"use client";

import { useState } from "react";
import { Car, Clock3, Download, Info, MapPin, Pencil, RotateCcw, Save, Send, Users } from "lucide-react";
import type { PlannerState } from "@/lib/planner";
import { enquiryPlanDetails, tripLength } from "@/lib/planner";
import { buildGeneratedPlan, orderedStops } from "@/lib/generatedItinerary";
import { downloadItineraryPdf } from "@/lib/itineraryPdf";
import { saveDraft, SAVED_DRAFT_EMAIL_KEY } from "@/lib/savedDraftsApi";
import { useAuth } from "@/context/AuthContext";
import { PACES, cityImage } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Alert, Badge, Spinner } from "@/components/ui/Feedback";
import { SafeImage } from "@/components/ui/SafeImage";
import { InquiryForm } from "@/components/site/InquiryForm";
import { cx } from "@/lib/cx";
import type { CityData, ItineraryDayPlan } from "@/types/travel";

export function ItineraryView({ state, days, cities, onEdit, onRestart, onSaved }: {
  state: PlannerState; days: ItineraryDayPlan[]; cities: CityData[];
  onEdit: (step: number) => void; onRestart: () => void; onSaved: (id: string) => void;
}) {
  const p = state.preferences;
  const stops = orderedStops(days).filter((stop, index) => index > 0 || stop.city !== "Colombo" || stop.stayNights > 0);
  const route = [...new Set(days.map((day) => day.city))];
  const pace = PACES.find((item) => item.id === p.pace)?.label ?? p.pace;
  const totalDrive = days.reduce((sum, day) => sum + (day.driveTimeHours ?? 0), 0);
  const [panel, setPanel] = useState<"none" | "save" | "send">(state.model === "A" ? "send" : "none");

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0">
        <p className="eyebrow">Your route</p>
        <h2 className="mt-2 text-3xl md:text-4xl">{tripLength(state)} days, {route.length} {route.length === 1 ? "place" : "places"}, at a {pace.toLowerCase()} pace</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="lagoon"><Users size={13} /> {p.adults} {p.adults === 1 ? "adult" : "adults"}{p.children ? `, ${p.children} ${p.children === 1 ? "child" : "children"}` : ""}</Badge>
          <Badge tone="palm"><Car size={13} /> About {Math.round(totalDrive)} h driving in total</Badge>
          <Badge>{p.startDate} → {state.departureDate}</Badge>
        </div>

        {/* Route strip */}
        <ol className="no-scrollbar mt-8 flex gap-3 overflow-x-auto pb-2">
          {route.map((city, index) => {
            const nights = days.filter((day) => day.city === city).length;
            return (
              <li key={city} className="flex shrink-0 items-center gap-3">
                <div className="flex items-center gap-3 rounded-2xl bg-shell py-2 pl-2 pr-4 ring-1 ring-line">
                  <SafeImage src={cityImage(city, cities.find((item) => item.name === city)?.imageUrl)} alt="" className="size-11 rounded-xl object-cover" />
                  <div><p className="font-semibold leading-tight">{city}</p><p className="text-xs text-ink-faint">{nights} {nights === 1 ? "day" : "days"}</p></div>
                </div>
                {index < route.length - 1 && <span className="h-px w-6 bg-line" aria-hidden />}
              </li>
            );
          })}
        </ol>

        {/* Day by day */}
        <ol className="relative mt-10 space-y-5 before:absolute before:bottom-4 before:left-[1.15rem] before:top-4 before:w-px before:bg-line md:before:left-[1.4rem]">
          {days.map((day) => (
            <li key={day.dayNumber} className="relative flex gap-4 md:gap-5">
              <span className={cx("relative z-10 grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold md:size-11",
                day.isTransferDay ? "bg-clay text-white" : "bg-lagoon text-white")}>{day.dayNumber}</span>
              <article className="card flex-1 overflow-hidden">
                <div className="flex flex-col sm:flex-row">
                  <SafeImage src={cityImage(day.city, day.imageUrl)} alt="" className="h-36 w-full object-cover sm:h-auto sm:w-40" />
                  <div className="flex-1 p-5">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">
                      <span>{formatDate(day.date)}</span>
                      <span className="flex items-center gap-1 text-lagoon"><MapPin size={13} /> {day.city}</span>
                      {day.isTransferDay && day.driveTimeHours ? <span className="flex items-center gap-1 text-clay"><Clock3 size={13} /> {day.driveTimeHours} h drive</span> : null}
                    </p>
                    <h3 className="mt-2 text-xl leading-snug">{day.title}</h3>
                    <p className="mt-2 text-sm text-ink-soft">{day.description}</p>
                    {day.suggestedActivities.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {day.suggestedActivities.map((name) => <Badge key={name} tone="palm">{name}</Badge>)}
                      </div>
                    )}
                    {day.transparencyReason && (
                      <p className="mt-3 flex gap-1.5 text-xs text-ink-faint"><Info size={13} className="mt-0.5 shrink-0" /> {day.transparencyReason}</p>
                    )}
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>

      {/* Actions */}
      <aside className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
        <div className="card p-5">
          <h3 className="text-xl">Happy with it?</h3>
          <p className="mt-1 text-sm text-ink-soft">Save it, download it, or send it to a local planner to finish the details.</p>
          <div className="mt-4 grid gap-2">
            <Button onClick={() => setPanel(panel === "send" ? "none" : "send")} className="w-full"><Send size={17} /> Send to a local planner</Button>
            <Button variant="secondary" onClick={() => setPanel(panel === "save" ? "none" : "save")} className="w-full"><Save size={17} /> {state.savedDraftId ? "Update saved trip" : "Save this trip"}</Button>
            <PdfButton state={state} days={days} />
          </div>
          <div className="mt-4 flex justify-between border-t border-line pt-4 text-sm">
            <button onClick={() => onEdit(1)} className="flex items-center gap-1.5 font-semibold text-ink-soft hover:text-lagoon"><Pencil size={15} /> Change answers</button>
            <button onClick={onRestart} className="flex items-center gap-1.5 font-semibold text-ink-soft hover:text-bad"><RotateCcw size={15} /> Start over</button>
          </div>
        </div>
        {panel === "save" && <SavePanel state={state} days={days} onSaved={onSaved} />}
        {panel === "send" && (
          <div className="card p-5">
            <h3 className="text-xl">Send to a local planner</h3>
            <p className="mt-1 text-sm text-ink-soft">A Sri Lankan travel expert will check hotels, prices and timing, then reply.</p>
            <div className="mt-4">
              <InquiryForm lockDates submitLabel="Send my route"
                defaults={{ arrivalDate: p.startDate, departureDate: state.departureDate, tier: p.tier }}
                extra={{ planDetails: enquiryPlanDetails(state, days), arrivalDayPreference: p.arrivalDayPreference,
                  arrivalColomboActivities: p.arrivalColomboActivities, departureDayPreference: p.departureDayPreference,
                  departureTime: p.departureTime || undefined, departureActivities: p.departureActivities, finalCity: days.at(-1)?.city }} />
            </div>
          </div>
        )}
        <p className="px-1 text-xs text-ink-faint">Routes use straight-line distances with a road factor. Drive times are estimates.</p>
        {stops.length === 0 && <Alert tone="warn">This route stays near Colombo.</Alert>}
      </aside>
    </div>
  );
}

function PdfButton({ state, days }: { state: PlannerState; days: ItineraryDayPlan[] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const download = async () => {
    setBusy(true); setError(null);
    try { await downloadItineraryPdf(buildGeneratedPlan(state.model, state.preferences, state.departureDate, days, [])); }
    catch (caught) { setError((caught as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <>
      <Button variant="ghost" onClick={download} disabled={busy} className="w-full">{busy ? <Spinner /> : <Download size={17} />} Download PDF</Button>
      {error && <Alert>{error}</Alert>}
    </>
  );
}

function SavePanel({ state, days, onSaved }: { state: PlannerState; days: ItineraryDayPlan[]; onSaved: (id: string) => void }) {
  const { user } = useAuth();
  const [form, setForm] = useState({ fullName: user?.fullName ?? "", email: user?.email ?? "", country: "" });
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.fullName.trim() || !form.country.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) {
      setError("Please enter your name, country and a valid email."); return;
    }
    setStatus("saving");
    try {
      const draft = await saveDraft({ fullName: form.fullName.trim(), email: form.email.trim(), country: form.country.trim(),
        model: "B", stage: "PLAN_FULL_TRIP",
        tripData: { preferences: state.preferences, departureDate: state.departureDate, dailyPlan: days, cartItems: [] } }, state.savedDraftId);
      try { localStorage.setItem(SAVED_DRAFT_EMAIL_KEY, form.email.trim()); } catch { /* ignore */ }
      onSaved(draft.id);
      setStatus("saved");
    } catch (caught) {
      setError((caught as Error).message); setStatus("idle");
    }
  };
  if (status === "saved") {
    return <Alert tone="ok" className="card">Saved. Open it any time from <a href="/my-trips" className="font-semibold underline">My trips</a> with {form.email}.</Alert>;
  }
  return (
    <form onSubmit={submit} className="card grid gap-4 p-5" noValidate>
      <h3 className="text-xl">Save this trip</h3>
      <Field label="Your name" htmlFor="sv-name"><Input id="sv-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
      <Field label="Email" htmlFor="sv-email"><Input id="sv-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
      <Field label="Country" htmlFor="sv-country"><Input id="sv-country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></Field>
      {error && <Alert>{error}</Alert>}
      <Button type="submit" disabled={status === "saving"}>{status === "saving" ? <Spinner /> : <Save size={17} />} Save trip</Button>
    </form>
  );
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
