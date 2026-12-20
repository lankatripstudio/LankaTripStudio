"use client";

import { useState } from "react";
import { ArrowLeftRight, ArrowRight, Search } from "lucide-react";
import { checkSearch, flightHref, type FlightRoute } from "@/lib/flightsShared";
import { Continue, DateField } from "@/components/flights/FlightSearch";
import { useT, type TKey } from "@/lib/i18n";

/** Date picker for one popular route. The link is made from the date the visitor picks, never a fixed date. */
export function RouteSearch({ route, maxDaysAhead }: { route: FlightRoute; maxDaysAhead: number }) {
  const { t } = useT();
  const [reverse, setReverse] = useState(false);
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState<string | null>(null);
  const from = reverse ? route.destination : route.origin;
  const to = reverse ? route.origin : route.destination;

  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const problem = checkSearch(from.code, to.code, date, maxDaysAhead);
    if (problem) { setError(t(problem.key as TKey, problem.vars)); setReady(null); return; }
    setError(null);
    setReady(flightHref(from.code, to.code, date, { route: reverse ? undefined : route.slug, fromPage: `/flights/${route.slug}` }));
  };

  return (
    <div className="rounded-[1.75rem] bg-white p-5 shadow-[var(--shadow-lift)] ring-1 ring-line sm:p-6">
      <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-ink-faint">{t("fs.searchRoute")}</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="min-w-0 flex-1 rounded-2xl bg-mist px-4 py-3">
          <p className="font-mono text-2xl font-extrabold tracking-wide text-ink">{from.code}</p>
          <p className="truncate text-xs text-ink-soft">{from.city}</p>
        </div>
        <button type="button" onClick={() => { setReverse((v) => !v); setReady(null); }} aria-label={t("fs.swapDir")}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-white text-lagoon transition hover:border-lagoon hover:bg-lagoon-soft">
          <ArrowLeftRight size={17} />
        </button>
        <div className="min-w-0 flex-1 rounded-2xl bg-mist px-4 py-3 text-right">
          <p className="font-mono text-2xl font-extrabold tracking-wide text-ink">{to.code}</p>
          <p className="truncate text-xs text-ink-soft">{to.city}</p>
        </div>
      </div>
      <form onSubmit={search} noValidate className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3">
        <DateField value={date} onChange={(v) => { setDate(v); setReady(null); setError(null); }} error={error} maxDaysAhead={maxDaysAhead} />
        <button type="submit" className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-sun px-6 text-base font-bold text-ink transition hover:bg-sun-deep focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun/40">
          <Search size={18} /> {t("fs.searchFlights")}
        </button>
      </form>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-faint"><ArrowRight size={13} /> {t("fl.r.oneway")} · {t("fl.r.pax")}</p>
      {ready && <Continue href={ready} from={from} to={to} date={date} stacked />}
    </div>
  );
}
