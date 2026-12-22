"use client";

import { useState } from "react";
import { ArrowRight, BedDouble, CalendarDays, Car, Clock3, Download, Info, MapPin, Pencil, RotateCcw, Save, Users } from "lucide-react";
import type { PlannerState } from "@/lib/planner";
import { tripLength } from "@/lib/planner";
import { buildGeneratedPlan } from "@/lib/generatedItinerary";
import { downloadItineraryPdf } from "@/lib/itineraryPdf";
import { cityImage, slugify } from "@/lib/site";
import { useT, dateLocale, paceLabel } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Feedback";
import { SafeImage } from "@/components/ui/SafeImage";
import { SavePanel } from "@/components/plan/SavePanel";
import { TripSectionLink } from "@/components/plan/TripSectionLink";
import { cx } from "@/lib/cx";
import type { CityData, ItineraryDayPlan } from "@/types/travel";

/** The finished route: a summary card, the stops in order, the day-by-day plan and what to do next. */
export function ItineraryView({ state, days, cities, onEdit, onRestart, onSaved }: {
  state: PlannerState; days: ItineraryDayPlan[]; cities: CityData[];
  onEdit: (step: number) => void; onRestart: () => void; onSaved: (id: string) => void;
}) {
  const p = state.preferences;
  const route = [...new Set(days.map((day) => day.city))];
  const { t, lang } = useT();
  const locale = dateLocale(lang);
  const pace = paceLabel(t, p.pace);
  const totalDrive = Math.round(days.reduce((sum, day) => sum + (day.driveTimeHours ?? 0), 0));
  const [saving, setSaving] = useState(false);
  const imageFor = (city: string, fallback?: string) => cityImage(city, cities.find((item) => item.name === city)?.imageUrl ?? fallback);
  const segments = days.reduce<{ city: string; days: ItineraryDayPlan[] }[]>((list, day) => {
    const last = list.at(-1);
    if (last && last.city === day.city) last.days.push(day); else list.push({ city: day.city, days: [day] });
    return list;
  }, []);

  return (
    <div className="space-y-6">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-[1.75rem] bg-lagoon-deep px-5 py-7 text-white shadow-[0_30px_60px_-36px_rgb(22_58_56/0.7)] md:px-9 md:py-9">
        <span aria-hidden className="absolute -right-16 -top-16 size-52 rounded-full bg-sun/90 md:size-64" />
        <div className="relative">
          <p className="script text-2xl text-sun">{t("it.ready")}</p>
          <h2 className="mt-1 max-w-2xl text-[1.7rem] font-extrabold leading-tight text-white md:text-[2.3rem]">
            {t("it.headline", { days: tripLength(state), places: t(route.length === 1 ? "it.place" : "it.places", { n: route.length }), pace: pace.toLowerCase() })}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2 text-[0.8rem] font-semibold">
            <Pill icon={<CalendarDays size={14} />}>{formatDate(p.startDate, locale)} – {formatDate(state.departureDate, locale)}</Pill>
            <Pill icon={<Users size={14} />}>{t(p.adults === 1 ? "it.adult" : "it.adults", { n: p.adults })}{p.children ? `, ${t(p.children === 1 ? "it.child" : "it.children", { n: p.children })}` : ""}</Pill>
            <Pill icon={<Car size={14} />}>{t("it.driving", { n: totalDrive })}</Pill>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Button variant="sun" onClick={() => setSaving((value) => !value)}><Save size={17} /> {state.savedDraftId ? t("it.update") : t("it.saveTitle")}</Button>
            <PdfButton state={state} days={days} />
            <span className="mx-1 hidden h-6 w-px bg-white/20 sm:block" aria-hidden />
            <button type="button" onClick={() => onEdit(1)} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white"><Pencil size={15} /> {t("it.change")}</button>
            <button type="button" onClick={onRestart} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white"><RotateCcw size={15} /> {t("it.over")}</button>
          </div>
        </div>
      </section>

      {saving && <SavePanel state={state} days={days} onSaved={onSaved} onClose={() => setSaving(false)} />}

      {/* Stops in order */}
      <ol className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {route.map((city, index) => {
          const count = days.filter((day) => day.city === city).length;
          return (
            <li key={city} className="flex shrink-0 snap-start items-center gap-3">
              <a href={`#stop-${slugify(city)}`} className="flex items-center gap-3 rounded-2xl bg-white py-2 pl-2 pr-4 ring-1 ring-line transition hover:ring-lagoon/40">
                <SafeImage src={imageFor(city)} alt="" className="size-11 rounded-xl object-cover" />
                <span><span className="block text-[0.7rem] font-bold uppercase tracking-[0.12em] text-sun-deep">{t("it.stop", { n: index + 1 })}</span>
                  <span className="block font-semibold leading-tight">{city}</span>
                  <span className="block text-xs text-ink-faint">{t(count === 1 ? "it.day" : "it.days", { n: count })}</span></span>
              </a>
              {index < route.length - 1 && <ArrowRight size={16} className="shrink-0 text-ink-faint" aria-hidden />}
            </li>
          );
        })}
      </ol>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Day by day, grouped by where you sleep */}
        <div className="space-y-5">
          {segments.map((segment, index) => (
            <section key={`${segment.city}-${index}`} id={index === segments.findIndex((s) => s.city === segment.city) ? `stop-${slugify(segment.city)}` : undefined}
              className="scroll-mt-28 overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-line">
              <header className="flex items-center gap-3 border-b border-line p-3 pr-4">
                <SafeImage src={imageFor(segment.city, segment.days[0].imageUrl)} alt="" className="size-14 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <h3 className="flex items-center gap-1.5 text-lg font-bold"><MapPin size={16} className="text-lagoon" /> {segment.city}</h3>
                  <p className="text-xs text-ink-faint">{t("it.dayN", { n: `${segment.days[0].dayNumber}${segment.days.length > 1 ? `–${segment.days.at(-1)!.dayNumber}` : ""}` })} · {t(segment.days.length === 1 ? "it.day" : "it.days", { n: segment.days.length })}</p>
                </div>
                <TripSectionLink section="stays" city={segment.city} state={state} onSaved={onSaved} className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-mist px-3 py-2 text-xs font-semibold text-lagoon-deep hover:bg-lagoon-soft sm:min-h-7 sm:py-1.5">
                  <BedDouble size={14} /> {t("it.staysHere")}
                </TripSectionLink>
              </header>
              <ol className="divide-y divide-line">
                {segment.days.map((day) => (
                  <li key={day.dayNumber} className="flex gap-3.5 p-4 md:gap-4 md:p-5">
                    <span className={cx("grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold text-white", day.isTransferDay ? "bg-sun-deep" : "bg-lagoon")}>{day.dayNumber}</span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                        <span>{formatDate(day.date, locale, true)}</span>
                        {day.isTransferDay && day.driveTimeHours ? <span className="flex items-center gap-1 text-sun-deep"><Clock3 size={12} /> {t("it.hDrive", { n: day.driveTimeHours })}</span> : null}
                      </p>
                      <h4 className="mt-1 text-[1.02rem] font-bold leading-snug">{day.title}</h4>
                      <p className="mt-1 text-sm leading-relaxed text-ink-soft">{day.description}</p>
                      {day.suggestedActivities.length > 0 && (
                        <ul className="mt-2.5 flex flex-wrap gap-1.5">
                          {day.suggestedActivities.map((name) => <li key={name} className="rounded-full bg-lagoon-soft/60 px-2.5 py-1 text-xs font-semibold text-lagoon-deep">{name}</li>)}
                        </ul>
                      )}
                      {day.transparencyReason && <p className="mt-2.5 flex gap-1.5 text-xs text-ink-faint"><Info size={13} className="mt-0.5 shrink-0" /> {day.transparencyReason}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
          <p className="px-1 text-xs text-ink-faint">{t("it.driveNote")}</p>
        </div>

        {/* Next steps */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24">
          <section className="rounded-[1.5rem] bg-white p-5 ring-1 ring-line">
            <h3 className="text-lg font-bold">{t("it.book")}</h3>
            <p className="mt-1 text-sm text-ink-soft">{t("it.book.x")}</p>
            <ul className="mt-3 space-y-1">
              {route.map((city) => (
                <li key={city}>
                  <TripSectionLink section="stays" city={city} state={state} onSaved={onSaved} className="flex min-w-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-mist">
                    <span className="flex min-w-0 items-center gap-2"><BedDouble size={16} className="shrink-0 text-lagoon" /> <span className="truncate">{city}</span></span>
                    <ArrowRight size={15} className="shrink-0 text-ink-faint" />
                  </TripSectionLink>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-[1.5rem] bg-sand-soft p-5 ring-1 ring-sun/30">
            <h3 className="text-lg font-bold">{t("nav.things")}</h3>
            <p className="mt-1 text-sm text-ink-soft">{t("it.things.x")}</p>
            <TripSectionLink section="things-to-do" state={state} onSaved={onSaved} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline">{t("it.browse")} <ArrowRight size={15} /></TripSectionLink>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Pill({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-white ring-1 ring-white/15"><span className="text-sun">{icon}</span>{children}</span>;
}

function PdfButton({ state, days }: { state: PlannerState; days: ItineraryDayPlan[] }) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const download = async () => {
    setBusy(true); setError(null);
    try { await downloadItineraryPdf(buildGeneratedPlan("B", state.preferences, state.departureDate, days, [])); }
    catch (caught) { setError((caught as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <>
      <Button variant="outlineLight" onClick={download} disabled={busy}>{busy ? <Spinner /> : <Download size={17} />} {t("it.pdf")}</Button>
      {error && <p className="w-full text-sm text-sun">{error}</p>}
    </>
  );
}


function formatDate(value: string, locale: string, withDay = false) {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? value
    : date.toLocaleDateString(locale, { ...(withDay ? { weekday: "short" } : {}), day: "numeric", month: "short", timeZone: "UTC" });
}
