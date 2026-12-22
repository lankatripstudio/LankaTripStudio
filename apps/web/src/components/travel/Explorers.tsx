"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X, Map as MapIcon, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { cx } from "@/lib/cx";
import type { ActivityCard, DestinationCard, HotelCard, PlaceRef } from "@/lib/travel";
import { ActivityTile, DestinationTile, HotelTile } from "@/components/travel/Cards";
import { Reveal } from "@/components/site/Reveal";
import { IslandMap } from "@/components/site/IslandMap";
import { useT, interestLabel, tierLabel, type TKey } from "@/lib/i18n";
import { groupByDestination, type RouteLocation } from "@/lib/destinationOrder";

/* ---------------- shared bits ---------------- */

// Older/partial catalog records may have empty location entries. Never pass those to cards.
function usableReferences(value: PlaceRef[] | null | undefined): PlaceRef[] {
  return Array.isArray(value) ? value.filter((place) => place && typeof place.name === "string").map((place) => ({ ...place, slug: place.slug ?? "" })) : [];
}

function useQueryState() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) { if (value) next.set(key, value); else next.delete(key); }
    const query = next.toString();
    startTransition(() => router.replace(`${query ? `${pathname}?${query}` : pathname}${window.location.hash}`, { scroll: false }));
  };
  return { params, set };
}

const norm = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
const matches = (query: string, ...fields: (string | null | undefined)[]) => {
  const words = norm(query).split(/\s+/).filter(Boolean);
  const hay = norm(fields.filter(Boolean).join(" "));
  return words.every((word) => hay.includes(word));
};

function Chips({ label, options, value, onChange, all }: {
  label: string; options: { value: string; label: string; count?: number }[]; value: string; onChange: (value: string | null) => void; all?: string;
}) {
  const { t } = useT();
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-x-7 gap-y-3">
      {[{ value: "", label: all ?? t("common.all") }, ...options].map((option) => {
        const active = value === option.value;
        return (
          <button key={option.value || "all"} onClick={() => onChange(option.value || null)} aria-pressed={active}
            className={cx("group relative pb-2 text-[0.95rem] font-semibold transition", active ? "text-ink" : "text-ink-faint hover:text-ink")}>
            {option.label}
            {option.count != null && <sup className={cx("ml-1 text-[0.65rem] font-medium", active ? "text-sun-deep" : "text-ink-faint")}>{option.count}</sup>}
            <span aria-hidden className={cx("absolute inset-x-0 bottom-0 h-0.5 origin-left rounded-full bg-sun transition-transform duration-300", active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-50")} />
          </button>
        );
      })}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const { t } = useT();
  return (
    <label className="relative block">
      <span className="sr-only">{placeholder}</span>
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="h-12 w-full rounded-full border border-line bg-white pl-11 pr-10 text-[0.95rem] outline-none transition placeholder:text-ink-faint focus:border-lagoon focus:ring-4 focus:ring-lagoon/10" />
      {value && <button onClick={() => onChange("")} aria-label={t("ex.clear")} className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-faint hover:bg-mist hover:text-ink"><X size={15} /></button>}
    </label>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string | null) => void; options: { value: string; label: string }[] }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value || null)}
        className="h-12 w-full appearance-none rounded-full border border-line bg-white pl-4 pr-10 text-sm font-semibold text-ink outline-none focus:border-lagoon focus:ring-4 focus:ring-lagoon/10">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <SlidersHorizontal size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
    </label>
  );
}

function Empty({ children, onReset }: { children: ReactNode; onReset: () => void }) {
  const { t } = useT();
  return (
    <div className="rounded-[1.5rem] border border-dashed border-line bg-white px-6 py-16 text-center">
      <p className="text-lg font-semibold text-ink">{children}</p>
      <button onClick={onReset} className="mt-4 rounded-full bg-lagoon px-5 py-2.5 text-sm font-semibold text-white hover:bg-lagoon-deep">{t("ex.clearFilters")}</button>
    </div>
  );
}

function ShowMore({ shown, total, onMore }: { shown: number; total: number; onMore: () => void }) {
  const { t } = useT();
  if (shown >= total) return null;
  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <p className="text-sm text-ink-faint">{t("ex.showing", { shown, total })}</p>
      <div className="h-1 w-48 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-sun" style={{ width: `${(shown / total) * 100}%` }} /></div>
      <button onClick={onMore} className="mt-2 rounded-full border border-line bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:border-lagoon hover:text-lagoon">{t("ex.more")}</button>
    </div>
  );
}

/* ---------------- Destinations ---------------- */

export function DestinationsExplorer({ destinations }: { destinations: DestinationCard[] }) {
  const { t } = useT();
  const { params, set } = useQueryState();
  const region = params.get("region") ?? "";
  const view = params.get("view") === "map" ? "map" : "ranked";
  const regions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of destinations) counts.set(d.region, (counts.get(d.region) ?? 0) + 1);
    return [...counts].map(([value, count]) => ({ value, label: value, count }));
  }, [destinations]);
  const list = destinations.map((d, i) => ({ d, rank: i + 1 })).filter(({ d }) => !region || d.region === region);
  const [first, second, third, ...rest] = list;

  return (
    <>
      <div className="mb-12 flex flex-col gap-6 border-b border-line pb-6 lg:flex-row lg:items-end lg:justify-between">
        <Chips label={t("ex.region")} all={t("ex.allRegions")} options={regions} value={region} onChange={(v) => set({ region: v })} />
        <div role="group" aria-label={t("ex.view")} className="flex shrink-0 self-start rounded-full bg-white p-1 shadow-[var(--shadow-soft)] lg:self-auto">
          {([["ranked", t("ex.ranked"), LayoutGrid], ["map", t("ex.map"), MapIcon]] as const).map(([key, label, Icon]) => (
            <button key={key} onClick={() => set({ view: key === "map" ? "map" : null })} aria-pressed={view === key}
              className={cx("flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition", view === key ? "bg-lagoon text-white" : "text-ink-soft hover:text-lagoon")}>
              <Icon size={15} aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      {view === "map" ? (
        <div className="h-[70vh] overflow-hidden rounded-[1.5rem] border border-line">
          <IslandMap focus="island" className="size-full" points={list.map(({ d, rank }) => ({ id: d.slug, lat: d.latitude, lng: d.longitude,
            title: `${rank}. ${d.name}`, subtitle: d.tagline, href: `/destinations/${d.slug}`, kind: "city" as const }))} />
        </div>
      ) : !list.length ? <Empty onReset={() => set({ region: null })}>{t("ex.noDest")}</Empty> : (
        <>
          <div className="grid gap-5 lg:grid-cols-3 lg:grid-rows-2">
            {first && <Reveal className="lg:col-span-2 lg:row-span-2"><DestinationTile tall item={first.d} rank={first.rank} className="h-full" /></Reveal>}
            {second && <Reveal delay={120} from="right" className="lg:[&_a>div:first-child]:aspect-auto lg:[&_a>div:first-child]:h-[19rem]"><DestinationTile item={second.d} rank={second.rank} /></Reveal>}
            {third && <Reveal delay={220} from="right" className="lg:[&_a>div:first-child]:aspect-auto lg:[&_a>div:first-child]:h-[19rem]"><DestinationTile item={third.d} rank={third.rank} /></Reveal>}
          </div>
          {rest.length > 0 && (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {rest.map(({ d, rank }, i) => <Reveal key={d.slug} delay={(i % 4) * 80}><DestinationTile item={d} rank={rank} /></Reveal>)}
            </div>
          )}
        </>
      )}
    </>
  );
}

/* ---------------- Activities ---------------- */

const ACTIVITY_SORTS: { value: string; label: TKey }[] = [
  { value: "", label: "ex.recommended" }, { value: "rating", label: "ex.topRated" },
  { value: "price", label: "ex.priceLow" }, { value: "reviews", label: "ex.mostReviewed" },
];

export function ActivitiesExplorer({ activities: allActivities, destinations, destinationOrder }: { activities: ActivityCard[]; destinations: { slug: string; name: string }[]; destinationOrder?: RouteLocation[] }) {
  const { t } = useT();
  const { params, set } = useQueryState();
  const interest = params.get("interest") ?? "";
  const destination = params.get("destination") ?? "";
  const sort = params.get("sort") ?? "";
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [limit, setLimit] = useState(24);
  const activities = useMemo(() => {
    const available = allActivities.filter((item) => item?.slug && item.title).map((item) => ({ ...item, tags: item.tags ?? [], destinations: usableReferences(item.destinations) }));
    return destinationOrder ? groupByDestination(available, destinationOrder, (item) => item.destinations).filter((group) => !destination || group.location.slug === destination).flatMap((group) => group.items) : available;
  }, [allActivities, destinationOrder, destination]);

  const interests = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of activities) if (a.interest) counts.set(a.interest, (counts.get(a.interest) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, label: interestLabel(t, value), count }));
  }, [activities, t]);
  const usedPlaces = useMemo(() => destinationOrder ?? destinations.filter((d) => activities.some((a) => a.destinations.some((p) => p.slug === d.slug))), [activities, destinations, destinationOrder]);

  const list = useMemo(() => {
    const filtered = activities.filter((a) => (!interest || a.interest === interest || (a.tags ?? []).includes(interest))
      && (!destination || destinationOrder || a.destinations.some((d) => d.slug === destination))
      && (!query || matches(query, a.title, a.summary, a.interest, a.tags.join(" "), a.destinations.map((d) => d.name).join(" "))));
    const sorted = [...filtered];
    if (sort === "rating") sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    if (sort === "price") sorted.sort((a, b) => (a.priceFromUsd ?? Infinity) - (b.priceFromUsd ?? Infinity));
    if (sort === "reviews") sorted.sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    return sorted;
  }, [activities, interest, destination, destinationOrder, query, sort]);

  const reset = () => { setQuery(""); set({ interest: null, destination: null, sort: null, q: null }); };
  return (
    <>
      <div className="grid gap-3 md:grid-cols-[1fr_14rem_13rem]">
        <SearchBox value={query} onChange={(v) => { setQuery(v); setLimit(24); }} placeholder={t("ex.actSearch")} />
        <Select label={t("ex.dest")} value={destination} onChange={(v) => { set({ destination: v }); setLimit(24); }}
          options={[{ value: "", label: t("ex.allDest") }, ...usedPlaces.map((d) => ({ value: d.slug, label: d.name }))]} />
        <Select label={t("ex.sort")} value={sort} onChange={(v) => set({ sort: v })} options={ACTIVITY_SORTS.map((o) => ({ ...o, label: t(o.label) }))} />
      </div>
      <div className="mt-8 border-b border-line"><Chips label={t("ex.interest")} all={t("ex.allInterests")} options={interests} value={interest} onChange={(v) => { set({ interest: v }); setLimit(24); }} /></div>
      <p className="mb-6 mt-6 text-sm text-ink-faint" aria-live="polite">{t(list.length === 1 ? "dd.activity" : "dd.activities", { n: list.length })}</p>
      {destinationOrder ? <OrderedResults items={list} locations={destinationOrder} destination={destination} limit={limit} render={(item) => <ActivityTile item={item} />} /> : list.length ? (
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, limit).map((a, i) => <Reveal key={a.slug} delay={(i % 3) * 70}><ActivityTile item={a} /></Reveal>)}
        </div>
      ) : <Empty onReset={reset}>{t("ex.nothing")}</Empty>}
      <ShowMore shown={Math.min(limit, list.length)} total={list.length} onMore={() => setLimit((n) => n + 24)} />
    </>
  );
}

/* ---------------- Hotels ---------------- */

const HOTEL_SORTS: { value: string; label: TKey }[] = [
  { value: "", label: "ex.recommended" }, { value: "score", label: "ex.guestScore" }, { value: "reviews", label: "ex.mostReviewed" }, { value: "stars", label: "ex.stars" },
];
const TIERS = ["Luxury", "Boutique", "Mid-range", "Budget"];

export function HotelsExplorer({ hotels: allHotels, destinations, destinationOrder }: { hotels: HotelCard[]; destinations: { slug: string; name: string }[]; destinationOrder?: RouteLocation[] }) {
  const { t } = useT();
  const { params, set } = useQueryState();
  const tier = params.get("tier") ?? "";
  const destination = params.get("destination") ?? "";
  const sort = params.get("sort") ?? "";
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [limit, setLimit] = useState(24);
  const hotels = useMemo(() => {
    const available = allHotels.filter((item) => item?.slug && item.name).map((item) => ({ ...item, partners: item.partners ?? [], destinations: usableReferences(item.destinations) }));
    return destinationOrder ? groupByDestination(available, destinationOrder, (item) => item.destinations).filter((group) => !destination || group.location.slug === destination).flatMap((group) => group.items) : available;
  }, [allHotels, destinationOrder, destination]);

  const scope = useMemo(() => hotels.filter((h) => !destination || destinationOrder || h.destinations.some((d) => d.slug === destination)), [hotels, destination, destinationOrder]);
  const tiers = TIERS.map((value) => ({ value, label: tierLabel(t, value), count: scope.filter((h) => h.tier === value).length })).filter((x) => x.count > 0);
  const usedPlaces = useMemo(() => destinationOrder ?? destinations.filter((d) => hotels.some((h) => h.destinations.some((p) => p.slug === d.slug))), [hotels, destinations, destinationOrder]);
  const score = (h: HotelCard) => h.bookingScore ?? h.agodaScore ?? 0;

  const list = useMemo(() => {
    const filtered = scope.filter((h) => (!tier || h.tier === tier)
      && (!query || matches(query, h.name, h.area, h.tier, h.whySelected, h.destinations.map((d) => d.name).join(" "))));
    const sorted = [...filtered];
    if (sort === "score") sorted.sort((a, b) => score(b) - score(a));
    if (sort === "reviews") sorted.sort((a, b) => ((b.bookingReviews ?? 0) + (b.agodaReviews ?? 0)) - ((a.bookingReviews ?? 0) + (a.agodaReviews ?? 0)));
    if (sort === "stars") sorted.sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0) || score(b) - score(a));
    return sorted;
  }, [scope, tier, query, sort]);

  const place = destinations.find((d) => d.slug === destination);
  const reset = () => { setQuery(""); set({ tier: null, destination: null, sort: null, q: null }); };
  return (
    <>
      <div className="grid gap-3 md:grid-cols-[1fr_14rem_13rem]">
        <SearchBox value={query} onChange={(v) => { setQuery(v); setLimit(24); }} placeholder={t("ex.hotelSearch")} />
        <Select label={t("ex.dest")} value={destination} onChange={(v) => { set({ destination: v, tier: null }); setLimit(24); }}
          options={[{ value: "", label: t("ex.allDest") }, ...usedPlaces.map((d) => ({ value: d.slug, label: d.name }))]} />
        <Select label={t("ex.sort")} value={sort} onChange={(v) => set({ sort: v })} options={HOTEL_SORTS.map((o) => ({ ...o, label: t(o.label) }))} />
      </div>
      <div className="mt-8 border-b border-line"><Chips label={t("ex.style")} all={t("ex.allStyles")} options={tiers} value={tier} onChange={(v) => { set({ tier: v }); setLimit(24); }} /></div>
      <p className="mb-6 mt-6 text-sm text-ink-faint" aria-live="polite">{t(list.length === 1 ? "dd.stay" : "dd.staysN", { n: list.length })}{place ? ` · ${place.name}` : ""}</p>
      {destinationOrder ? <OrderedResults items={list} locations={destinationOrder} destination={destination} limit={limit} render={(item) => <HotelTile item={item} />} /> : list.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, limit).map((h, i) => <Reveal key={h.slug} delay={(i % 3) * 70}><HotelTile item={h} /></Reveal>)}
        </div>
      ) : <Empty onReset={reset}>{t("ex.nothing")}</Empty>}
      <ShowMore shown={Math.min(limit, list.length)} total={list.length} onMore={() => setLimit((n) => n + 24)} />
    </>
  );
}

function OrderedResults<T extends { slug: string; destinations: RouteLocation[] }>({ items, locations, destination, limit, render }: {
  items: T[]; locations: RouteLocation[]; destination: string; limit: number; render: (item: T) => ReactNode;
}) {
  const groups = groupByDestination(items, locations, (item) => item.destinations).filter((group) => !destination || group.location.slug === destination);
  return <div className="space-y-10">
    {groups.map(({ location, items: entries }, index) => {
      const offset = groups.slice(0, index).reduce((total, group) => total + group.items.length, 0);
      const shown = entries.slice(0, Math.max(0, limit - offset));
      return <section key={location.slug} aria-label={location.name} data-result-destination={location.slug}>
        <h3 className="mb-4 text-2xl">{location.name}</h3>
        {shown.length ? <div className="grid min-w-0 gap-6 sm:grid-cols-2 lg:grid-cols-3">{shown.map((item) => <div key={item.slug} className="min-w-0">{render(item)}</div>)}</div>
          : <p className="rounded-2xl bg-white p-5 text-sm text-ink-soft">{entries.length ? "Show more to see these results." : `No matching results in ${location.name}.`}</p>}
      </section>;
    })}
  </div>;
}
