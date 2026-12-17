"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { destinations, activities } from "@/lib/discoveryContent";

export function DiscoveryDirectory({
  kind,
}: {
  kind: "destinations" | "activities";
}) {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const [region, setRegion] = useState(params.get("region") || "");
  const [category, setCategory] = useState(params.get("category") || "");
  const [season, setSeason] = useState("");
  const rows = kind === "destinations" ? destinations : activities;
  const filtered = rows.filter(
    (row) =>
      `${row.name} ${row.region} ${"category" in row ? row.category : ""}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!region || row.region === region) &&
      (!category || ("category" in row && row.category === category)) &&
      (!season || ("season" in row && row.season === season)),
  );
  return (
    <>
      <div className="my-8 grid gap-4 rounded-2xl bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-semibold">
          Search
          <input
            className="lts-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            type="search"
            placeholder="Where would you like to go?"
          />
        </label>
        <label className="text-sm font-semibold">
          Region
          <select
            className="lts-input"
            value={region}
            onChange={(event) => setRegion(event.target.value)}
          >
            <option value="">All regions</option>
            {Array.from(new Set(rows.map((row) => row.region))).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        {kind === "activities" && (
          <>
            <label className="text-sm font-semibold">
              Category
              <select
                className="lts-input"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">All categories</option>
                {Array.from(new Set(activities.map((row) => row.category))).map(
                  (value) => (
                    <option key={value}>{value}</option>
                  ),
                )}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Season & conditions
              <select
                className="lts-input"
                value={season}
                onChange={(event) => setSeason(event.target.value)}
              >
                <option value="">All conditions</option>
                {Array.from(new Set(activities.map((row) => row.season))).map(
                  (value) => (
                    <option key={value}>{value}</option>
                  ),
                )}
              </select>
            </label>
          </>
        )}
      </div>
      <p role="status" className="mb-4 text-sm">
        {filtered.length} {kind} found
      </p>
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white p-8">
          <p>No matches. Try a different place or clear your filters.</p>
          <button
            className="lts-button mt-4"
            onClick={() => {
              setQuery("");
              setRegion("");
              setCategory("");
              setSeason("");
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((row) => (
            <Link
              className="overflow-hidden rounded-3xl border border-[#123a4a]/15 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              key={row.slug}
              href={`/${kind}/${row.slug}`}
            >
              {"image" in row && (
                <div className="relative h-52">
                  <Image
                    src={row.image}
                    alt="Sri Lankan travel scenery"
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-widest">
                  {row.region}
                  {"category" in row ? ` · ${row.category}` : ""}
                </p>
                <h2 className="font-editorial my-3 text-2xl">{row.name}</h2>
                <p className="text-sm leading-7">
                  {"overview" in row ? row.overview : row.description}
                </p>
                <p className="mt-4 text-sm font-bold underline">
                  Explore {"location" in row ? "activity" : "guide"} →
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
