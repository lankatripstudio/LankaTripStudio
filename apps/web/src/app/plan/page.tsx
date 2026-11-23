"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";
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

const CALL_SLOTS = ["09:30", "11:00", "13:30", "14:00", "15:30", "16:00"];

function TripPlannerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [viewMode, setViewMode] = useState<"itinerary" | "map">("itinerary");
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [catalog, setCatalog] = useState<ListingSummary[]>([]);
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
  const [nights, setNights] = useState(6);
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

  // Step 3: 3 Ways to Book (Planner Call / Agency Modal State)
  const [supportModal, setSupportModal] = useState<"planner" | "agency" | null>(
    searchParams.get("path") === "Planner" ? "planner" : null
  );
  const [selectedSlot, setSelectedSlot] = useState("11:00");
  const [agencyNote, setAgencyNote] = useState("");

  useEffect(() => {
    async function init() {
      try {
        const [listings, existingId] = await Promise.all([
          fetchListings(),
          Promise.resolve(localStorage.getItem(GUEST_DRAFT_KEY)),
        ]);
        setCatalog(listings);

        if (existingId) {
          const loaded = await fetchTripDraft(existingId);
          if (loaded) {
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
          } else {
            localStorage.removeItem(GUEST_DRAFT_KEY);
          }
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Could not load trip planner.");
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const toggleDestination = (place: string) => {
    setSelectedDestinations((prev) =>
      prev.includes(place)
        ? prev.length > 1
          ? prev.filter((p) => p !== place)
          : prev
        : [...prev, place]
    );
  };

  const toggleInterest = (tag: string) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((i) => i !== tag) : [...prev, tag]
    );
  };

  const destinationsCsv = selectedDestinations.join(", ");

  const handleSaveBasicsAndContinue = async (e: React.FormEvent) => {
    e.preventDefault();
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
          nights,
          datesFlexible: !startDate,
          adults,
          children,
          pace,
          interestsJson: JSON.stringify(interests),
          specialRequests: specialNotes || undefined,
          selectedPath: "SelfService",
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

  const handleAddCatalogItem = async (listing: ListingSummary) => {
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
          nights,
          datesFlexible: !startDate,
          adults,
          children,
          pace,
          interestsJson: JSON.stringify(interests),
          specialRequests: specialNotes || undefined,
          selectedPath: "SelfService",
        });
        localStorage.setItem(GUEST_DRAFT_KEY, currentDraft.id);
      }

      const baseDate = startDate ? new Date(startDate) : new Date();
      baseDate.setDate(baseDate.getDate() + (selectedDay - 1));
      const serviceDate = baseDate.toISOString().split("T")[0];

      const qty =
        listing.pricingUnit === "person"
          ? Math.max(1, adults + children)
          : listing.pricingUnit === "night"
          ? Math.min(2, nights)
          : 1;

      const updated = await addItineraryItem(
        currentDraft.id,
        listing.id,
        selectedDay,
        qty,
        serviceDate
      );

      setDraft(updated);
      setToast(`Added "${listing.title}" to Day ${selectedDay}.`);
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
                  {DESTINATION_CHIPS.map((place) => {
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
                    How Long (Nights)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={nights}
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
                      {Array.from({ length: Math.max(1, nights) }, (_, i) => i + 1).map(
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
                      destinationsCsv={draft?.destinationsCsv ?? destinationsCsv}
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
            {/* 07 / THREE WAYS TO BOOK (SELF-SERVICE / PLANNER / AGENCY) */}
            {/* ========================================================= */}
            <section className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
              <span className="inline-block rounded-full bg-[#b6fce1] px-3 py-1 text-[11px] font-extrabold text-[#0c0f12]">
                Your plan is ready to move forward
              </span>
              <h2 className="font-editorial mt-2 text-3xl font-bold text-[#0c0f12]">
                How would you like to travel?
              </h2>
              <p className="mt-1 text-xs text-[#46636c]">
                Your dates, budget and itinerary stay with you whichever path you
                choose.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
                {/* Option 01: Self-Service */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#123a4a]/15 p-6">
                  <div>
                    <span className="text-[10px] font-extrabold tracking-widest text-[#46636c] uppercase">
                      Option 01 • Self Service
                    </span>
                    <h3 className="font-editorial mt-2 text-xl font-bold text-[#0c0f12]">
                      I’ll plan it myself.
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#46636c]">
                      Browse, compare and book stays, meals, activities and
                      transport directly in one trip basket.
                    </p>
                    <ul className="mt-4 space-y-1.5 text-xs text-[#123a4a]">
                      <li>✓ See each supplier’s price and policy</li>
                      <li>✓ Keep one trip basket and one total</li>
                      <li>✓ Pay securely; get vouchers after confirmation</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => router.push("/basket")}
                    className="mt-6 w-full rounded-full bg-[#f6ff52] py-3 text-xs font-extrabold text-[#0c0f12]"
                  >
                    Continue to booking →
                  </button>
                </div>

                {/* Option 02: Our Trip Planner */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#123a4a]/15 p-6">
                  <div>
                    <span className="text-[10px] font-extrabold tracking-widest text-[#46636c] uppercase">
                      Option 02 • Our Trip Planner
                    </span>
                    <h3 className="font-editorial mt-2 text-xl font-bold text-[#0c0f12]">
                      Plan it with us.
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#46636c]">
                      Meet a local Sri Lanka planner online for a free
                      15-minute call. Shape the route together and confirm
                      suppliers.
                    </p>
                    <ul className="mt-4 space-y-1.5 text-xs text-[#123a4a]">
                      <li>✓ Free 15-minute consultation</li>
                      <li>✓ Live itinerary and basket building</li>
                      <li>✓ Supplier checks before your quote</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSupportModal("planner")}
                    className="mt-6 w-full rounded-full border border-[#0c0f12] bg-white py-3 text-xs font-extrabold text-[#0c0f12] hover:bg-[#0c0f12] hover:text-white"
                  >
                    Choose a call time
                  </button>
                </div>

                {/* Option 03: Verified Agency */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#123a4a]/15 p-6">
                  <div>
                    <span className="text-[10px] font-extrabold tracking-widest text-[#46636c] uppercase">
                      Option 03 • Verified Agency
                    </span>
                    <h3 className="font-editorial mt-2 text-xl font-bold text-[#0c0f12]">
                      Have a local agency manage it.
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#46636c]">
                      A verified SLTDA partner plans and runs your trip,
                      including private chauffeur-guide options.
                    </p>
                    <ul className="mt-4 space-y-1.5 text-xs text-[#123a4a]">
                      <li>✓ Matched to your region and travel style</li>
                      <li>✓ Online meeting with the agency</li>
                      <li>✓ Pay the disclosed deposit on platform</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSupportModal("agency")}
                    className="mt-6 w-full rounded-full border border-[#0c0f12] bg-white py-3 text-xs font-extrabold text-[#0c0f12] hover:bg-[#0c0f12] hover:text-white"
                  >
                    Request an agency
                  </button>
                </div>
              </div>

              {/* Inline Planner Call / Agency Request Panel */}
              {supportModal === "planner" && (
                <div className="mt-6 rounded-2xl bg-[#0c0f12] p-6 text-white">
                  <div className="flex items-center justify-between">
                    <h4 className="font-editorial text-xl font-bold text-[#f6ff52]">
                      Book your free 15-min planning call (Sri Lanka UTC+5:30)
                    </h4>
                    <button
                      type="button"
                      onClick={() => setSupportModal(null)}
                      className="text-xs text-[#d8e3e2]/70 hover:text-white"
                    >
                      Close ✕
                    </button>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {CALL_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-full px-4 py-2 text-xs font-bold ${
                          selectedSlot === slot
                            ? "bg-[#f6ff52] text-[#0c0f12]"
                            : "bg-[#1c242b] text-[#d8e3e2]"
                        }`}
                      >
                        {slot} UTC+5:30
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setToast(
                        `Free 15-min planner call confirmed for ${selectedSlot} UTC+5:30. Your draft ${
                          draft?.referenceCode ?? ""
                        } is queued for our planner team.`
                      );
                      setSupportModal(null);
                    }}
                    className="mt-4 rounded-full bg-[#b6fce1] px-6 py-2.5 text-xs font-extrabold text-[#0c0f12]"
                  >
                    Confirm free call
                  </button>
                </div>
              )}

              {supportModal === "agency" && (
                <div className="mt-6 rounded-2xl bg-[#0c0f12] p-6 text-white">
                  <div className="flex items-center justify-between">
                    <h4 className="font-editorial text-xl font-bold text-[#f6ff52]">
                      Request a verified SLTDA partner agency
                    </h4>
                    <button
                      type="button"
                      onClick={() => setSupportModal(null)}
                      className="text-xs text-[#d8e3e2]/70 hover:text-white"
                    >
                      Close ✕
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={agencyNote}
                    onChange={(e) => setAgencyNote(e.target.value)}
                    placeholder="Private driver + guide, family-friendly pace, boutique stays..."
                    className="mt-3 w-full rounded-xl bg-[#1c242b] p-3 text-xs text-white placeholder-[#d8e3e2]/50"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setToast(
                        `Agency match request submitted for ${
                          draft?.referenceCode ?? "your trip"
                        }. A verified Sri Lanka partner agency will send a quote.`
                      );
                      setSupportModal(null);
                    }}
                    className="mt-3 rounded-full bg-[#b6fce1] px-6 py-2.5 text-xs font-extrabold text-[#0c0f12]"
                  >
                    Send agency request →
                  </button>
                </div>
              )}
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
