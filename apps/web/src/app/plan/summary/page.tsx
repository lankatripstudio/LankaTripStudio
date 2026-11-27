"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";
import { fetchModelARoute, ModelARoute } from "@/lib/expertApi";
import { fetchListings, fetchTripDraft, GUEST_DRAFT_KEY, ListingSummary, TripDraft } from "@/lib/planningApi";
import { ArrivalDaySummary } from "@/components/ArrivalDaySummary";
import { arrivalDayNote, arrivalDayTitle } from "@/lib/arrivalDay";
import { DepartureDaySummary } from "@/components/DepartureDaySummary";
import { departureDayNote, departureDayTitle } from "@/lib/departureDay";

export default function TripSummaryPage() {
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [catalog, setCatalog] = useState<ListingSummary[]>([]);
  const [agencyRoute, setAgencyRoute] = useState<ModelARoute | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = localStorage.getItem(GUEST_DRAFT_KEY);
    void Promise.resolve(id).then(async (draftId) => {
      if (!draftId) { setLoading(false); return; }
      try {
        const [loaded, listings] = await Promise.all([fetchTripDraft(draftId), fetchListings()]);
        setDraft(loaded);
        setCatalog(listings);
        if (loaded?.selectedPath === "PartnerAgency") setAgencyRoute(await fetchModelARoute(draftId));
      } catch { setError("Could not load your saved trip summary."); }
      finally { setLoading(false); }
    });
  }, []);

  const destinations = draft?.destinationsCsv.split(",").map((value) => value.trim()).filter(Boolean) ?? [];
  const days = Array.from({ length: Math.max(1, (draft?.nights ?? 0) + 1, agencyRoute?.days.length ?? 0) }, (_, index) => ({
    number: index + 1,
    destination: index === 0 ? "Colombo" : agencyRoute?.days[index]?.city ?? destinations[(index - 1) % destinations.length] ?? "Sri Lanka",
    activities: index === 0 ? (draft?.arrivalDayPreference === "visit" ? draft.arrivalColomboActivities : []) :
      index === Math.max(1, (draft?.nights ?? 0) + 1, agencyRoute?.days.length ?? 0) - 1
        ? (draft?.departureDayPreference === "visit" ? draft.departureActivities : []) : agencyRoute?.days[index]?.activities ?? [],
    items: draft?.items.filter((item) => item.dayNumber === index + 1) ?? [],
  }));
  const transportItem = draft?.items.find((item) => ["CarRental", "LocalTransport"].includes(item.category));
  const transportListing = catalog.find((listing) => listing.id === transportItem?.listingId);
  const finalCity = agencyRoute?.days.at(-1)?.city ?? destinations.at(-1) ?? "Colombo";

  return <main className="min-h-screen bg-[#d8e3e2] px-4 py-12 text-[#0c0f12] sm:px-6">
    <div className="mx-auto max-w-5xl">
      <p className="text-xs font-extrabold tracking-widest text-[#123a4a] uppercase">Trip summary</p>
      <h1 className="font-editorial mt-2 text-4xl font-bold">Your day-by-day plan</h1>
      {loading && <p className="mt-6 text-sm">Loading your trip...</p>}
      {error && <p role="alert" className="mt-6 rounded-2xl bg-white p-4 text-sm text-red-700">{error}</p>}
      {!loading && !draft && <div className="mt-6 rounded-3xl bg-white p-6"><p className="text-sm">No saved trip draft found.</p><Link href="/plan?model=B" className="mt-4 inline-block rounded-full bg-[#f6ff52] px-5 py-2.5 text-xs font-bold">Start planning →</Link></div>}
      {draft && <>
        <p className="mt-4 text-sm text-[#123a4a]">{draft.referenceCode} · {draft.nights} nights · {draft.destinationsCsv}</p>
        <div className="mt-5"><ArrivalDaySummary choice={draft} /></div>
        <div className="mt-3"><DepartureDaySummary choice={draft} city={finalCity} /></div>
        <div className="mt-5 rounded-3xl bg-white p-5">
          <h2 className="font-editorial mb-3 text-xl font-bold">Destinations, hotels and transport</h2>
          <SriLankaRouteMap destinationsCsv={["Colombo", ...(agencyRoute?.destinationsCsv ?? draft.destinationsCsv).split(",").map((city) => city.trim()).filter((city) => city && city !== "Colombo")].join(", ")} showRoute
            selectedHotels={draft.items.filter((item) => item.category === "Stay").map((item) => ({ name: item.title, destination: item.destination }))}
            vehicle={transportItem ? {
              type: transportListing?.vehicleType || transportItem.title,
              capacity: transportListing?.vehicleCapacity ?? draft.adults + draft.children,
              driverName: transportListing?.driverName || "Awaiting supplier assignment",
              status: transportListing?.driverStatus || "Pending assignment",
            } : undefined} />
        </div>
        <div className="mt-6 space-y-4">{days.map((day) => <section key={day.number} className="rounded-3xl bg-white p-6 shadow-sm">
          <h2 className="font-editorial text-xl font-bold">Day {day.number} · {day.number === 1 ? arrivalDayTitle(draft.arrivalDayPreference) : day.number === days.length ? departureDayTitle(draft) : day.destination}</h2>
          {day.number === 1 && <p className="mt-2 text-xs text-[#46636c]">{arrivalDayNote(draft)}</p>}
          {day.number === days.length && day.number > 1 && <p className="mt-2 text-xs text-[#46636c]">{departureDayNote(draft)}</p>}
          {day.activities.length > 0 && <p className="mt-2 text-xs text-[#123a4a]">{day.number === 1 ? "Selected Colombo activities" : "Suggested"}: {day.activities.join(", ")}</p>}
          {day.items.length ? <ul className="mt-3 space-y-2">{day.items.map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-[#d8e3e2]/40 p-3 text-sm"><span>{item.title} · {item.category}</span><span className="font-bold">${item.lineTotalUsd.toFixed(2)}</span></li>)}</ul> : <p className="mt-3 text-xs text-[#46636c]">No locations added for this day yet.</p>}
        </section>)}</div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={draft.selectedPath === "PartnerAgency"
            ? `/plan?model=A${draft.assignedStaffOrAgencyId ? `&agencyId=${encodeURIComponent(draft.assignedStaffOrAgencyId)}` : ""}`
            : "/plan?model=B"} className="rounded-full border border-[#123a4a]/25 bg-white px-5 py-3 text-xs font-extrabold">Edit itinerary</Link>
          <Link href="/basket" className="rounded-full bg-[#f6ff52] px-5 py-3 text-xs font-extrabold">Review Trip Basket →</Link>
        </div>
      </>}
    </div>
  </main>;
}
