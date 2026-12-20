"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeftRight, ArrowRight, ArrowUpRight, CalendarDays, Info, PlaneLanding, PlaneTakeoff, Search } from "lucide-react";
import { cx } from "@/lib/cx";
import { checkSearch, flightHref, localDay, niceDate, type AirportOption } from "@/lib/flightsShared";
import { AirportField, POPULAR_AIRPORTS } from "@/components/flights/AirportField";
import { useT, dateLocale, type TKey } from "@/lib/i18n";

const COLOMBO = POPULAR_AIRPORTS[0];
type Errors = Partial<Record<"from" | "to" | "date", string>>;

/**
 * The flight search: one-way, 1 adult, Economy (the only format tested with Booking.com so far).
 * Checks the search here first, then shows a clear "Continue to Booking.com" button that opens our
 * /go/flight address in a new tab — the server checks it again and adds the tracking.
 */
export function FlightSearch({ maxDaysAhead, fromPage = "/flights" }: { maxDaysAhead: number; fromPage?: string }) {
  const { t } = useT();
  const [from, setFrom] = useState<AirportOption | null>(null);
  const [to, setTo] = useState<AirportOption | null>(COLOMBO);
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [ready, setReady] = useState<string | null>(null);

  const changed = () => { setReady(null); setErrors({}); };
  const swap = () => { setFrom(to); setTo(from); changed(); };
  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const problem = checkSearch(from?.code ?? "", to?.code ?? "", date, maxDaysAhead);
    if (problem) { setErrors({ [problem.field]: t(problem.key as TKey, problem.vars) }); setReady(null); return; }
    setErrors({});
    setReady(flightHref(from!.code, to!.code, date, { fromPage }));
  };

  return (
    <div className="rounded-[1.75rem] bg-white p-4 shadow-[var(--shadow-lift)] ring-1 ring-line sm:p-6">
      <TripType />
      <form onSubmit={search} noValidate className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_minmax(0,0.8fr)_auto] lg:items-start">
        <AirportField label={t("fl.r.from")} icon={<PlaneTakeoff size={17} />} value={from} onChange={(a) => { setFrom(a); changed(); }} error={errors.from} placeholder={t("fs.ph")} />
        <div className="relative z-10 -my-5 flex justify-end pr-5 lg:my-0 lg:block lg:pr-0 lg:pt-4">
          <button type="button" onClick={swap} aria-label={t("fs.swap")}
            className="grid size-10 place-items-center rounded-full border border-line bg-white text-lagoon shadow-sm transition hover:border-lagoon hover:bg-lagoon-soft">
            <ArrowLeftRight size={17} className="rotate-90 lg:rotate-0" />
          </button>
        </div>
        <AirportField label={t("fl.r.to")} icon={<PlaneLanding size={17} />} value={to} onChange={(a) => { setTo(a); changed(); }} error={errors.to} placeholder={t("fs.ph")} />
        <DateField value={date} onChange={(v) => { setDate(v); changed(); }} error={errors.date} maxDaysAhead={maxDaysAhead} />
        <button type="submit" className="flex min-h-[5rem] items-center justify-center gap-2 rounded-2xl bg-sun px-7 text-base font-bold text-ink shadow-[0_10px_24px_-12px_rgb(217_139_6/0.9)] transition hover:bg-sun-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun/40">
          <Search size={19} /> {t("fs.search")}
        </button>
      </form>
      <p className="mt-3 flex items-start gap-2 px-1 text-xs text-ink-faint"><Info size={14} className="mt-px shrink-0" /> {t("fs.note")}</p>
      {ready && from && to && <Continue href={ready} from={from} to={to} date={date} />}
    </div>
  );
}

function TripType() {
  const { t } = useT();
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={t("fs.tripType")}>
      <span role="radio" aria-checked="true" className="inline-flex items-center gap-1.5 rounded-full bg-lagoon px-4 py-2 text-sm font-semibold text-white"><ArrowRight size={15} /> {t("fl.r.oneway")}</span>
      <span role="radio" aria-checked="false" aria-disabled="true" title={t("fs.soonT")}
        className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-dashed border-line px-4 py-2 text-sm font-semibold text-ink-faint">
        <ArrowLeftRight size={15} /> {t("fs.return")} <span className="rounded-full bg-mist px-2 py-0.5 text-[0.65rem] uppercase tracking-wider">{t("fs.soon")}</span>
      </span>
    </div>
  );
}

export function DateField({ value, onChange, error, maxDaysAhead, label }: {
  value: string; onChange: (value: string) => void; error?: string | null; maxDaysAhead: number; label?: string;
}) {
  const { t } = useT();
  return (
    <div>
      <label className={cx("flex min-h-[5rem] cursor-pointer items-center gap-3 rounded-2xl border bg-white px-4 py-2.5 transition focus-within:border-lagoon focus-within:ring-4 focus-within:ring-lagoon/12",
        error ? "border-bad ring-4 ring-bad/10" : "border-line hover:border-lagoon/50")}>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lagoon-soft text-lagoon"><CalendarDays size={17} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.7rem] font-bold uppercase tracking-[0.12em] text-ink-faint">{label ?? t("fs.departure")}</span>
          <input type="date" value={value} min={localDay(0)} max={localDay(maxDaysAhead - 2)} required aria-invalid={Boolean(error) || undefined}
            onChange={(e) => onChange(e.target.value)}
            className="block w-full bg-transparent text-[1.02rem] font-semibold text-ink outline-none [color-scheme:light]" />
        </span>
      </label>
      {error && <p className="mt-1.5 px-1 text-xs font-semibold text-bad" role="alert">{error}</p>}
    </div>
  );
}

/** The confirmed search and the one button that leaves our site. */
export function Continue({ href, from, to, date, note, stacked }: { href: string; from: AirportOption; to: AirportOption; date: string; note?: ReactNode; stacked?: boolean }) {
  const { t, lang } = useT();
  return (
    <div className={cx("doc-rise mt-5 flex flex-col gap-4 rounded-2xl bg-lagoon-deep p-4 text-white sm:p-5", !stacked && "sm:flex-row sm:items-center")} aria-live="polite">
      <div className="min-w-0 flex-1">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-white/60">{t("fs.your")}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-lg font-bold">
          <span>{from.city} <span className="font-mono text-sun">{from.code}</span></span>
          <ArrowRight size={17} className="text-white/60" />
          <span>{to.city} <span className="font-mono text-sun">{to.code}</span></span>
        </p>
        <p className="mt-0.5 text-sm text-white/75">{niceDate(date, dateLocale(lang))} · {t("fl.r.oneway")} · {t("fl.r.pax")}</p>
      </div>
      <a href={href} target="_blank" rel="sponsored nofollow noopener"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-sun px-6 font-bold text-ink transition hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun/40">
        {t("fs.continue")} <ArrowUpRight size={18} />
      </a>
      {note && <p className="text-xs text-white/60 sm:hidden">{note}</p>}
    </div>
  );
}
