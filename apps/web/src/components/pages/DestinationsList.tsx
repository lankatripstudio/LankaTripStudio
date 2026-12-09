"use client";

import { useMemo, useState } from "react";
import { LayoutGrid, Map as MapIcon, Search } from "lucide-react";
import { interestNames, usePublicCatalog } from "@/lib/usePublicCatalog";
import { interestLabel, useT } from "@/lib/i18n";
import { CityCard } from "@/components/site/Cards";
import { IslandMap } from "@/components/site/IslandMap";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { cityImage, slugify } from "@/lib/site";
import { cx } from "@/lib/cx";

export function DestinationsList() {
  const catalog = usePublicCatalog();
  const { cities, loading, error } = catalog;
  const { t } = useT();
  const [query, setQuery] = useState("");
  const [interest, setInterest] = useState("All");
  const [region, setRegion] = useState("All");
  const [view, setView] = useState<"grid" | "map">("grid");
  const interests = interestNames(catalog);
  const regions = useMemo(() => [...new Set(cities.map((city) => city.region).filter(Boolean))].sort(), [cities]);
  const shown = cities.filter((city) => (interest === "All" || city.primaryInterests.includes(interest))
    && (region === "All" || city.region === region)
    && `${city.name} ${city.description}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="container-page pb-16">
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {["All", ...interests].map((item) => (
          <button key={item} onClick={() => setInterest(item)} aria-pressed={interest === item}
            className={cx("shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
              interest === item ? "bg-lagoon text-white" : "bg-shell text-ink-soft ring-1 ring-line hover:text-lagoon")}>
            {item === "All" ? "All interests" : interestLabel(t, item)}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <label className="relative sm:w-72">
            <span className="sr-only">Search destinations</span>
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a place"
              className="w-full rounded-full border border-line bg-shell py-2.5 pl-11 pr-4 text-sm focus:border-lagoon focus:outline-none focus:ring-4 focus:ring-lagoon-soft" />
          </label>
          <select value={region} onChange={(event) => setRegion(event.target.value)} aria-label="Province"
            className="rounded-full border border-line bg-shell px-4 py-2.5 text-sm font-semibold text-ink-soft focus:border-lagoon focus:outline-none">
            <option value="All">All provinces</option>
            {regions.map((item) => <option key={item} value={item}>{item.replace(" Province", "")}</option>)}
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
      {!loading && <p className="mt-6 text-sm text-ink-faint">{shown.length} {shown.length === 1 ? "destination" : "destinations"}</p>}

      {view === "map" ? (
        <IslandMap className="mt-4 h-[34rem]" focus="island"
          points={shown.map((city) => ({ id: city.id, lat: city.lat, lng: city.lng, title: city.name, kind: "city",
            subtitle: `${city.places.length} things to do`, href: `/destinations/${slugify(city.name)}` }))} />
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {loading && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Skeleton key={i} className="aspect-[4/5]" />)}
          {!loading && shown.map((city) => (
            <CityCard key={city.id} href={`/destinations/${slugify(city.name)}`} name={city.name}
              region={city.region.replace(" Province", "")} image={cityImage(city.name, city.imageUrl)}
              line={city.description} count={city.places.length} />
          ))}
        </div>
      )}
      {!loading && !error && shown.length === 0 && (
        <EmptyState title="No destinations found">Try another interest or clear your search.</EmptyState>
      )}
    </div>
  );
}
