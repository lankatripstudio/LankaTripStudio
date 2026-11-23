"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";
import {
  fetchTripDraft,
  GUEST_DRAFT_KEY,
  TripDraft,
} from "@/lib/planningApi";

const SAMPLE_DAYS = [
  {
    day: "12 Mar",
    places: "Colombo → Kandy • Temple visit, lake walk",
    travel: "Private car • 3h 20m",
    stay: "Lakeview Hotel",
  },
  {
    day: "13 Mar",
    places: "Kandy • Botanical gardens, food tour",
    travel: "Local transfer",
    stay: "Lakeview Hotel",
  },
  {
    day: "14 Mar",
    places: "Kandy → Sigiriya • Dambulla cave temple",
    travel: "Private car • 2h 30m",
    stay: "Rock Garden Stay",
  },
  {
    day: "15 Mar",
    places: "Sigiriya • Lion Rock, village lunch",
    travel: "Guide + tuk tuk",
    stay: "Rock Garden Stay",
  },
  {
    day: "16 Mar",
    places: "Sigiriya → Ella • Scenic train, reserved seats",
    travel: "Train + transfer",
    stay: "Mountain View",
  },
  {
    day: "17 Mar",
    places: "Ella → Galle • Nine Arch Bridge, fort walk",
    travel: "Private car",
    stay: "Fort House",
  },
];

export default function FullMappedPlanPage() {
  const [draft, setDraft] = useState<TripDraft | null>(null);

  useEffect(() => {
    const id = localStorage.getItem(GUEST_DRAFT_KEY);
    if (!id) return;
    fetchTripDraft(id)
      .then(setDraft)
      .catch(() => null);
  }, []);

  const destinationsCsv =
    draft?.destinationsCsv || "Colombo, Kandy, Sigiriya, Ella, Galle";
  const stopCount = destinationsCsv.split(",").filter(Boolean).length;
  const totalUsd = draft?.estimatedTotalUsd || 1248;

  return (
    <div className="min-h-screen bg-[#d8e3e2] pb-20">
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Top Title + PDF Action Bar */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold tracking-widest text-[#46636c] uppercase">
              Lanka Trip Studio • Traveller Experience • Full Plan
            </span>
            <h1 className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12] sm:text-4xl">
              Your island week, mapped out.
            </h1>
            <p className="mt-1 text-xs text-[#46636c]">
              Review every selected place and the route between them before you
              continue. Download the complete itinerary as a PDF.
            </p>
            <p className="mt-2 text-xs font-extrabold text-[#0c0f12]">
              {destinationsCsv.replace(/,/g, " • ")} • {draft?.nights ?? 6}{" "}
              nights • {draft?.adults ?? 2} travellers • {stopCount} destinations
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/plan"
              className="rounded-full border border-[#0c0f12]/25 bg-white px-5 py-2.5 text-xs font-bold text-[#0c0f12] hover:border-[#0c0f12]"
            >
              Edit trip
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-full bg-[#f6ff52] px-5 py-2.5 text-xs font-extrabold text-[#0c0f12] shadow-sm"
            >
              ↓ Download trip plan PDF
            </button>
          </div>
        </div>

        {/* 2-Column Split: Left Tourism Map | Right Day-by-Day Plan */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 5 Cols: Route Overview Map */}
          <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-5 shadow-sm lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0c0f12]">
                Route overview • Sri Lanka Tourism map
              </h2>
              <span className="rounded-full bg-[#b6fce1] px-3 py-0.5 text-[11px] font-extrabold text-[#0c0f12]">
                {stopCount} stops
              </span>
            </div>

            <SriLankaRouteMap
              destinationsCsv={destinationsCsv}
              heightClass="h-[440px]"
            />
          </div>

          {/* Right 7 Cols: Day-by-Day Plan Table */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm lg:col-span-7">
            <div>
              <div className="flex items-center justify-between border-b border-[#123a4a]/10 pb-3">
                <h2 className="text-base font-extrabold text-[#0c0f12]">
                  Day-by-day plan
                </h2>
                <span className="text-[11px] font-semibold text-[#46636c]">
                  Transport and stay included
                </span>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
                  <thead>
                    <tr className="text-[10px] font-extrabold tracking-wider text-[#46636c] uppercase">
                      <th className="py-2.5 pr-3">Day</th>
                      <th className="py-2.5 pr-3">Places & Activities</th>
                      <th className="py-2.5 pr-3">Travel</th>
                      <th className="py-2.5">Stay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#123a4a]/10">
                    {draft && draft.items.length > 0
                      ? draft.items.map((item) => (
                          <tr key={item.id}>
                            <td className="py-3 pr-3 font-bold whitespace-nowrap text-[#0c0f12]">
                              Day {item.dayNumber}
                            </td>
                            <td className="py-3 pr-3">
                              <p className="font-bold text-[#0c0f12]">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-[#46636c]">
                                {item.destination}
                              </p>
                            </td>
                            <td className="py-3 pr-3 text-[#123a4a]">
                              {item.category}
                            </td>
                            <td className="py-3 font-semibold text-[#0c0f12]">
                              ${item.lineTotalUsd.toFixed(0)}
                            </td>
                          </tr>
                        ))
                      : SAMPLE_DAYS.map((row) => (
                          <tr key={row.day}>
                            <td className="py-3 pr-3 font-bold whitespace-nowrap text-[#0c0f12]">
                              {row.day}
                            </td>
                            <td className="py-3 pr-3">
                              <p className="font-bold text-[#0c0f12]">
                                {row.places.split("•")[0]}
                              </p>
                              <p className="text-[11px] text-[#46636c]">
                                {row.places.split("•")[1]}
                              </p>
                            </td>
                            <td className="py-3 pr-3 text-[#123a4a]">
                              {row.travel}
                            </td>
                            <td className="py-3 font-semibold text-[#0c0f12]">
                              {row.stay}
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom 3 Summary Cards */}
            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#123a4a]/10 pt-5 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#d8e3e2]/45 p-4">
                <span className="text-[10px] font-extrabold text-[#46636c] uppercase">
                  Stays
                </span>
                <p className="mt-0.5 text-base font-extrabold text-[#0c0f12]">
                  {draft?.nights ?? 5} nights
                </p>
              </div>
              <div className="rounded-2xl bg-[#d8e3e2]/45 p-4">
                <span className="text-[10px] font-extrabold text-[#46636c] uppercase">
                  Transport
                </span>
                <p className="mt-0.5 text-base font-extrabold text-[#0c0f12]">
                  Car + train
                </p>
              </div>
              <div className="rounded-2xl bg-[#0c0f12] p-4 text-white">
                <span className="text-[10px] font-extrabold text-[#b6fce1] uppercase">
                  Estimated Total
                </span>
                <p className="font-editorial mt-0.5 text-xl font-bold text-[#f6ff52]">
                  ${totalUsd.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}