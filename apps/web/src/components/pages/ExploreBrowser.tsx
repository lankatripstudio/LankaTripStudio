"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { PlaceCard } from "@/components/site/Cards";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { slugify } from "@/lib/site";
import { cx } from "@/lib/cx";
import type { BusinessListing } from "@/types/travel";

const GROUPS = [
  { id: "all", label: "All" },
  { id: "stays", label: "Stays" },
  { id: "experiences", label: "Experiences" },
  { id: "food", label: "Food & nights out" },
  { id: "transport", label: "Transport" },
  { id: "gems", label: "Gems & craft" },
] as const;
type Group = (typeof GROUPS)[number]["id"];

interface Item { listing: BusinessListing; kind: "listing" | "activity"; group: Group }

function groupOf(item: BusinessListing, kind: Item["kind"]): Group {
  if (item.category === "Gem and Jewelleries" || /gem|jewel/i.test(item.tags.join(" "))) return "gems";
  if (kind === "activity") return "experiences";
  if (item.category === "Hotel") return "stays";
  if (item.category === "Restaurant" || item.category === "Pub" || item.category === "NightClub") return "food";
  if (item.category === "Transport") return "transport";
  return "experiences";
}

const LABELS: Record<Group, string> = { all: "Place", stays: "Stay", experiences: "Experience", food: "Food", transport: "Transport", gems: "Gems" };

export function ExploreBrowser() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { cities, listings, activities, loading, error } = usePublicCatalog();
  const group = (GROUPS.find((item) => item.id === params.get("type"))?.id ?? "all") as Group;
  const city = params.get("city") ?? "";
  const query = params.get("q") ?? "";
  // Typing filters instantly on screen; the address bar is only updated after a short pause (no lag per key).
  const [typed, setTyped] = useState(query);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value); else next.delete(key);
    router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  const items = useMemo<Item[]>(() => [
    ...listings.map((listing) => ({ listing, kind: "listing" as const, group: groupOf(listing, "listing") })),
    ...activities.map((listing) => ({ listing, kind: "activity" as const, group: groupOf(listing, "activity") })),
  ], [listings, activities]);

  useEffect(() => {
    if (typed === query) return;
    const timer = window.setTimeout(() => setParam("q", typed), 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);

  const needle = typed.trim().toLowerCase();
  const shown = items.filter(({ listing, group: itemGroup }) => (group === "all" || itemGroup === group)
    && (!city || listing.city.toLowerCase() === city.toLowerCase())
    && (!needle || `${listing.name} ${listing.description}`.toLowerCase().includes(needle)));

  return (
    <div className="container-page py-10 md:py-14">
      <div className="card flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search</span>
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Search stays, tours, food…"
            className="w-full rounded-xl bg-mist py-3 pl-11 pr-4 text-[0.95rem] focus:outline-none focus:ring-4 focus:ring-lagoon-soft" />
        </label>
        <label className="relative md:w-60">
          <span className="sr-only">City</span>
          <SlidersHorizontal size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
          <select value={city} onChange={(event) => setParam("city", event.target.value)}
            className="w-full appearance-none rounded-xl bg-mist py-3 pl-11 pr-4 text-[0.95rem] font-semibold focus:outline-none focus:ring-4 focus:ring-lagoon-soft">
            <option value="">All cities</option>
            {cities.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
          </select>
        </label>
      </div>

      <div className="no-scrollbar -mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1">
        {GROUPS.map((item) => (
          <button key={item.id} onClick={() => setParam("type", item.id === "all" ? "" : item.id)}
            className={cx("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
              group === item.id ? "bg-lagoon text-white" : "bg-shell text-ink-soft ring-1 ring-line hover:text-lagoon")}>
            {item.label}
          </button>
        ))}
      </div>

      {error && <Alert className="mt-8">{error}</Alert>}
      {!loading && !error && (
        <p className="mt-6 text-sm text-ink-soft">{shown.length} {shown.length === 1 ? "result" : "results"}{city ? ` in ${city}` : ""}</p>
      )}

      <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading && [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-96" />)}
        {!loading && shown.map(({ listing, kind, group: itemGroup }) => (
          <PlaceCard key={`${kind}-${listing.id}`} title={listing.name} city={listing.city}
            category={kind === "activity" ? "Experience" : LABELS[itemGroup]} description={listing.description}
            image={listing.image} price={listing.basePrice} unit={kind === "activity" ? "person" : listing.pricingUnit}
            rating={listing.rating}
            href={kind === "listing" ? `/explore/${listing.id}` : `/destinations/${slugify(listing.city)}`}
            cta={kind === "activity" ? "See in destination" : "View details"} />
        ))}
      </div>

      {!loading && !error && shown.length === 0 && (
        <div className="mt-4">
          <EmptyState title="Nothing found yet" action={<button onClick={() => { setTyped(""); router.replace(pathname); }} className="font-semibold text-lagoon">Clear filters</button>}>
            {city ? `There is nothing in this category for ${city} yet.` : "Try another category or search word."}
          </EmptyState>
        </div>
      )}
    </div>
  );
}
