"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";
import { City, fetchCities, fetchCitiesByActivities, fetchModelARoute, ModelARoute, optimizeModelARoute, submitAgencyInquiry } from "@/lib/expertApi";
import {
  addItineraryItem,
  createTripDraft,
  fetchListings,
  fetchTripDraft,
  GUEST_DRAFT_KEY,
  ListingSummary,
  removeItineraryItem,
  TripDraft,
} from "@/lib/planningApi";

const DESTINATION_CHIPS = [
  "Colombo",
  "Sigiriya",
  "Kandy",
  "Ella",
  "Galle",
  "Yala",
];

const INTEREST_OPTIONS = [
  "Nature",
  "Culture and heritage",
  "Food and dining",
  "Adventure",
  "Beach and water",
  "Music and nightlife",
  "Wellness",
  "Family fun",
];

const BUDGET_TIERS = [
  { id: "Comfort", label: "Comfort", sub: "3 star", range: "$480–$720" },
  { id: "Upscale", label: "Upscale", sub: "4 star", range: "$750–$1,150" },
  { id: "Luxury", label: "Luxury", sub: "5 star", range: "$1,350–$2,200" },
];

const PACE_OPTIONS = [
  { id: "Relaxed", label: "Relaxed", sub: "More downtime" },
  { id: "Balanced", label: "Balanced", sub: "A little of everything" },
  { id: "FullDays", label: "Full days", sub: "See as much as possible" },
];

function TripPlannerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const model: "A" | "B" = searchParams.get("model") === "A" ? "A" : "B";
  const agencyId = searchParams.get("agencyId");
  const agencyName = searchParams.get("agencyName");

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [viewMode, setViewMode] = useState<"itinerary" | "map">("itinerary");
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const effectiveAgencyId = agencyId ?? (draft?.selectedPath === "PartnerAgency" ? draft.assignedStaffOrAgencyId : null);
  const [catalog, setCatalog] = useState<ListingSummary[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [discoveredCities, setDiscoveredCities] = useState<City[]>([]);
  const [activityFirst, setActivityFirst] = useState(false);
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [stayNights, setStayNights] = useState<Record<string, number>>({ Kandy: 3, Sigiriya: 3, Ella: 3 });
  const [stayPriority, setStayPriority] = useState<Record<string, number>>({ Kandy: 3, Sigiriya: 2, Ella: 1 });
  const [route, setRoute] = useState<ModelARoute | null>(null);
  const [hotelHelp, setHotelHelp] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Step 1: Trip Basics & Contact
  const [selectedDestinations, setSelectedDestinations] = useState<string[]>([
    "Kandy",
    "Sigiriya",
    "Ella",
  ]);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(Date.now() + 14 * 86400000);
    return d.toISOString().split("T")[0];
  });
  const [nights, setNights] = useState(searchParams.get("model") === "A" ? 9 : 6);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [budgetTier, setBudgetTier] = useState("Upscale");
  const [stayTier, setStayTier] = useState("Upscale | 4 star");
  const [foodTier, setFoodTier] = useState("Comfort | 3 star");
  const [activityTier, setActivityTier] = useState("Upscale | 4 star");
  const [leadFullName, setLeadFullName] = useState("");
  const [leadEmail, setLeadEmail] = useState<string | null>(null);
  const [leadPhone, setLeadPhone] = useState("+94 ");

  // Step 2: Interests & Pace
  const [interests, setInterests] = useState<string[]>([
    "Nature",
    "Culture and heritage",
    "Food and dining",
  ]);
  const [pace, setPace] = useState("Balanced");
  const [specialNotes, setSpecialNotes] = useState("");
  const [selectedDay, setSelectedDay] = useState(1);

  useEffect(() => {
    async function init() {
      try {
        const [listings, cityCatalog, existingId] = await Promise.all([
          fetchListings(),
          searchParams.get("model") === "A" ? fetchCities() : Promise.resolve([]),
          Promise.resolve(localStorage.getItem(GUEST_DRAFT_KEY)),
        ]);
        setCatalog(listings);
        setCities(cityCatalog);

        if (existingId) {
          const loaded = await fetchTripDraft(existingId);
          const requestedPath = searchParams.get("model") === "A" ? "PartnerAgency" : "InHousePlanner";
          if (loaded && loaded.selectedPath === requestedPath) {
            setDraft(loaded);
            const parts = loaded.destinationsCsv
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            if (parts.length > 0) setSelectedDestinations(parts);
            setNights(loaded.nights);
            setStartDate(loaded.startDate ?? "");
            setAdults(loaded.adults);
            setChildren(loaded.children);
            if (loaded.pace) setPace(loaded.pace);
            if (loaded.leadFullName) setLeadFullName(loaded.leadFullName);
            if (loaded.leadEmail) setLeadEmail(loaded.leadEmail);
            if (loaded.leadPhone) setLeadPhone(loaded.leadPhone);
            if (loaded.items.length > 0) setStep(3);
            setHotelHelp(loaded.agencyHotelCheckAssistanceRequested);
            setInquirySubmitted(Boolean(loaded.agencyInquirySubmittedAtUtc));
            if (requestedPath === "PartnerAgency") {
              const savedRoute = await fetchModelARoute(loaded.id);
              if (savedRoute) {
                setRoute(savedRoute);
                setSelectedDestinations(savedRoute.stops.map((stop) => stop.city));
                setStayNights(Object.fromEntries(savedRoute.stops.map((stop) => [stop.city, stop.stayNights])));
                setStayPriority(Object.fromEntries(savedRoute.stops.map((stop) => [stop.city, stop.stayPriority])));
              }
            }
          } else {
            setDraft(null);
          }
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Could not load trip planner.");
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [searchParams]);

  useEffect(() => {
    if (!activityFirst || selectedActivities.length === 0) return;
    let active = true;
    fetchCitiesByActivities(selectedActivities)
      .then((matches) => { if (active) setDiscoveredCities(matches); })
      .catch(() => { if (active) setDiscoveredCities([]); });
    return () => { active = false; };
  }, [activityFirst, selectedActivities]);

  const toggleDestination = (place: string) => {
    if (model === "A") setRoute(null);
    setSelectedDestinations((prev) =>
      prev.includes(place)
        ? prev.length > 1
          ? prev.filter((p) => p !== place)
          : prev
        : [...prev, place]
    );
  };

  const toggleInterest = (tag: string) => {
    if (model === "A") setRoute(null);
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((i) => i !== tag) : [...prev, tag]
    );
  };

  const destinationsCsv = selectedDestinations.join(", ");
  const plannedNights = model === "A"
    ? selectedDestinations.reduce((sum, name) => sum + (stayNights[name] ?? 3), 0)
    : nights;
  const selectedPath = model === "A" ? "PartnerAgency" : "InHousePlanner";
  const agencyBrief = model === "A" && effectiveAgencyId
    ? `AgencyGuided custom plan. Agency: ${agencyName ?? "Selected agency"} (${effectiveAgencyId}). ${specialNotes}`
    : specialNotes;

  const itineraryDays = Array.from({ length: Math.max(1, model === "A" && route ? route.days.length : plannedNights) }, (_, index) => {
    const destination = model === "A" && route
      ? route.days[index]?.city ?? "Sri Lanka"
      : selectedDestinations[index % selectedDestinations.length] ?? "Sri Lanka";
    const matches = catalog.filter((listing) => listing.destination.toLowerCase() === destination.toLowerCase());
    return {
      day: index + 1,
      destination,
      stay: matches.find((listing) => listing.category === "Stay"),
      meal: matches.find((listing) => listing.category === "Restaurant"),
      activity: matches.find((listing) => ["Activity", "ShowOrEvent", "ClubOrPub"].includes(listing.category)),
      transport: matches.find((listing) => ["LocalTransport", "CarRental"].includes(listing.category)),
    };
  });
  const selectedTransport = catalog.find((listing) => draft?.items.some((item) =>
    item.listingId === listing.id && ["CarRental", "LocalTransport"].includes(item.category)));

  const handleSaveBasicsAndContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (model === "A" && !effectiveAgencyId) {
      setError("Choose a verified travel agency before starting an agency-guided plan.");
      return;
    }
    if (model === "A" && (selectedDestinations.length === 0 ||
      selectedDestinations.some((name) => (stayNights[name] ?? 3) < 3) || plannedNights > 30)) {
      setError("Choose destinations with at least 3 nights in each city and no more than 30 nights total.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (!draft) {
        const created = await createTripDraft({
          leadFullName: leadFullName.trim() || "Guest Traveller",
          leadEmail: leadEmail?.trim() || user?.email || "guest@lankatripstudio.lk",
          leadPhone: leadPhone.trim() || "+94 77 000 0000",
          leadCountry: "Sri Lanka",
          destinationsCsv,
          startDate: startDate || null,
          nights: plannedNights,
          datesFlexible: !startDate,
          adults,
          children,
          pace,
          interestsJson: JSON.stringify(interests),
          specialRequests: agencyBrief || undefined,
          selectedPath,
        });
        localStorage.setItem(GUEST_DRAFT_KEY, created.id);
        setDraft(created);
      }
      setStep(2);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not save trip brief.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddCatalogItem = async (listing: ListingSummary, day = selectedDay) => {
    if (model === "A" && !effectiveAgencyId) {
      setError("Choose a verified travel agency before adding locations.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      let currentDraft = draft;
      if (!currentDraft) {
        currentDraft = await createTripDraft({
          leadFullName: leadFullName.trim() || "Guest Traveller",
          leadEmail: leadEmail?.trim() || user?.email || "guest@lankatripstudio.lk",
          leadPhone: leadPhone.trim() || "+94 77 000 0000",
          leadCountry: "Sri Lanka",
          destinationsCsv,
          startDate: startDate || null,
          nights: plannedNights,
          datesFlexible: !startDate,
          adults,
          children,
          pace,
          interestsJson: JSON.stringify(interests),
          specialRequests: agencyBrief || undefined,
          selectedPath,
        });
        localStorage.setItem(GUEST_DRAFT_KEY, currentDraft.id);
      }

      const baseDate = startDate ? new Date(startDate) : new Date();
      baseDate.setDate(baseDate.getDate() + (day - 1));
      const serviceDate = baseDate.toISOString().split("T")[0];

      const qty =
        listing.pricingUnit === "person"
          ? Math.max(1, adults + children)
          : listing.category === "Stay" && model === "A"
          ? Math.max(3, stayNights[listing.destination] ?? 3)
          : listing.pricingUnit === "night"
          ? Math.min(2, nights)
          : 1;

      const updated = await addItineraryItem(
        currentDraft.id,
        listing.id,
        day,
        qty,
        serviceDate
      );

      setDraft(updated);
      setToast(`Added "${listing.title}" to Day ${day}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not add item.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!draft) return;
    setSaving(true);
    try {
      const updated = await removeItineraryItem(draft.id, itemId);
      setDraft(updated);
    } finally {
      setSaving(false);
    }
  };

  const handleOptimizeRoute = async () => {
    if (!draft || !effectiveAgencyId) { setError("Save your agency trip brief first."); return; }
    if (selectedDestinations.some((name) => (stayNights[name] ?? 3) < 3)) {
      setError("Each destination needs at least 3 nights."); return;
    }
    setSaving(true); setError(null);
    try {
      const result = await optimizeModelARoute({
        tripDraftId: draft.id,
        agencySupplierId: effectiveAgencyId,
        destinations: selectedDestinations.map((name) => ({
          cityId: cities.find((city) => city.name === name)?.id ?? "",
          stayNights: stayNights[name] ?? 3,
          stayPriority: stayPriority[name] ?? 1,
        })),
        interests: [...interests, ...selectedActivities],
      });
      setRoute(result);
      setInquirySubmitted(false);
      setDraft(await fetchTripDraft(draft.id));
      setSelectedDestinations(result.stops.map((stop) => stop.city));
      setViewMode("map");
      setToast("Route optimized and saved. Review each day before submitting your inquiry.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not optimize route."); }
    finally { setSaving(false); }
  };

  const handleSubmitInquiry = async () => {
    if (!draft || !route) { setError("Optimize your route before submitting an inquiry."); return; }
    setSaving(true); setError(null);
    try {
      await submitAgencyInquiry(draft.id, hotelHelp);
      setInquirySubmitted(true);
      setToast("Inquiry sent to your travel agency and Lanka Trip Studio operations.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not send inquiry."); }
    finally { setSaving(false); }
  };

  const handleStartNewDraft = () => {
    localStorage.removeItem(GUEST_DRAFT_KEY);
    setDraft(null);
    setStep(1);
    setToast("Started a fresh trip brief.");
  };

  const activeTierObj =
    BUDGET_TIERS.find((b) => b.id === budgetTier) ?? BUDGET_TIERS[1];

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading Trip Planner...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#d8e3e2] pb-16">
      {/* Top Stepper Header */}
      <section className="border-b border-[#123a4a]/10 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#f6ff52] px-3 py-0.5 text-[11px] font-extrabold text-[#0c0f12]">
                {draft ? `Draft ${draft.referenceCode}` : "Step " + step + " of 3"}
              </span>
              {draft && <StatusBadge status={draft.status} />}
              <span className="text-xs font-semibold text-[#46636c]">
                • Draft saved automatically
              </span>
            </div>
            <h1 className="font-editorial mt-2 text-2xl font-bold text-[#0c0f12] sm:text-3xl">
              {step === 1 && "Plan a trip that feels like yours."}
              {step === 2 && "What do you want from this trip?"}
              {step === 3 && "Your island week, at a glance."}
            </h1>
          </div>

          {/* 3-Step Pill Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { num: 1, label: "1. Basics" },
              { num: 2, label: "2. Interests & Pace" },
              { num: 3, label: "3. Preview & Route" },
            ].map((s) => (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num as 1 | 2 | 3)}
                className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  step === s.num
                    ? "bg-[#0c0f12] text-[#f6ff52]"
                    : "bg-[#d8e3e2]/60 text-[#123a4a] hover:bg-[#d8e3e2]"
                }`}
              >
                {s.label}
              </button>
            ))}
            {draft && (
              <button
                type="button"
                onClick={handleStartNewDraft}
                className="ml-1 text-xs font-semibold text-[#46636c] underline hover:text-[#0c0f12]"
              >
                New draft
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <section className="mb-8 rounded-3xl bg-[#0c0f12] p-6 text-white">
          <h2 className="font-editorial text-2xl font-bold">Choose your planning model</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {(["A", "B"] as const).map((choice) => (
              <button key={choice} type="button" onClick={() => {
                if (choice !== model) {
                  setDraft(null);
                  setStep(1);
                  router.replace(choice === "A" && effectiveAgencyId ? `/plan?model=A&agencyId=${encodeURIComponent(effectiveAgencyId)}&agencyName=${encodeURIComponent(agencyName ?? "")}` : `/plan?model=${choice}`);
                }
              }} className={`rounded-full px-5 py-2.5 text-xs font-extrabold ${model === choice ? "bg-[#f6ff52] text-[#0c0f12]" : "border border-white/30 text-white"}`}>
                {choice === "A" ? "Model A · Sri Lankan Travel Agency" : "Model B · Plan Yourself with Lanka Trip Studio"}
              </button>
            ))}
          </div>
          {model === "A" && <p className="mt-4 text-xs text-[#b6fce1]">{agencyName ? `Planning with ${agencyName}.` : "Choose a verified agency to guide your custom trip."} <Link href="/agencies" className="underline">View agencies</Link></p>}
          <p className="mt-4 text-xs text-[#d8e3e2]">Only booking a single hotel or venue? <Link href="/explore?model=C" className="font-bold text-[#b6fce1] underline">Browse individual locations</Link>.</p>
        </section>
        {error && (
          <div className="mb-5 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}
        {toast && (
          <div className="mb-5 flex items-center justify-between rounded-2xl bg-[#0c0f12] px-5 py-3 text-xs text-[#b6fce1]">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="font-bold text-[#f6ff52] underline"
            >
              Preview itinerary →
            </button>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 1: YOUR TRIP BASICS + STICKY DARK SUMMARY CARD       */}
        {/* ========================================================= */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveBasicsAndContinue}
              className="space-y-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8 lg:col-span-8"
            >
              {/* Destinations */}
              <div>
                <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                  Where would you like to go?
                </label>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(model === "A" ? cities.map((city) => city.name) : DESTINATION_CHIPS).map((place) => {
                    const active = selectedDestinations.includes(place);
                    return (
                      <button
                        key={place}
                        type="button"
                        onClick={() => toggleDestination(place)}
                        className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                          active
                            ? "bg-[#b6fce1] text-[#0c0f12] ring-1 ring-[#0c0f12]"
                            : "border border-[#123a4a]/15 bg-white text-[#123a4a] hover:bg-[#d8e3e2]/40"
                        }`}
                      >
                        {active ? `✓ ${place}` : `+ ${place}`}
                      </button>
                    );
                  })}
                </div>
                {model === "A" && <>
                  <label className="mt-5 flex items-center gap-2 text-xs font-bold text-[#123a4a]">
                    <input type="checkbox" checked={activityFirst} onChange={(e) => { setActivityFirst(e.target.checked); setDiscoveredCities([]); }} />
                    I don&apos;t know the cities — discover places by activity
                  </label>
                  {activityFirst && <div className="mt-3 rounded-2xl bg-[#d8e3e2]/40 p-4">
                    <p className="text-xs font-bold text-[#123a4a]">Pick activities that interest you</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {Array.from(new Set(cities.flatMap((city) => city.activities.map((activity) => activity.name)))).map((activity) =>
                        <button key={activity} type="button" onClick={() => { setRoute(null); setDiscoveredCities([]); setSelectedActivities((current) => current.includes(activity) ? current.filter((item) => item !== activity) : [...current, activity]); }}
                          className={`rounded-full px-3 py-1.5 text-xs font-bold ${selectedActivities.includes(activity) ? "bg-[#0c0f12] text-white" : "bg-white text-[#123a4a]"}`}>{activity}</button>)}
                    </div>
                    {selectedActivities.length > 0 && <p className="mt-3 text-xs text-[#123a4a]">
                      Matching cities: {discoveredCities.length ? discoveredCities.map((city) => city.name).join(", ") : "No matching cities yet."}
                    </p>}
                    <div className="mt-2 flex flex-wrap gap-2">{discoveredCities.map((city) =>
                      <button key={city.id} type="button" onClick={() => { setRoute(null); setSelectedDestinations((current) => current.includes(city.name) ? current : [...current, city.name]); }}
                        className="rounded-full bg-[#b6fce1] px-3 py-1.5 text-xs font-bold text-[#0c0f12]">+ {city.name}</button>)}</div>
                  </div>}
                  <div className="mt-5 space-y-3">
                    {selectedDestinations.map((name) => <div key={name} className="grid gap-3 rounded-2xl border border-[#123a4a]/15 p-3 sm:grid-cols-3">
                      <span className="text-sm font-bold text-[#0c0f12]">{name}</span>
                      <label className="text-xs font-semibold text-[#123a4a]">Stay nights (minimum 3)
                        <input type="number" min={3} max={30} value={stayNights[name] ?? 3}
                          onChange={(e) => { setRoute(null); setStayNights((current) => ({ ...current, [name]: Number(e.target.value) })); }}
                          className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs font-semibold text-[#123a4a]">Stay priority
                        <select value={stayPriority[name] ?? 1} onChange={(e) => { setRoute(null); setStayPriority((current) => ({ ...current, [name]: Number(e.target.value) })); }}
                          className="mt-1 w-full rounded-xl border border-[#46636c]/30 bg-white px-3 py-2 text-sm">
                          <option value={3}>3 — Must visit</option><option value={2}>2 — Prefer</option><option value={1}>1 — Flexible</option>
                        </select>
                      </label>
                    </div>)}
                  </div>
                </>}
              </div>

              {/* Dates, Nights & Travellers */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                    Arrival Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#46636c]/30 px-3 py-2.5 text-xs font-bold text-[#0c0f12]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                    {model === "A" ? "Total nights from city stays" : "How Long (Nights)"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={plannedNights}
                    readOnly={model === "A"}
                    onChange={(e) => setNights(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-[#46636c]/30 px-3 py-2.5 text-xs font-bold text-[#0c0f12]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                    Adults
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={adults}
                    onChange={(e) => setAdults(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-[#46636c]/30 px-3 py-2.5 text-xs font-bold text-[#0c0f12]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                    Children
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={children}
                    onChange={(e) => setChildren(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-[#46636c]/30 px-3 py-2.5 text-xs font-bold text-[#0c0f12]"
                  />
                </div>
              </div>

              {/* Budget Level */}
              <div>
                <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                  Choose a budget level
                </label>
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {BUDGET_TIERS.map((tier) => {
                    const active = budgetTier === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setBudgetTier(tier.id)}
                        className={`rounded-2xl border p-4 text-left transition ${
                          active
                            ? "border-[#0c0f12] bg-[#b6fce1]/35 ring-1 ring-[#0c0f12]"
                            : "border-[#123a4a]/15 bg-white hover:border-[#123a4a]/40"
                        }`}
                      >
                        <p className="text-sm font-extrabold text-[#0c0f12]">
                          {tier.label}{" "}
                          <span className="text-xs font-normal text-[#46636c]">
                            {tier.sub}
                          </span>
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#123a4a]">
                          {tier.range}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lead Traveller Contact */}
              <div className="border-t border-[#123a4a]/10 pt-5">
                <p className="text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                  Where should we send your trip plan?
                </p>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#123a4a]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={leadFullName}
                      onChange={(e) => setLeadFullName(e.target.value)}
                      placeholder="Jamie Lee"
                      className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#123a4a]">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={leadEmail ?? user?.email ?? ""}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="jamie@email.com"
                      className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#123a4a]">
                      WhatsApp / Phone
                    </label>
                    <input
                      type="tel"
                      required
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      placeholder="+94 77 123 4567"
                      className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <span className="text-xs text-[#46636c]">
                  About 2 minutes • No payment needed
                </span>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[#f6ff52] px-7 py-3.5 text-xs font-extrabold text-[#0c0f12] shadow-sm transition hover:brightness-95"
                >
                  {saving ? "Saving Draft..." : "Choose interests →"}
                </button>
              </div>
            </form>

            {/* Sticky Dark Trip Draft Card */}
            <div className="lg:col-span-4">
              <div className="sticky top-20 rounded-3xl bg-[#0c0f12] p-6 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-widest text-[#b6fce1] uppercase">
                    Your Trip Draft
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-[#f6ff52]">
                    {draft ? draft.referenceCode : "Auto-saves"}
                  </span>
                </div>

                <h2 className="font-editorial mt-3 text-2xl font-bold text-white">
                  {selectedDestinations.join(" + ")}
                </h2>
                <p className="mt-1 text-xs text-[#d8e3e2]/80">
                  {nights} nights • {adults} adults
                  {children > 0 ? `, ${children} children` : ""} • {budgetTier}
                </p>

                <div className="mt-5 space-y-2 border-y border-white/10 py-4 text-xs">
                  {selectedDestinations.map((stop, idx) => (
                    <div
                      key={stop}
                      className="flex items-center justify-between text-[#d8e3e2]"
                    >
                      <span>
                        <strong className="text-[#b6fce1]">
                          Stop {idx + 1}
                        </strong>{" "}
                        {stop}
                      </span>
                      <span className="text-[#d8e3e2]/60">Curated stay & tour</span>
                    </div>
                  ))}
                </div>

                <div className="mt-5">
                  <p className="text-[11px] text-[#d8e3e2]/70">
                    Estimated trip budget
                  </p>
                  <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                    {activeTierObj.range}
                  </p>
                  <p className="mt-1 text-[11px] text-[#d8e3e2]/65">
                    Estimate only; supplier availability & cancellation terms
                    checked before payment.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 2: INTERESTS, PACE & IDEAS FOR YOUR TRIP             */}
        {/* ========================================================= */}
        {step === 2 && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
              <div>
                <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                  Choose what sounds good
                </label>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((tag) => {
                    const active = interests.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                          active
                            ? "bg-[#b6fce1] text-[#0c0f12] ring-1 ring-[#0c0f12]"
                            : "border border-[#123a4a]/15 bg-white text-[#123a4a]"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                  Set your pace
                </label>
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {PACE_OPTIONS.map((p) => {
                    const active = pace === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPace(p.id)}
                        className={`rounded-2xl border p-4 text-left transition ${
                          active
                            ? "border-[#0c0f12] bg-[#b6fce1]/35 ring-1 ring-[#0c0f12]"
                            : "border-[#123a4a]/15 bg-white"
                        }`}
                      >
                        <p className="text-sm font-extrabold text-[#0c0f12]">
                          {p.label}
                        </p>
                        <p className="mt-0.5 text-xs text-[#46636c]">{p.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                  Where would you like to spend more?
                </label>
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <span className="text-[11px] font-semibold text-[#46636c]">
                      Stay
                    </span>
                    <select
                      value={stayTier}
                      onChange={(e) => setStayTier(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#123a4a]/20 bg-white px-3 py-2.5 text-xs font-bold text-[#0c0f12]"
                    >
                      <option>Comfort | 3 star</option>
                      <option>Upscale | 4 star</option>
                      <option>Luxury | 5 star</option>
                    </select>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-[#46636c]">
                      Food
                    </span>
                    <select
                      value={foodTier}
                      onChange={(e) => setFoodTier(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#123a4a]/20 bg-white px-3 py-2.5 text-xs font-bold text-[#0c0f12]"
                    >
                      <option>Comfort | 3 star</option>
                      <option>Upscale | 4 star</option>
                      <option>Luxury | 5 star</option>
                    </select>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-[#46636c]">
                      Activities
                    </span>
                    <select
                      value={activityTier}
                      onChange={(e) => setActivityTier(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#123a4a]/20 bg-white px-3 py-2.5 text-xs font-bold text-[#0c0f12]"
                    >
                      <option>Comfort | 3 star</option>
                      <option>Upscale | 4 star</option>
                      <option>Luxury | 5 star</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                  Special requests (dietary, accessibility, celebrations)
                </label>
                <textarea
                  rows={2}
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  placeholder="Vegetarian meals, quiet rooms, child seat, anniversary note..."
                  className="mt-2 w-full rounded-2xl border border-[#46636c]/30 p-3.5 text-xs text-[#0c0f12]"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-bold text-[#46636c] hover:text-[#0c0f12]"
                >
                  ← Back to Basics
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-full bg-[#f6ff52] px-7 py-3.5 text-xs font-extrabold text-[#0c0f12] shadow-sm"
                >
                  Preview outline & route →
                </button>
              </div>
            </div>

            {/* Right Dark Card: Ideas for Your Trip */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-[#0c0f12] p-6 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-widest text-[#b6fce1] uppercase">
                    Ideas for your trip
                  </span>
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-[#d8e3e2]/70">Add to Day:</span>
                    <select
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(Number(e.target.value))}
                      className="rounded-lg bg-[#1c242b] px-2 py-1 font-bold text-[#f6ff52]"
                    >
                      {Array.from({ length: Math.max(1, plannedNights) }, (_, i) => i + 1).map(
                        (d) => (
                          <option key={d} value={d}>
                            Day {d}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                <h2 className="font-editorial mt-2 text-2xl font-bold text-white">
                  A few good starting points
                </h2>
                <p className="mt-1 text-xs text-[#d8e3e2]/75">
                  Matched to {selectedDestinations.join(" + ")} and your pace.
                </p>

                <div className="mt-4 space-y-2.5">
                  {catalog.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5 text-[#0c0f12]"
                    >
                      <div>
                        <p className="text-xs font-extrabold text-[#0c0f12]">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#46636c]">
                          {item.destination} • ${item.basePriceUsd} /{" "}
                          {item.pricingUnit}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleAddCatalogItem(item)}
                        className="shrink-0 rounded-full bg-[#f6ff52] px-4 py-1.5 text-xs font-extrabold text-[#0c0f12] hover:brightness-95"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-[11px] text-[#d8e3e2]/65">
                  Recommendations are ideas. Availability and prices are
                  checked before booking.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 3: ITINERARY OUTLINE + OPENSTREETMAP + 3 WAYS TO BOOK*/}
        {/* ========================================================= */}
        {step === 3 && (
          <div className="space-y-10">
            {model === "A" && <section className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="font-editorial text-2xl font-bold text-[#0c0f12]">Agency route and inquiry</h2>
              <p className="mt-2 text-xs text-[#46636c]">Every stop needs at least 3 nights. Priority 3 is most important to you.</p>
              <button type="button" disabled={saving || !draft} onClick={handleOptimizeRoute}
                className="mt-4 rounded-full bg-[#f6ff52] px-5 py-3 text-xs font-extrabold text-[#0c0f12] disabled:opacity-50">{saving ? "Working..." : "Optimize route with Haversine distance"}</button>
              {route && <>
                <p className="mt-4 text-sm font-bold text-[#123a4a]">{route.destinationsCsv} · {route.totalDistanceKm.toFixed(1)} km between stops</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">{route.days.map((day) =>
                  <p key={day.dayNumber} className="rounded-xl bg-[#d8e3e2]/40 p-3 text-xs text-[#123a4a]">{day.summary}</p>)}</div>
                <div className="mt-5"><SriLankaRouteMap destinationsCsv={route.destinationsCsv} showRoute heightClass="h-[360px]" /></div>
                <label className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#123a4a]">
                  <input type="checkbox" checked={hotelHelp} onChange={(e) => setHotelHelp(e.target.checked)} />
                  Get help from the travel agency to check hotels
                </label>
                <p className="mt-2 text-xs text-[#46636c]">You can add a hotel from the day cards below, or ask the agency to check options.</p>
                <button type="button" disabled={saving || inquirySubmitted} onClick={handleSubmitInquiry}
                  className="mt-4 rounded-full bg-[#0c0f12] px-5 py-3 text-xs font-extrabold text-[#f6ff52] disabled:opacity-50">
                  {inquirySubmitted ? "Inquiry submitted" : "Submit route inquiry to agency and operations"}
                </button>
              </>}
            </section>}
            {model === "B" && <section className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="font-editorial text-2xl font-bold text-[#0c0f12]">Recommended hotels by star tier</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">{([3, 5] as const).map((stars) => <div key={stars} className="rounded-2xl border border-[#123a4a]/15 bg-[#d8e3e2]/30 p-4">
                <h3 className="text-base font-extrabold text-[#0c0f12]">{stars}-Star Hotels</h3>
                <div className="mt-3 space-y-2">{catalog.filter((item) => item.category === "Stay" && item.starRating === stars && selectedDestinations.includes(item.destination)).map((hotel) =>
                  <div key={hotel.id} className="rounded-xl bg-white p-3"><p className="text-xs font-bold">{hotel.title}</p><p className="text-xs text-[#46636c]">{hotel.destination} · ${hotel.basePriceUsd} / {hotel.pricingUnit}</p>
                    <button type="button" disabled={saving} onClick={() => handleAddCatalogItem(hotel, 1)} className="mt-2 rounded-full bg-[#f6ff52] px-3 py-2 text-xs font-extrabold disabled:opacity-50">Save to Cart</button></div>)}
                  {!catalog.some((item) => item.category === "Stay" && item.starRating === stars && selectedDestinations.includes(item.destination)) && <p className="text-xs text-[#46636c]">No {stars}-star hotel listed for these destinations yet.</p>}
                </div>
              </div>)}</div>
            </section>}
            {(model === "B" || route) && <section className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold tracking-widest text-[#123a4a] uppercase">{model === "A" ? "Agency guided route" : "Model B · Complete travel itinerary"}</p>
                  <h2 className="font-editorial mt-2 text-3xl font-bold text-[#0c0f12]">Your day-by-day route</h2>
                  <p className="mt-2 text-xs text-[#46636c]">Choose bookable stays, meals, experiences and transport for each destination. Prices and availability are checked in the basket.</p>
                </div>
                <Link href="/plan/summary" className="rounded-full border border-[#123a4a]/20 px-5 py-2.5 text-xs font-extrabold text-[#0c0f12]">View saved trip summary →</Link>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {itineraryDays.map(({ day, destination, stay, meal, activity, transport }) => (
                  <article key={day} className="rounded-2xl border border-[#123a4a]/15 bg-[#d8e3e2]/30 p-5">
                    <h3 className="font-editorial text-xl font-bold text-[#0c0f12]">Day {day} · {destination}</h3>
                    <p className="mt-1 text-xs text-[#46636c]">Destination day {day} of {plannedNights}</p>
                    {model === "A" && route?.days[day - 1] && <p className="mt-2 text-xs font-semibold text-[#123a4a]">Suggested: {route.days[day - 1].activities.join(", ")}</p>}
                    <div className="mt-4 space-y-3">
                      {([ ["Stay", stay], ["Meal", meal], ["Activity", activity], ["Transport", transport] ] as const).map(([label, listing]) => (
                        <div key={label} className="rounded-xl bg-white p-3">
                          <p className="text-[10px] font-extrabold tracking-wider text-[#123a4a] uppercase">{label}</p>
                          {listing ? <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                            <div><p className="text-xs font-bold text-[#0c0f12]">{listing.title}</p><p className="text-[11px] text-[#46636c]">{listing.destination} · ${listing.basePriceUsd} / {listing.pricingUnit}</p></div>
                            <button type="button" disabled={saving} onClick={() => handleAddCatalogItem(listing, day)} className="rounded-full bg-[#f6ff52] px-3 py-2 text-[11px] font-extrabold text-[#0c0f12] disabled:opacity-50">Add to Trip Basket / Book Location</button>
                          </div> : <p className="mt-1 text-xs text-[#46636c]">No bookable {label.toLowerCase()} listed in {destination} yet.</p>}
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Left: Itinerary / OpenStreetMap Toggle Card */}
              <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#123a4a]/10 pb-5">
                  <div>
                    <span className="text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                      Your Trip Draft
                    </span>
                    <h2 className="font-editorial mt-1 text-2xl font-bold text-[#0c0f12]">
                      {draft?.destinationsCsv ?? destinationsCsv} |{" "}
                      {draft?.nights ?? nights} nights
                    </h2>
                    <p className="mt-1 text-xs text-[#46636c]">
                      {draft?.adults ?? adults} adults • {budgetTier} stay •{" "}
                      {pace} pace
                    </p>
                  </div>

                  {/* Itinerary vs OpenStreetMap Toggle */}
                  <div className="flex items-center gap-2 rounded-full bg-[#d8e3e2]/60 p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode("itinerary")}
                      className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                        viewMode === "itinerary"
                          ? "bg-[#0c0f12] text-[#f6ff52]"
                          : "text-[#123a4a]"
                      }`}
                    >
                      Itinerary
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("map")}
                      className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                        viewMode === "map"
                          ? "bg-[#0c0f12] text-[#f6ff52]"
                          : "text-[#123a4a]"
                      }`}
                    >
                      Map view (OSM)
                    </button>
                  </div>
                </div>

                {/* VIEW A: DAY-BY-DAY ITINERARY */}
                {viewMode === "itinerary" && (
                  <div className="mt-6 space-y-3">
                    {!draft || draft.items.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#123a4a]/25 p-8 text-center">
                        <p className="text-sm font-bold text-[#0c0f12]">
                          No experiences added to your itinerary yet
                        </p>
                        <p className="mt-1 text-xs text-[#46636c]">
                          Pick stays, scenic train seats, or safaris from the
                          Sri Lanka catalog.
                        </p>
                        <Link
                          href="/explore"
                          className="mt-4 inline-block rounded-full bg-[#0c0f12] px-5 py-2.5 text-xs font-bold text-[#f6ff52]"
                        >
                          Explore stays & experiences →
                        </Link>
                      </div>
                    ) : (
                      draft.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#123a4a]/10 p-4"
                        >
                          <div className="flex items-start gap-3.5">
                            <span className="rounded-full bg-[#f6ff52] px-3 py-1 text-[11px] font-extrabold text-[#0c0f12]">
                              DAY {item.dayNumber}
                            </span>
                            <div>
                              <h3 className="text-sm font-bold text-[#0c0f12]">
                                {item.title}
                              </h3>
                              <p className="text-xs text-[#46636c]">
                                {item.destination} • {item.serviceDate} • Qty{" "}
                                {item.quantity}
                              </p>
                              <p className="mt-1 text-[11px] text-[#123a4a]/75">
                                {item.policySnapshot}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <StatusBadge status={item.supplierStatus} />
                            <span className="text-sm font-extrabold text-[#0c0f12]">
                              ${item.lineTotalUsd.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleRemoveItem(item.id)}
                              className="text-xs font-semibold text-red-700 hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))
                    )}

                    <div className="pt-3">
                      <Link
                        href="/explore"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#123a4a]/20 px-4 py-2 text-xs font-bold text-[#0c0f12] hover:bg-[#d8e3e2]/40"
                      >
                        + Add a stay, meal, activity or transfer
                      </Link>
                    </div>
                  </div>
                )}

                {/* VIEW B: ROUTE OVERVIEW · SRI LANKA OPENSTREETMAP */}
                {viewMode === "map" && (
                  <div className="mt-6">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-bold text-[#0c0f12]">
                        Route overview • Sri Lanka Tourism OpenStreetMap
                      </p>
                      <span className="rounded-full bg-[#b6fce1] px-3 py-0.5 text-[11px] font-extrabold text-[#0c0f12]">
                        {selectedDestinations.length} stops
                      </span>
                    </div>
                    <SriLankaRouteMap
                      destinationsCsv={route?.destinationsCsv ?? draft?.destinationsCsv ?? destinationsCsv}
                      showRoute={model === "A" ? Boolean(route) : true}
                      selectedHotels={draft?.items.filter((item) => item.category === "Stay").map((item) => ({ name: item.title, destination: item.destination }))}
                      vehicle={selectedTransport ? {
                        type: selectedTransport.vehicleType || selectedTransport.title,
                        capacity: selectedTransport.vehicleCapacity ?? draft?.adults ?? 1,
                        driverName: selectedTransport.driverName || "Awaiting supplier assignment",
                        status: selectedTransport.driverStatus || "Pending assignment",
                      } : undefined}
                      heightClass="h-[380px]"
                    />
                  </div>
                )}
              </div>

              {/* Right: Sticky Dark Trip Summary */}
              <div className="lg:col-span-4">
                <div className="sticky top-20 rounded-3xl bg-[#0c0f12] p-6 text-white shadow-lg">
                  <span className="text-[11px] font-bold tracking-widest text-[#b6fce1] uppercase">
                    Trip Summary
                  </span>
                  <h3 className="font-editorial mt-2 text-2xl font-bold text-white">
                    A clear estimate
                  </h3>
                  <p className="mt-1 text-xs text-[#d8e3e2]/75">
                    {draft?.destinationsCsv ?? destinationsCsv} •{" "}
                    {draft?.adults ?? adults} travellers
                  </p>

                  <div className="mt-5 border-y border-white/10 py-4">
                    <p className="text-xs text-[#d8e3e2]/70">
                      Selected items estimate
                    </p>
                    <p className="font-editorial mt-1 text-4xl font-bold text-[#f6ff52]">
                      ${(draft?.estimatedTotalUsd ?? 0).toFixed(2)}
                    </p>
                    <p className="mt-2 text-[11px] text-[#d8e3e2]/65">
                      Estimate only. Supplier availability, taxes, fees and item
                      cancellation rules are reviewed before payment.
                    </p>
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => router.push("/basket")}
                      className="w-full rounded-full bg-[#f6ff52] py-3.5 text-xs font-extrabold text-[#0c0f12] transition hover:brightness-95"
                    >
                      Review trip total & checkout →
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="w-full rounded-full border border-white/20 py-3 text-xs font-bold text-white hover:bg-white/10"
                    >
                      Edit interests & add items
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================================= */}
            <section className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="font-editorial text-3xl font-bold text-[#0c0f12]">Choose how to continue</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className={`rounded-2xl border p-6 ${model === "A" ? "border-[#0c0f12] bg-[#b6fce1]/30" : "border-[#123a4a]/15"}`}>
                  <h3 className="font-editorial text-xl font-bold">Model A · Sri Lankan Travel Agency</h3>
                  <p className="mt-2 text-xs text-[#123a4a]">Plan with a verified agency using your interests and route.</p>
                  <Link href="/agencies" className="mt-5 inline-block rounded-full bg-[#0c0f12] px-5 py-2.5 text-xs font-extrabold text-[#f6ff52]">Choose an agency →</Link>
                </div>
                <div className={`rounded-2xl border p-6 ${model === "B" ? "border-[#0c0f12] bg-[#b6fce1]/30" : "border-[#123a4a]/15"}`}>
                  <h3 className="font-editorial text-xl font-bold">Model B · Lanka Trip Studio</h3>
                  <p className="mt-2 text-xs text-[#123a4a]">Book each stop from your complete day-by-day route.</p>
                  <button type="button" onClick={() => router.push("/basket")} className="mt-5 rounded-full bg-[#f6ff52] px-5 py-2.5 text-xs font-extrabold text-[#0c0f12]">Review Trip Basket →</button>
                </div>
              </div>
              <p className="mt-5 text-xs text-[#46636c]">Only need one hotel, restaurant or venue? <Link href="/explore?model=C" className="font-bold underline">Book a location directly</Link>.</p>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

export default function TripPlannerPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-12">
          <p className="text-sm text-[#46636c]">Loading Trip Planner...</p>
        </main>
      }
    >
      <TripPlannerContent />
    </Suspense>
  );
}
