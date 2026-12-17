"use client";
import Link from "next/link";
import { useState } from "react";
export function HomeQuickSearch() {
  const [tab, setTab] = useState("Packages");
  const [query, setQuery] = useState("");
  return (
    <section className="mx-auto -mt-1 max-w-6xl rounded-b-3xl bg-white p-6 shadow-lg">
      <div
        className="mb-5 flex flex-wrap gap-3"
        role="tablist"
        aria-label="Find a journey"
      >
        {["Packages", "Activities", "Flights"].map((value) => (
          <button
            id={`tab-${value}`}
            type="button"
            role="tab"
            aria-selected={value === tab}
            aria-controls="quick-search-panel"
            tabIndex={value === tab ? 0 : -1}
            key={value}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const values = ["Packages", "Activities", "Flights"];
                const next =
                  values[
                    (values.indexOf(tab) + (e.key === "ArrowRight" ? 1 : 2)) % 3
                  ];
                setTab(next);
                document.getElementById(`tab-${next}`)?.focus();
              }
            }}
            onClick={() => setTab(value)}
            className={`rounded-full px-5 py-2 text-sm font-bold ${tab === value ? "bg-[#123a4a] text-white" : "bg-[#d8e3e2]"}`}
          >
            {value}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id="quick-search-panel"
        aria-labelledby={`tab-${tab}`}
      >
        <p className="mb-4 text-sm">
          {tab === "Flights"
            ? "Describe a journey. Flight requests show no live fares or availability."
            : `Explore ${tab.toLowerCase()} and find a starting point for your trip.`}
        </p>
        <form
          action={`/${tab.toLowerCase()}`}
          className="flex flex-wrap items-end gap-4"
        >
          {tab !== "Flights" && (
            <label className="min-w-0 flex-1 text-sm font-semibold">
              What interests you?
              <input
                name="q"
                className="lts-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  tab === "Packages"
                    ? "Culture, beach, wildlife…"
                    : "Ella, safari, culture…"
                }
              />
            </label>
          )}
          <button className="lts-button" type="submit">
            {tab === "Flights"
              ? "Plan a flight request"
              : `Explore ${tab.toLowerCase()}`}
          </button>
          <Link className="py-3 text-sm underline" href="/plan">
            Build a custom trip
          </Link>
        </form>
      </div>
    </section>
  );
}
