"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, Map as MapIcon, Search } from "lucide-react";
import { interestNames, usePublicCatalog } from "@/lib/usePublicCatalog";
import { interestLabel, useT } from "@/lib/i18n";
import { ActivityCard, mapsLink } from "@/components/site/ActivityCard";
import { IslandMap } from "@/components/site/IslandMap";
import { ButtonLink } from "@/components/ui/Button";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { cx } from "@/lib/cx";

const PAGE = 24;

/** Every activity in the catalog, filterable by interest, destination and text. */
export function ThingsToDo() {
  const catalog = usePublicCatalog();
  const { cities, loading, error } = catalog;
  const { t } = useT();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const interest = params.get("interest") ?? "All";
  const city = params.get("city") ?? "All";
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "map">("grid");
  const [limit, setLimit] = useState(PAGE);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value === "All") next.delete(key); else next.set(key, value);
    setLimit(PAGE);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const interests = interestNames(catalog);
  const all = cities.flatMap((item) => item.places.map((place) => ({ place, city: item.name })));
  const shown = all.filter(({ place, city: name }) => (interest === "All" || place.category === interest) && (city === "All" || name === city)
    && `${place.name} ${place.description} ${name} ${(place.tags ?? []).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));
  const mapped = shown.filter(({ place }) => place.lat != null && place.lng != null);

  return (
    <div className="container-page pb-16">
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {["All", ...interests].map((item) => (
          <button key={item} onClick={() => setParam("interest", item)} aria-pressed={interest === item}
            className={cx("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
              interest === item ? "bg-lagoon text-white" : "bg-shell text-ink-soft ring-1 ring-line hover:text-lagoon")}>
            {item === "All" ? "All interests" : interestLabel(t, item)}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <label className="relative sm:w-72">
            <span className="sr-only">Search things to do</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE); }} placeholder="Search, e.g. waterfall"
              className="w-full rounded-full border border-line bg-shell py-2.5 pl-11 pr-4 text-sm focus:border-lagoon focus:outline-none focus:ring-4 focus:ring-lagoon-soft" />
          </label>
          <select value={city} onChange={(event) => setParam("city", event.target.value)} aria-label="Destination"
            className="rounded-full border border-line bg-shell px-4 py-2.5 text-sm font-semibold text-ink-soft focus:border-lagoon focus:outline-none">
            <option value="All">All destinations</option>
            {cities.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
          </select>
        </div>
        <div className="flex rounded-full bg-shell p-1 ring-1 ring-line" role="group" aria-label="View">
          {([["grid", LayoutGrid, "Grid"], ["map", MapIcon, "Map"]] as const).map(([id, Icon, label]) => (
            <button key={id} onClick={() => setView(id)} aria-pressed={view === id}
              className={cx("flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition", view === id ? "bg-lagoon text-white" : "text-ink-soft hover:text-lagoon")}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
      </div>

      {error && <Alert className="mt-8">{error}</Alert>}
      {!loading && <p className="mt-6 text-sm text-ink-faint">{shown.length} {shown.length === 1 ? "thing" : "things"} to do{view === "map" ? ` · ${mapped.length} on the map` : ""}</p>}

      {view === "map" ? (
        <IslandMap className="mt-4 h-[34rem]" focus={city === "All" ? "island" : "points"}
          points={mapped.map(({ place, city: name }) => ({ id: place.id, lat: place.lat!, lng: place.lng!, title: place.name, kind: "activity" as const,
            subtitle: `${name} · ${interestLabel(t, place.category)}`, approximate: place.locationVerified === false, external: mapsLink(place, name) }))} />
      ) : (
        <>
          <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {loading && [0, 1, 2, 3, 4, 5].map((i) => <li key={i}><Skeleton className="h-80" /></li>)}
            {!loading && shown.slice(0, limit).map(({ place, city: name }) => (
              <li key={place.id}><ActivityCard place={place} city={name} interestLabel={interestLabel(t, place.category)} /></li>
            ))}
          </ul>
          {shown.length > limit && (
            <div className="mt-10 text-center">
              <button onClick={() => setLimit((value) => value + PAGE)} className="rounded-full bg-shell px-6 py-3 text-sm font-semibold text-lagoon ring-1 ring-line hover:ring-lagoon">
                Show more ({shown.length - limit} left)
              </button>
            </div>
          )}
        </>
      )}
      {!loading && !error && shown.length === 0 && (
        <EmptyState title="Nothing found" action={<ButtonLink href="/things-to-do" variant="secondary">Clear filters</ButtonLink>}>Try another interest or destination.</EmptyState>
      )}
    </div>
  );
}
