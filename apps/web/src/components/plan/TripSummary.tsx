"use client";

import type { ReactNode } from "react";
import { BedDouble, CalendarDays, Gauge, Heart, MapPinned, Pencil, PlaneLanding, Users } from "lucide-react";
import { tripLength, type PlannerState } from "@/lib/planner";
import { useT, interestLabel, paceLabel, dateLocale, type TKey } from "@/lib/i18n";
import type { CityData } from "@/types/travel";

/**
 * "Your trip so far": every answer in one place, each with a quick way back to change it.
 * A side card on computers; a single scrolling row of pills on phones.
 */
export function TripSummary({ state, onEdit }: { state: PlannerState; cities: CityData[]; onEdit: (step: number) => void }) {
  const { t, lang } = useT();
  const p = state.preferences;
  const days = tripLength(state);
  const tier = t(`tier.${p.tier}` as TKey) ?? p.tier;
  const pace = paceLabel(t, p.pace);
  const travellers = `${t(p.adults === 1 ? "it.adult" : "it.adults", { n: p.adults })}${p.children ? `, ${t(p.children === 1 ? "it.child" : "it.children", { n: p.children })}` : ""}`;
  const places = p.selectedDestinations.filter((name) => name !== "Colombo");
  const style = p.planningType === "destination"
    ? (places.length ? places.join(", ") : t("ts.chooseP"))
    : (p.interests.length ? p.interests.map((name) => interestLabel(t, name)).join(", ") : t("ts.chooseL"));
  const firstLast = [t(dayKey(p.arrivalDayPreference, "arrival")), t(dayKey(p.departureDayPreference, "departure"))].join(" · ");
  const dates = p.startDate && state.departureDate ? `${short(p.startDate, dateLocale(lang))} – ${short(state.departureDate, dateLocale(lang))}` : t("ts.addDates");

  const rows: { id: string; icon: ReactNode; title: string; value: string; step: number }[] = [
    { id: "dates", icon: <CalendarDays size={16} />, title: days ? t("it.days", { n: days }) : t("ts.dates"), value: dates, step: 0 },
    { id: "people", icon: <Users size={16} />, title: t("sd.trav"), value: travellers, step: 0 },
    { id: "stays", icon: <BedDouble size={16} />, title: t("dd.stays"), value: tier, step: 0 },
    { icon: p.planningType === "destination" ? <MapPinned size={16} /> : <Heart size={16} />, id: "style", title: p.planningType === "destination" ? t("ts.places") : t("ts.youLove"), value: style, step: 1 },
    { id: "pace", icon: <Gauge size={16} />, title: t("qp.pace"), value: pace, step: 1 },
    { id: "days", icon: <PlaneLanding size={16} />, title: t("ts.firstLast"), value: firstLast, step: 2 },
  ];

  return (
    <>
      {/* Phones and tablets */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden" aria-label={t("ts.soFarAria")}>
        {rows.slice(0, 5).map((row) => (
          <button key={row.id} type="button" onClick={() => row.step < state.step && onEdit(row.step)}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft ring-1 ring-line">
            <span className="text-lagoon">{row.icon}</span>
            <span className="max-w-[11rem] truncate">{row.id === "dates" && days ? `${row.title} · ${row.value}` : row.value}</span>
          </button>
        ))}
      </div>

      {/* Computers */}
      <aside className="hidden overflow-hidden rounded-[1.5rem] bg-lagoon-deep text-white shadow-[0_24px_60px_-36px_rgb(22_58_56/0.6)] lg:sticky lg:top-24 lg:block">
        <div className="relative px-5 pb-4 pt-5">
          <span aria-hidden className="absolute -right-10 -top-10 size-32 rounded-full bg-sun/90" />
          <p className="script relative text-xl text-sun">{t("ts.your")}</p>
          <p className="relative mt-0.5 text-lg font-bold">{t("ts.soFar")}</p>
        </div>
        <ul className="space-y-1 px-2.5 pb-3">
          {rows.map((row) => {
            const editable = row.step < state.step;
            return (
              <li key={row.id}>
                <button type="button" disabled={!editable} onClick={() => onEdit(row.step)}
                  className="group flex w-full items-start gap-3 rounded-xl px-2.5 py-2 text-left transition enabled:hover:bg-white/10">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 text-sun">{row.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-white/55">{row.title}</span>
                    <span className="line-clamp-2 block text-[0.86rem] font-medium leading-snug text-white">{row.value}</span>
                  </span>
                  {editable && <Pencil size={13} className="mt-1 shrink-0 text-white/40 group-hover:text-sun" />}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-white/10 px-5 py-3.5 text-[0.75rem] leading-relaxed text-white/60">
          {t("ts.device")}
        </p>
      </aside>
    </>
  );
}

function dayKey(value: string, day: "arrival" | "departure"): TKey {
  if (value === "rest") return "ts.rest";
  if (value === "airport_direct") return "sa.direct";
  if (value === "visit") return day === "arrival" ? "ts.seeColombo" : "ts.lastMorning";
  return day === "arrival" ? "ts.arrLater" : "ts.depLater";
}

function short(value: string, locale: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
}
