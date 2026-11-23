"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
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

const DESTINATION_OPTIONS = ["Sigiriya", "Kandy", "Ella", "Yala", "Galle", "Colombo"];

export default function TripPlannerPage() {
  const { user } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [catalog, setCatalog] = useState<ListingSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1 Form State
  const [leadFullName, setLeadFullName] = useState("");
  const [leadEmail, setLeadEmail] = useState(user?.email ?? "");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadCountry, setLeadCountry] = useState("United Kingdom");
  const [selectedDestinations, setSelectedDestinations] = useState<string[]>([
    "Sigiriya",
    "Ella",
    "Galle",
  ]);
  const [startDate, setStartDate] = useState("");
  const [nights, setNights] = useState(5);
  const [datesFlexible, setDatesFlexible] = useState(true);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [pace, setPace] = useState("Balanced");
  const [selectedPath, setSelectedPath] = useState("SelfService");

  // Step 2 Item Selection State
  const [selectedDay, setSelectedDay] = useState(1);
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  useEffect(() => {
    if (user?.email && !leadEmail) {
      setLeadEmail(user.email);
    }
  }, [user, leadEmail]);

  useEffect(() => {
    async function init() {
      try {
        const listings = await fetchListings();
        setCatalog(listings);

        const existingDraftId = localStorage.getItem(GUEST_DRAFT_KEY);
        if (existingDraftId) {
          const existingDraft = await fetchTripDraft(existingDraftId);
          if (existingDraft) {
            setDraft(existingDraft);
            setStep(2);
          } else {
            localStorage.removeItem(GUEST_DRAFT_KEY);
          }
        }
      } catch {
        // Ignore initial load errors
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const toggleDestination = (dest: string) => {
    setSelectedDestinations((prev) =>
      prev.includes(dest) ? prev.filter((d) => d !== dest) : [...prev, dest]
    );
  };

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await createTripDraft({
        leadFullName,
        leadEmail,
        leadPhone,
        leadCountry,
        destinationsCsv:
          selectedDestinations.length > 0
            ? selectedDestinations.join(", ")
            : "Sri Lanka",
        startDate: startDate || null,
        nights,
        datesFlexible,
        adults,
        children,
        pace,
        selectedPath,
      });
      setDraft(created);
      setStep(2);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not save draft.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddItem = async (listingId: string) => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await addItineraryItem(
        draft.id,
        listingId,
        selectedDay,
        selectedQuantity
      );
      setDraft(updated);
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

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading your Trip Planner...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#f6ff52] px-3 py-1 text-xs font-bold text-[#0c0f12]">
            {draft ? `Draft ${draft.referenceCode}` : "Guest-First Trip Builder"}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-[#0c0f12]">
            Plan Your Sri Lanka Itinerary
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {[
            { num: 1, label: "1. Trip Basics" },
            { num: 2, label: "2. Day Builder" },
            { num: 3, label: "3. Review & Quote" },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              disabled={s.num > 1 && !draft}
              onClick={() => setStep(s.num as 1 | 2 | 3)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                step === s.num
                  ? "bg-[#0c0f12] text-[#f6ff52]"
                  : "bg-white text-[#123a4a] border border-[#123a4a]/15 disabled:opacity-40"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* STEP 1: TRIP BASICS & GUEST LEAD CAPTURE */}
      {step === 1 && (
        <form
          onSubmit={handleCreateDraft}
          className="mt-8 rounded-2xl border border-[#123a4a]/10 bg-white p-8 shadow-sm"
        >
          <h2 className="text-xl font-bold text-[#0c0f12]">
            Step 1: Travel Dates, Group & Contact Details
          </h2>
          <p className="mt-1 text-sm text-[#46636c]">
            No login required yet—we generate a reference code (`TL-XXXXX`) so you
            can build your route and link it to an account later.
          </p>

          <div className="mt-6">
            <label className="block text-sm font-semibold text-[#123a4a]">
              Destinations you want to visit
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {DESTINATION_OPTIONS.map((dest) => {
                const active = selectedDestinations.includes(dest);
                return (
                  <button
                    key={dest}
                    type="button"
                    onClick={() => toggleDestination(dest)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#0c0f12] text-[#b6fce1]"
                        : "bg-[#d8e3e2]/60 text-[#123a4a] hover:bg-[#b6fce1]"
                    }`}
                  >
                    {active ? `✓ ${dest}` : `+ ${dest}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-[#123a4a]">
                Arrival Date (optional)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#123a4a]">
                Number of Nights
              </label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={nights}
                onChange={(e) => setNights(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#123a4a]">
                Travel Pace
              </label>
              <select
                value={pace}
                onChange={(e) => setPace(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12]"
              >
                <option value="Relaxed">Relaxed (1–2 activities/day)</option>
                <option value="Balanced">Balanced</option>
                <option value="Full days">Full days</option>
              </select>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-[#123a4a]">
                Adults
              </label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={adults}
                onChange={(e) => setAdults(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#123a4a]">
                Children
              </label>
              <input
                type="number"
                min={0}
                max={15}
                value={children}
                onChange={(e) => setChildren(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#123a4a]">
                Planning Mode
              </label>
              <select
                value={selectedPath}
                onChange={(e) => setSelectedPath(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12]"
              >
                <option value="SelfService">Self-Service Builder</option>
                <option value="InHousePlanner">With In-House Lanka Trip Planner</option>
                <option value="PartnerAgency">Via Partner Travel Agency</option>
              </select>
            </div>
          </div>

          <div className="mt-6 border-t border-[#123a4a]/10 pt-6">
            <h3 className="text-sm font-bold text-[#0c0f12]">Lead Traveler Details</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-[#123a4a]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={leadFullName}
                  onChange={(e) => setLeadFullName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#123a4a]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#123a4a]">
                  WhatsApp / Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  placeholder="+44 7700 900077"
                  className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#123a4a]">
                  Country of Residence
                </label>
                <input
                  type="text"
                  required
                  value={leadCountry}
                  onChange={(e) => setLeadCountry(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>
            </div>

            <label className="mt-4 inline-flex items-center gap-2 text-xs text-[#46636c]">
              <input
                type="checkbox"
                checked={datesFlexible}
                onChange={(e) => setDatesFlexible(e.target.checked)}
              />
              My travel dates are flexible (+/- 3 days)
            </label>
          </div>

          <div className="mt-8 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#0c0f12] px-6 py-3 text-sm font-bold text-[#f6ff52] transition hover:bg-[#123a4a] disabled:opacity-60"
            >
              {saving ? "Creating Draft..." : "Continue to Day Builder →"}
            </button>
          </div>
        </form>
      )}

      {/* STEP 2: DAY-BY-DAY ITINERARY BUILDER */}
      {step === 2 && draft && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Catalog Picker */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#123a4a]/10 bg-white p-4">
              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-[#123a4a]">
                  Assign to Day:
                </label>
                <select
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(Number(e.target.value))}
                  className="rounded-lg border border-[#46636c]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#0c0f12]"
                >
                  {Array.from({ length: draft.nights + 1 }, (_, idx) => idx + 1).map(
                    (day) => (
                      <option key={day} value={day}>
                        Day {day}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-[#123a4a]">
                  Units (Guests / Nights):
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={selectedQuantity}
                  onChange={(e) => setSelectedQuantity(Number(e.target.value))}
                  className="w-16 rounded-lg border border-[#46636c]/30 px-2.5 py-1.5 text-xs font-semibold text-[#0c0f12]"
                />
              </div>
            </div>

            {catalog.map((listing) => (
              <div
                key={listing.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#123a4a]/10 bg-white p-5 shadow-sm"
              >
                <div className="max-w-md">
                  <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-[11px] font-bold text-[#0c0f12]">
                    {listing.destination} • {listing.category}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-[#0c0f12]">
                    {listing.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#46636c]">
                    ${listing.basePriceUsd.toFixed(2)} / {listing.pricingUnit} •{" "}
                    {listing.supplierName}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleAddItem(listing.id)}
                  className="rounded-xl bg-[#0c0f12] px-4 py-2 text-xs font-bold text-[#f6ff52] transition hover:bg-[#123a4a] disabled:opacity-50"
                >
                  + Add to Day {selectedDay}
                </button>
              </div>
            ))}
          </div>

          {/* Right: Live Itinerary Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 rounded-2xl border border-[#123a4a]/15 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#0c0f12]">
                    {draft.destinationsCsv}
                  </h2>
                  <p className="text-xs text-[#46636c]">
                    {draft.nights} Nights • {draft.adults} Adults
                    {draft.children > 0 ? `, ${draft.children} Children` : ""}
                  </p>
                </div>
                <StatusBadge status={draft.status} />
              </div>

              <div className="mt-5 space-y-3 border-t border-[#123a4a]/10 pt-4">
                {draft.items.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#46636c]">
                    No experiences added yet. Pick items from the left to build
                    each day.
                  </p>
                ) : (
                  draft.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-xl bg-[#d8e3e2]/40 p-3"
                    >
                      <div>
                        <span className="text-[11px] font-bold uppercase text-[#123a4a]">
                          Day {item.dayNumber} ({item.serviceDate})
                        </span>
                        <p className="text-xs font-bold text-[#0c0f12]">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#46636c]">
                          {item.quantity} × ${item.unitPriceUsd.toFixed(2)} ={" "}
                          <strong className="text-[#0c0f12]">
                            ${item.lineTotalUsd.toFixed(2)}
                          </strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-xs font-semibold text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-6 border-t border-[#123a4a]/10 pt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#46636c]">
                    Estimated Subtotal
                  </span>
                  <span className="text-xl font-extrabold text-[#0c0f12]">
                    ${draft.estimatedTotalUsd.toFixed(2)} USD
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="mt-4 w-full rounded-xl bg-[#f6ff52] px-4 py-3 text-sm font-bold text-[#0c0f12] transition hover:brightness-95"
                >
                  Review Itinerary Summary →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: REVIEW & ACCOUNT CLAIM */}
      {step === 3 && draft && (
        <div className="mt-8 rounded-2xl border border-[#123a4a]/10 bg-white p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#123a4a]/10 pb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#46636c]">
                Itinerary Reference
              </span>
              <h2 className="text-2xl font-extrabold text-[#0c0f12]">
                {draft.referenceCode} — {draft.destinationsCsv}
              </h2>
              <p className="mt-1 text-sm text-[#46636c]">
                Prepared for {draft.leadFullName} ({draft.leadEmail}) •{" "}
                {draft.nights} Nights • {draft.pace} Pace
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#46636c]">Estimated Trip Total</p>
              <p className="text-2xl font-extrabold text-[#0c0f12]">
                ${draft.estimatedTotalUsd.toFixed(2)} USD
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {draft.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#123a4a]/10 p-4"
              >
                <div>
                  <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-xs font-bold text-[#0c0f12]">
                    Day {item.dayNumber} • {item.serviceDate}
                  </span>
                  <h3 className="mt-1.5 text-sm font-bold text-[#0c0f12]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#46636c]">{item.policySnapshot}</p>
                </div>
                <div className="text-right">
                  <StatusBadge status={item.supplierStatus} />
                  <p className="mt-1 text-sm font-bold text-[#0c0f12]">
                    ${item.lineTotalUsd.toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Guest vs Authenticated Callout */}
          {!user ? (
            <div className="mt-8 rounded-2xl bg-[#0c0f12] p-6 text-[#d8e3e2]">
              <h3 className="text-lg font-bold text-white">
                Save & lock in draft {draft.referenceCode}
              </h3>
              <p className="mt-1 text-sm text-[#d8e3e2]/80">
                Create a free Traveler account or sign in—your draft{" "}
                <strong className="text-[#b6fce1]">{draft.referenceCode}</strong>{" "}
                will automatically attach to your profile for live supplier
                quotes and checkout.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="rounded-xl bg-[#f6ff52] px-5 py-2.5 text-xs font-bold text-[#0c0f12]"
                >
                  Create Account & Claim Draft
                </Link>
                <Link
                  href="/login"
                  className="rounded-xl border border-[#d8e3e2]/30 px-5 py-2.5 text-xs font-bold text-white"
                >
                  Sign In to Claim Draft
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#b6fce1]/40 p-6">
              <div>
                <p className="text-sm font-bold text-[#0c0f12]">
                  Linked to {user.email}
                </p>
                <p className="text-xs text-[#123a4a]">
                  Your itinerary is saved and ready for quote generation and checkout.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-xl border border-[#0c0f12]/20 bg-white px-5 py-2.5 text-xs font-bold text-[#0c0f12]"
                >
                  ← Edit Day Items
                </button>
                <Link
                  href="/basket"
                  className="rounded-xl bg-[#0c0f12] px-5 py-2.5 text-xs font-bold text-[#f6ff52]"
                >
                  Proceed to Checkout →
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}