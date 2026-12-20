"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Building2, Loader2, MapPin, Plane, X } from "lucide-react";
import { cx } from "@/lib/cx";
import { API_PUBLIC, airportLabel, placeLine, type AirportOption } from "@/lib/flightsShared";
import { useT } from "@/lib/i18n";

/** Shown before the visitor types (all from the airport list). */
export const POPULAR_AIRPORTS: AirportOption[] = [
  { code: "CMB", name: "Bandaranaike International Colombo Airport", city: "Colombo", country: "Sri Lanka", countryCode: "LK", kind: "large" },
  { code: "DXB", name: "Dubai International Airport", city: "Dubai", country: "United Arab Emirates", countryCode: "AE", kind: "large" },
  { code: "LON", name: "London (all airports)", city: "London", country: "United Kingdom", countryCode: "GB", kind: "city" },
  { code: "BOM", name: "Chhatrapati Shivaji Maharaj International Airport", city: "Mumbai", country: "India", countryCode: "IN", kind: "large" },
  { code: "MAA", name: "Chennai International Airport", city: "Chennai", country: "India", countryCode: "IN", kind: "large" },
  { code: "DEL", name: "Indira Gandhi International Airport", city: "Delhi", country: "India", countryCode: "IN", kind: "large" },
  { code: "SIN", name: "Singapore Changi Airport", city: "Singapore", country: "Singapore", countryCode: "SG", kind: "large" },
  { code: "KUL", name: "Kuala Lumpur International Airport", city: "Kuala Lumpur", country: "Malaysia", countryCode: "MY", kind: "large" },
  { code: "DOH", name: "Hamad International Airport", city: "Doha", country: "Qatar", countryCode: "QA", kind: "large" },
  { code: "MLE", name: "Velana International Airport", city: "Malé", country: "Maldives", countryCode: "MV", kind: "large" },
  { code: "MEL", name: "Melbourne Airport", city: "Melbourne", country: "Australia", countryCode: "AU", kind: "large" },
  { code: "SVO", name: "Sheremetyevo International Airport", city: "Moscow", country: "Russia", countryCode: "RU", kind: "large" },
];

const cache = new Map<string, AirportOption[]>();

/**
 * Airport search box: type a city, an airport, a country or a 3-letter code.
 * Results come from our airport list (OurAirports), grouped as City, Country — Airport (CODE).
 */
export function AirportField({ label, icon, value, onChange, error, placeholder, autoFocus }: {
  label: string; icon: ReactNode; value: AirportOption | null; onChange: (airport: AirportOption | null) => void;
  error?: string | null; placeholder: string; autoFocus?: boolean;
}) {
  const { t } = useT();
  const id = useId();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<AirportOption[]>(POPULAR_AIRPORTS);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const query = text.trim();

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the list when the search is cleared
    if (query.length < 2) { setResults(POPULAR_AIRPORTS); setActive(0); setLoading(false); return; }
    const key = query.toLowerCase();
    if (cache.has(key)) { setResults(cache.get(key)!); setActive(0); return; }
    const controller = new AbortController();
    setLoading(true); setFailed(false);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`${API_PUBLIC}/api/travel/airports?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (!response.ok) throw new Error(String(response.status));
        const { airports } = await response.json() as { airports: AirportOption[] };
        cache.set(key, airports);
        setResults(airports); setActive(0);
      } catch (caught) {
        if ((caught as Error).name !== "AbortError") { setFailed(true); setResults([]); }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 160);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const choose = (airport: AirportOption) => { onChange(airport); setText(""); setOpen(false); };
  const onKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setActive((n) => Math.min(n + 1, results.length - 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((n) => Math.max(n - 1, 0)); }
    else if (event.key === "Enter" && open && results[active]) { event.preventDefault(); choose(results[active]); }
    else if (event.key === "Escape") { setOpen(false); }
    else if (event.key === "Backspace" && !text && value) { onChange(null); }
  };

  const listId = `${id}-list`;
  const showing = open ? text : value ? `${value.city} (${value.code})` : "";

  return (
    <div ref={box} className="relative">
      <label htmlFor={id} className={cx("group flex min-h-[5rem] cursor-text items-center gap-3 rounded-2xl border bg-white px-4 py-2.5 transition focus-within:border-lagoon focus-within:ring-4 focus-within:ring-lagoon/12",
        error ? "border-bad ring-4 ring-bad/10" : "border-line hover:border-lagoon/50")}>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lagoon-soft text-lagoon">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.7rem] font-bold uppercase tracking-[0.12em] text-ink-faint">{label}</span>
          <input ref={input} id={id} value={showing} autoFocus={autoFocus} autoComplete="off" spellCheck={false} placeholder={placeholder}
            role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-invalid={Boolean(error) || undefined}
            aria-activedescendant={open && results[active] ? `${id}-opt-${active}` : undefined}
            onFocus={() => { setOpen(true); setText(""); }} onChange={(e) => { setText(e.target.value.slice(0, 60)); setOpen(true); }} onKeyDown={onKey}
            className="block w-full truncate bg-transparent text-[1.02rem] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-ink-faint" />
          {value && !open && <span className="block truncate text-xs text-ink-faint">{value.kind === "city" ? `${t("af.all")} · ${value.country}` : `${value.name} · ${value.country}`}</span>}
        </span>
        {value && !open && (
          <button type="button" onClick={(e) => { e.preventDefault(); onChange(null); input.current?.focus(); }} aria-label={t("af.clear", { what: label })}
            className="grid size-8 shrink-0 place-items-center rounded-full text-ink-faint transition hover:bg-mist hover:text-ink"><X size={16} /></button>
        )}
      </label>
      {error && <p className="mt-1.5 px-1 text-xs font-semibold text-bad" role="alert">{error}</p>}

      {open && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_48px_-20px_rgb(22_58_56/0.45)]">
          <p className="flex items-center justify-between border-b border-line px-4 py-2 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-ink-faint">
            {query.length < 2 ? t("af.popular") : t("af.airports")}{loading && <Loader2 size={14} className="animate-spin" />}
          </p>
          <ul id={listId} role="listbox" aria-label={label} className="max-h-[19rem] overflow-y-auto py-1 admin-scroll">
            {results.map((airport, index) => (
              <li key={airport.code} id={`${id}-opt-${index}`} role="option" aria-selected={index === active}>
                <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => choose(airport)} onMouseEnter={() => setActive(index)}
                  className={cx("flex w-full items-center gap-3 px-4 py-2.5 text-left transition", index === active ? "bg-lagoon-soft" : "hover:bg-mist")}>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mist text-ink-soft">
                    {airport.kind === "city" ? <Building2 size={15} /> : <Plane size={15} className="-rotate-45" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{placeLine(airport)}</span>
                    <span className="block truncate text-xs text-ink-faint">{airportLabel(airport)}</span>
                  </span>
                  <span className="shrink-0 rounded-lg bg-ink px-2 py-1 font-mono text-xs font-bold tracking-wider text-white">{airport.code}</span>
                </button>
              </li>
            ))}
            {!loading && results.length === 0 && (
              <li className="flex items-start gap-3 px-4 py-4 text-sm text-ink-soft">
                <MapPin size={16} className="mt-0.5 shrink-0 text-ink-faint" />
                {failed ? t("af.failed") : t("af.none", { q: query })}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
