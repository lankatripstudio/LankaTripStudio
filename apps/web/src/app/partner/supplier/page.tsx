"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import {
  createPartnerListing,
  fetchAvailabilityRequests,
  fetchPartnerListings,
  fetchSupplierProfile,
  PartnerListing,
  respondToAvailability,
  SupplierAvailabilityRequest,
  SupplierProfile,
  upsertSupplierProfile,
} from "@/lib/partnerApi";

const CATEGORIES = [
  "Stay",
  "Activity",
  "CarRental",
  "Restaurant",
  "LocalTransport",
  "ShowOrEvent",
  "ClubOrPub",
];

export default function SupplierWorkspacePage() {
  const { user, isLoading: authLoading } = useAuth();
  const [tab, setTab] = useState<"requests" | "listings" | "profile">("requests");
  const [profile, setProfile] = useState<SupplierProfile | null>(null);
  const [listings, setListings] = useState<PartnerListing[]>([]);
  const [requests, setRequests] = useState<SupplierAvailabilityRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Profile Form State
  const [businessName, setBusinessName] = useState("");
  const [primaryCategory, setPrimaryCategory] = useState("Activity");
  const [cityDistrict, setCityDistrict] = useState("Colombo");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("+94 ");
  const [sltdaLicenseNumber, setSltdaLicenseNumber] = useState("");
  const [licenseExpiryDate, setLicenseExpiryDate] = useState("");
  const [bankAccountMasked, setBankAccountMasked] = useState("");

  // New Listing Form State
  const [title, setTitle] = useState("");
  const [listingCategory, setListingCategory] = useState("Activity");
  const [destination, setDestination] = useState("Sigiriya");
  const [starRating, setStarRating] = useState(5);
  const [basePriceUsd, setBasePriceUsd] = useState(75);
  const [pricingUnit, setPricingUnit] = useState("person");
  const [requiresManualCheck, setRequiresManualCheck] = useState(true);
  const [allowsDeposit, setAllowsDeposit] = useState(true);
  const [cancellationPolicyText, setCancellationPolicyText] = useState(
    "Free cancellation up to 48 hours prior to service."
  );

  // Per-item confirmed price inputs
  const [priceOverrides, setPriceOverrides] = useState<Record<string, string>>({});

  const isAuthorized =
    user?.roles.includes("Supplier") || user?.roles.includes("Admin");

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthorized) {
      setLoading(false);
      return;
    }

    async function loadAll() {
      try {
        const [prof, list, reqs] = await Promise.all([
          fetchSupplierProfile(),
          fetchPartnerListings(),
          fetchAvailabilityRequests(),
        ]);

        if (prof) {
          setProfile(prof);
          setBusinessName(prof.businessName);
          setPrimaryCategory(prof.primaryCategory);
          setCityDistrict(prof.cityDistrict);
          setContactEmail(prof.contactEmail);
          setContactPhone(prof.contactPhone);
          setSltdaLicenseNumber(prof.sltdaLicenseNumber ?? "");
          setLicenseExpiryDate(prof.licenseExpiryDate ?? "");
          setBankAccountMasked(prof.bankAccountMasked ?? "");
        } else {
          setContactEmail(user?.email ?? "");
          setTab("profile");
        }

        setListings(list);
        setRequests(reqs);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : "Failed to load supplier data."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAll();
  }, [authLoading, isAuthorized, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const saved = await upsertSupplierProfile({
        businessName,
        primaryCategory,
        cityDistrict,
        contactEmail,
        contactPhone,
        sltdaLicenseNumber: sltdaLicenseNumber || undefined,
        licenseExpiryDate: licenseExpiryDate || null,
        bankAccountMasked: bankAccountMasked || undefined,
      });
      setProfile(saved);
      setMessage(`Supplier profile ${saved.supplierCode} saved.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const created = await createPartnerListing({
        title,
        category: listingCategory,
        destination,
        starRating,
        basePriceUsd,
        pricingUnit,
        requiresManualCheck,
        allowsDeposit,
        cancellationPolicyText,
        freeCancellationDaysBefore: 2,
      });
      setListings((prev) => [created, ...prev]);
      setTitle("");
      setMessage(`Published "${created.title}" to the live Sri Lanka catalog.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not publish listing.");
    } finally {
      setSaving(false);
    }
  };

  const handleRespond = async (
    item: SupplierAvailabilityRequest,
    decision: "Confirmed" | "Declined" | "NeedsReplacement"
  ) => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const rawOverride = priceOverrides[item.itineraryItemId];
      const confirmedPrice = rawOverride
        ? Number(rawOverride)
        : item.estimatedPriceUsd;

      await respondToAvailability(
        item.itineraryItemId,
        decision,
        decision === "Confirmed" ? confirmedPrice : undefined
      );

      const refreshed = await fetchAvailabilityRequests();
      setRequests(refreshed);
      setMessage(
        `Updated ${item.tripReferenceCode} (${item.listingTitle}) to ${decision}.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading Supplier Workspace...</p>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="text-2xl font-bold text-[#0c0f12]">
            Supplier Role Required
          </h1>
          <p className="mt-2 text-sm text-[#46636c]">
            Sign in with a <strong>Supplier</strong> or <strong>Admin</strong>{" "}
            account to manage SLTDA onboarding, listings, and 4-hour SLA
            availability checks.
          </p>
          <Link
            href="/register"
            className="mt-6 inline-block rounded-xl bg-[#0c0f12] px-5 py-2.5 text-xs font-bold text-[#f6ff52]"
          >
            Register as a Supplier
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#f6ff52] px-3 py-1 text-xs font-bold text-[#0c0f12]">
              {profile ? profile.supplierCode : "New Supplier Onboarding"}
            </span>
            {profile && <StatusBadge status={profile.verificationStatus} />}
          </div>
          <h1 className="mt-2 text-3xl font-bold text-[#0c0f12]">
            {profile ? profile.businessName : "Supplier Partner Portal"}
          </h1>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2">
          {[
            { id: "requests", label: `4h SLA Queue (${requests.length})` },
            { id: "listings", label: `Listings (${listings.length})` },
            { id: "profile", label: "Business & SLTDA Profile" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as "requests" | "listings" | "profile")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? "bg-[#0c0f12] text-[#f6ff52]"
                  : "border border-[#123a4a]/15 bg-white text-[#123a4a]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <div className="mt-4 rounded-xl bg-[#0c0f12] px-4 py-3 text-sm text-[#b6fce1]">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* TAB 1: 4H SLA AVAILABILITY REQUESTS */}
      {tab === "requests" && (
        <div className="mt-8 space-y-4">
          {requests.length === 0 ? (
            <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-8 text-center">
              <p className="font-semibold text-[#0c0f12]">
                No availability checks in your queue right now.
              </p>
              <p className="mt-1 text-xs text-[#46636c]">
                When travelers or planners add your listings to an itinerary,
                they appear here for 4-hour SLA confirmation.
              </p>
            </div>
          ) : (
            requests.map((req) => (
              <div
                key={req.itineraryItemId}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#123a4a]/10 bg-white p-6 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-xs font-bold text-[#0c0f12]">
                      {req.tripReferenceCode}
                    </span>
                    <StatusBadge status={req.supplierStatus} />
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-[#0c0f12]">
                    {req.listingTitle}
                  </h2>
                  <p className="mt-1 text-xs text-[#46636c]">
                    Lead: {req.leadFullName} • {req.destination} • Date:{" "}
                    {req.serviceDate} • Qty: {req.quantity}
                  </p>
                  <p className="mt-1 text-xs text-[#123a4a]">
                    Estimated Rate: ${req.estimatedPriceUsd.toFixed(2)} USD
                    {req.confirmedPriceUsd
                      ? ` • Confirmed: $${req.confirmedPriceUsd.toFixed(2)} USD`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    placeholder={req.estimatedPriceUsd.toFixed(2)}
                    value={priceOverrides[req.itineraryItemId] ?? ""}
                    onChange={(e) =>
                      setPriceOverrides((prev) => ({
                        ...prev,
                        [req.itineraryItemId]: e.target.value,
                      }))
                    }
                    className="w-28 rounded-lg border border-[#46636c]/30 px-3 py-2 text-xs text-[#0c0f12]"
                    title="Confirmed USD unit rate"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRespond(req, "Confirmed")}
                    className="rounded-xl bg-[#0c0f12] px-4 py-2 text-xs font-bold text-[#f6ff52]"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRespond(req, "NeedsReplacement")}
                    className="rounded-xl border border-[#123a4a]/20 bg-[#d8e3e2]/50 px-3 py-2 text-xs font-bold text-[#123a4a]"
                  >
                    Alt Needed
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRespond(req, "Declined")}
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: MANAGE & PUBLISH LISTINGS */}
      {tab === "listings" && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleCreateListing}
            className="space-y-4 rounded-2xl border border-[#123a4a]/10 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="text-lg font-bold text-[#0c0f12]">
              Publish New Listing
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                Service Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Minneriya Elephant Gathering Jeep Safari"
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3 py-2 text-sm text-[#0c0f12]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Category
                </label>
                <select
                  value={listingCategory}
                  onChange={(e) => setListingCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3 py-2 text-sm text-[#0c0f12]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Destination
                </label>
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3 py-2 text-sm text-[#0c0f12]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Rate (USD)
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={basePriceUsd}
                  onChange={(e) => setBasePriceUsd(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3 py-2 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Unit
                </label>
                <select
                  value={pricingUnit}
                  onChange={(e) => setPricingUnit(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3 py-2 text-sm text-[#0c0f12]"
                >
                  <option value="person">person</option>
                  <option value="night">night</option>
                  <option value="trip">trip</option>
                  <option value="seats">seats</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Stars
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={starRating}
                  onChange={(e) => setStarRating(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3 py-2 text-sm text-[#0c0f12]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                Cancellation Policy
              </label>
              <input
                type="text"
                required
                value={cancellationPolicyText}
                onChange={(e) => setCancellationPolicyText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3 py-2 text-sm text-[#0c0f12]"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-[#123a4a]">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={requiresManualCheck}
                  onChange={(e) => setRequiresManualCheck(e.target.checked)}
                />
                4h manual availability check
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={allowsDeposit}
                  onChange={(e) => setAllowsDeposit(e.target.checked)}
                />
                Eligible for 25% deposit
              </label>
            </div>

            <button
              type="submit"
              disabled={saving || !profile}
              className="w-full rounded-xl bg-[#0c0f12] px-4 py-3 text-xs font-bold text-[#f6ff52] disabled:opacity-50"
            >
              {profile
                ? "Publish Listing"
                : "Save Business Profile First to Publish"}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {listings.length === 0 ? (
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-8 text-center">
                <p className="text-sm font-semibold text-[#0c0f12]">
                  No listings published under your supplier code yet.
                </p>
              </div>
            ) : (
              listings.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[#123a4a]/10 bg-white p-5 shadow-sm"
                >
                  <div>
                    <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-[11px] font-bold text-[#0c0f12]">
                      {item.destination} • {item.category}
                    </span>
                    <h3 className="mt-1.5 text-base font-bold text-[#0c0f12]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#46636c]">
                      {item.cancellationPolicyText}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-[#0c0f12]">
                      ${item.basePriceUsd.toFixed(2)}
                    </p>
                    <p className="text-[11px] text-[#46636c]">
                      per {item.pricingUnit}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SUPPLIER BUSINESS & SLTDA PROFILE */}
      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="mt-8 max-w-3xl space-y-4 rounded-2xl border border-[#123a4a]/10 bg-white p-8 shadow-sm"
        >
          <h2 className="text-xl font-bold text-[#0c0f12]">
            Supplier Onboarding & SLTDA Compliance
          </h2>
          <p className="text-xs text-[#46636c]">
            Complete your company profile to receive your `S-XXXX` supplier
            code and publish experiences on Lanka Trip Studio.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                Registered Business Name
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Sigiriya Eco Trails (Pvt) Ltd"
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                Primary Category
              </label>
              <select
                value={primaryCategory}
                onChange={(e) => setPrimaryCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                City / District
              </label>
              <input
                type="text"
                required
                value={cityDistrict}
                onChange={(e) => setCityDistrict(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                SLTDA License Number
              </label>
              <input
                type="text"
                value={sltdaLicenseNumber}
                onChange={(e) => setSltdaLicenseNumber(e.target.value)}
                placeholder="SLTDA/TA/2026/1042"
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                Operations Email
              </label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                Operations Phone / WhatsApp
              </label>
              <input
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                License Expiry Date
              </label>
              <input
                type="date"
                value={licenseExpiryDate}
                onChange={(e) => setLicenseExpiryDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123a4a]">
                Payout Bank Account (Masked)
              </label>
              <input
                type="text"
                value={bankAccountMasked}
                onChange={(e) => setBankAccountMasked(e.target.value)}
                placeholder="Commercial Bank •••• 7812"
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#0c0f12] px-6 py-3 text-xs font-bold text-[#f6ff52]"
          >
            {saving ? "Saving..." : "Save Supplier Profile"}
          </button>
        </form>
      )}
    </main>
  );
}
