"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addItineraryItem, createTripDraft, fetchListings, GUEST_DRAFT_KEY, ListingSummary } from "@/lib/planningApi";
import { AgencyPackage, fetchAgencyPackages, fetchCities, optimizeModelARoute } from "@/lib/expertApi";

type Agency = {
  id: string;
  businessName: string;
  cityDistrict: string;
  sltdaLicenseNumber: string | null;
  isVerified: boolean;
  summary: string;
};

const SAMPLE_PACKAGES: AgencyPackage[] = [{
  id: "sample-culture", supplierId: "sample", title: "Culture and Hill Country",
  durationNights: 9, destinationsCsv: "Sigiriya, Kandy, Ella", priceFromUsd: 990,
  highlights: ["Heritage sites", "Tea country", "Scenic rail travel"],
}];

const SAMPLE_AGENCIES: Agency[] = [{
  id: "sample",
  businessName: "Sample Sri Lankan Agency",
  cityDistrict: "Colombo",
  sltdaLicenseNumber: null,
  isVerified: false,
  summary: "A preview of how verified agency packages will appear when partners are available.",
}];

export default function AgenciesPage() {
  const router = useRouter();
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sample, setSample] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [packages, setPackages] = useState<AgencyPackage[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"}/api/catalog/agencies`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Agency directory is temporarily unavailable.");
        return response.json() as Promise<Agency[]>;
      })
      .then((data) => {
        if (!active) return;
        setSample(data.length === 0);
        setAgencies(data.length ? data : SAMPLE_AGENCIES);
        setSelectedId((data[0] ?? SAMPLE_AGENCIES[0]).id);
      })
      .catch(() => {
        if (!active) return;
        setSample(true);
        setAgencies(SAMPLE_AGENCIES);
        setSelectedId(SAMPLE_AGENCIES[0].id);
        setError("Agency directory is temporarily unavailable. Showing a sample only.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selected = agencies.find((agency) => agency.id === selectedId);

  useEffect(() => {
    if (!selectedId) return;
    if (selectedId === "sample") return;
    let active = true;
    fetchAgencyPackages(selectedId)
      .then((items) => { if (active) setPackages(items); })
      .catch(() => { if (active) setError("Could not load this agency's packages."); });
    return () => { active = false; };
  }, [selectedId]);
  const visiblePackages = selectedId === "sample" ? SAMPLE_PACKAGES : packages;

  const addPackage = async (agency: Agency, travelPackage: AgencyPackage) => {
    setBookingId(travelPackage.id);
    setError(null);
    try {
      const catalog = await fetchListings();
      const cities = await fetchCities();
      const destinations = travelPackage.destinationsCsv.split(",").map((value) => value.trim()).filter(Boolean);
      if (destinations.length === 0 || travelPackage.durationNights < destinations.length * 3)
        throw new Error("This package needs at least 3 nights in each destination.");
      // The draft API stores agency bookings as PartnerAgency; the selected agency is recorded in the brief.
      const draft = await createTripDraft({
        leadFullName: "Guest Traveller",
        leadEmail: "guest@lankatripstudio.lk",
        leadPhone: "+94 77 000 0000",
        leadCountry: "Sri Lanka",
        destinationsCsv: travelPackage.destinationsCsv,
        startDate: null,
        nights: travelPackage.durationNights,
        datesFlexible: true,
        adults: 2,
        children: 0,
        pace: "Balanced",
        selectedPath: "PartnerAgency",
        specialRequests: `AgencyGuided package ${travelPackage.id}: ${travelPackage.title}. Agency: ${agency.businessName} (${agency.id}).`,
      });
      localStorage.setItem(GUEST_DRAFT_KEY, draft.id);
      const routeCities = destinations.map((name) => cities.find((city) => city.name.toLowerCase() === name.toLowerCase()));
      if (routeCities.some((city) => !city)) throw new Error("A package destination is not in the city catalog.");
      const route = await optimizeModelARoute({
        tripDraftId: draft.id,
        agencySupplierId: agency.id,
        destinations: routeCities.map((city, index) => ({ cityId: city!.id,
          stayNights: index === 0 ? travelPackage.durationNights - (destinations.length - 1) * 3 : 3,
          stayPriority: Math.max(1, 3 - index) })),
        interests: travelPackage.highlights,
      });
      const stops: { listing: ListingSummary; day: number }[] = [];
      route.days.forEach((routeDay) => {
        const matches = catalog.filter((listing) => listing.destination.toLowerCase() === routeDay.city.toLowerCase());
        for (const category of ["Stay", "Restaurant", "Activity", "ShowOrEvent", "LocalTransport", "CarRental"]) {
          const listing = matches.find((item) => item.category === category);
          if (listing) stops.push({ listing, day: routeDay.dayNumber });
        }
      });
      if (stops.length === 0) throw new Error("No bookable locations are available for this package yet.");
      for (const stop of stops) {
        await addItineraryItem(draft.id, stop.listing.id, stop.day, 1);
      }
      router.push("/basket");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add package to the trip basket.");
    } finally {
      setBookingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#d8e3e2] text-[#0c0f12]">
      <section className="bg-[#0c0f12] px-4 py-12 text-white sm:px-6">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-extrabold tracking-widest text-[#b6fce1] uppercase">Model A · Travel Agency</p>
          <h1 className="font-editorial mt-2 text-4xl font-bold">Travel with a Sri Lankan agency</h1>
          <p className="mt-3 max-w-2xl text-sm text-[#d8e3e2]">Choose a ready-made route or ask a verified partner to plan around your interests.</p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {loading && <p>Loading agencies...</p>}
        {sample && <p className="mb-5 rounded-2xl bg-[#b6fce1] p-4 text-sm">No verified agencies are available yet. The card below previews future packages; booking opens when a verified partner joins.</p>}
        {error && <p role="alert" className="mb-5 rounded-2xl bg-white p-4 text-sm text-red-700">{error}</p>}
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <div className="space-y-3">
            {agencies.map((agency) => <button key={agency.id} type="button" onClick={() => { if (selectedId !== agency.id) { setSelectedId(agency.id); setPackages([]); } }} className={`w-full rounded-2xl border p-5 text-left ${selectedId === agency.id ? "border-[#0c0f12] bg-[#b6fce1]" : "border-[#123a4a]/15 bg-white"}`}>
              <span className="text-xs font-extrabold">{agency.businessName}</span>
              <span className="mt-1 block text-xs text-[#123a4a]">{agency.cityDistrict} · {agency.isVerified ? "Verified" : "Sample"}</span>
            </button>)}
          </div>
          {selected && <div className="space-y-6">
            <div className="rounded-3xl bg-white p-6">
              <h2 className="font-editorial text-2xl font-bold">{selected.businessName}</h2>
              <p className="mt-2 text-sm text-[#123a4a]">{selected.summary}</p>
              <p className="mt-2 text-xs text-[#46636c]">{selected.cityDistrict}{selected.sltdaLicenseNumber ? ` · SLTDA ${selected.sltdaLicenseNumber}` : ""}</p>
            </div>
            <section className="rounded-3xl bg-white p-6">
              <h3 className="font-editorial text-2xl font-bold">Available Packages (Ready-Made Travel Plans)</h3>
              <p className="mt-2 text-xs text-[#46636c]">Curated example routes. The agency confirms availability, final inclusions and price before booking.</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {visiblePackages.map((travelPackage) => <div key={travelPackage.id} className="flex flex-col rounded-2xl border border-[#123a4a]/15 p-5">
                  <h4 className="text-lg font-extrabold">{travelPackage.title}</h4>
                  <p className="mt-2 text-sm text-[#123a4a]">{travelPackage.durationNights} nights · {travelPackage.destinationsCsv}</p>
                  <p className="mt-2 flex-1 text-sm text-[#123a4a]">{travelPackage.highlights.join(", ")}</p>
                  <p className="mt-4 text-sm font-extrabold">From ${travelPackage.priceFromUsd} USD <span className="font-normal text-[#46636c]">· indicative; basket prices may differ</span></p>
                  <button type="button" disabled={!selected.isVerified || bookingId !== null} onClick={() => addPackage(selected, travelPackage)} className="mt-4 rounded-full bg-[#f6ff52] px-5 py-3 text-xs font-extrabold disabled:opacity-50">{bookingId === travelPackage.id ? "Adding..." : "Add Package / Book Now"}</button>
                </div>)}
                {visiblePackages.length === 0 && <p className="text-sm text-[#46636c]">This agency has no active packages yet. You can plan based on your interests below.</p>}
              </div>
            </section>
            <section className="rounded-3xl bg-[#0c0f12] p-6 text-white">
              <h3 className="font-editorial text-2xl font-bold">Planning Based on Your Interests</h3>
              <p className="mt-2 text-sm text-[#d8e3e2]">Choose destinations, pace and interests with this agency.</p>
              {selected.isVerified ? <Link href={`/plan?model=A&agencyId=${encodeURIComponent(selected.id)}&agencyName=${encodeURIComponent(selected.businessName)}`} className="mt-5 inline-block rounded-full bg-[#b6fce1] px-5 py-3 text-xs font-extrabold text-[#0c0f12]">Build a custom trip →</Link> : <p className="mt-4 text-xs text-[#b6fce1]">Available when a verified partner joins.</p>}
            </section>
          </div>}
        </div>
      </div>
    </main>
  );
}
