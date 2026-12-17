"use client";
import Link from "next/link";
import Image from "next/image";
import { destinations } from "@/lib/discoveryContent";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { packageIdeas } from "@/lib/packageIdeas";
export function PackageDirectory() {
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const [style, setStyle] = useState("");
  const [duration, setDuration] = useState("");
  const [sort, setSort] = useState("asc");
  const rows = packageIdeas
    .filter(
      (row) =>
        `${row.name} ${row.style} ${row.route.join(" ")}`
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (!style || row.style === style) &&
        (!duration || (duration === "short" ? row.days <= 5 : row.days > 5)),
    )
    .sort((a, b) => (sort === "asc" ? a.days - b.days : b.days - a.days));
  return (
    <>
      <label className="mt-7 block max-w-md">
        Search journey ideas
        <input
          type="search"
          className="lts-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="my-8 grid gap-5 rounded-2xl bg-white p-5 sm:grid-cols-3">
        <label>
          Travel style
          <select
            className="lts-input"
            value={style}
            onChange={(e) => setStyle(e.target.value)}
          >
            <option value="">All styles</option>
            {packageIdeas.map((row) => (
              <option key={row.style}>{row.style}</option>
            ))}
          </select>
        </label>
        <label>
          Duration
          <select
            className="lts-input"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          >
            <option value="">All durations</option>
            <option value="short">Up to 5 days</option>
            <option value="long">6 days or longer</option>
          </select>
        </label>
        <label>
          Sort
          <select
            className="lts-input"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="asc">Shortest first</option>
            <option value="desc">Longest first</option>
          </select>
        </label>
      </div>
      <p role="status" className="my-4">
        {rows.length} journey ideas
      </p>
      {rows.length === 0 && (
        <p>No matching journeys. Try a different style or duration.</p>
      )}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => (
          <Link
            href={`/packages/${row.slug}`}
            key={row.slug}
            className="rounded-3xl bg-white p-7 shadow-sm"
          >
            <div className="relative mb-5 h-44 overflow-hidden rounded-2xl">
              <Image
                src={
                  (
                    destinations.find((place) =>
                      row.route.some((stop) => place.name.includes(stop)),
                    ) || destinations[0]
                  ).image
                }
                alt="Illustrative Sri Lankan route scenery"
                fill
                sizes="(max-width:640px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
            <p className="lts-eyebrow">
              {row.days} days · {row.style}
            </p>
            <h2 className="font-editorial my-4 text-2xl">{row.name}</h2>
            <p className="text-sm leading-7">{row.route.join(" → ")}</p>
            <p className="my-4 text-sm">Price on request · Planning idea</p>
            <span className="font-bold underline">View journey →</span>
          </Link>
        ))}
      </div>
    </>
  );
}
