"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SidebarNavItem, WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { useTimeGreeting } from "@/lib/greeting";
import {
  createSupplierListing,
  fetchAvailabilityRequests,
  fetchSupplierProfile,
  respondToAvailability,
  resolveListingImageUrl,
  SupplierAvailabilityRequest,
  SupplierProfile,
  uploadListingImage,
  upsertSupplierProfile,
} from "@/lib/partnerApi";
import { SRI_LANKA_PLACES } from "@/lib/sriLankaLocations";
import { PartnerAgreementPanel } from "@/components/PartnerAgreementPanel";
import { handleImageError } from "@/lib/imageFallback";

const CALENDAR_DAYS = Array.from({ length: 30 }, (_, i) => i + 1);

function requestTotal(request: SupplierAvailabilityRequest): number {
  return (request.confirmedPriceUsd ?? request.estimatedPriceUsd) * request.quantity;
}

export default function SupplierPortalPage() {
  const { user, isLoading: authLoading } = useAuth();
  const greeting = useTimeGreeting(undefined, user?.email);
  const [section, setSection] = useState("overview");
  const [profile, setProfile] = useState<SupplierProfile | null>(null);
  const [bookings, setBookings] = useState<SupplierAvailabilityRequest[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Onboarding / Verification form state
  const [businessName, setBusinessName] = useState("");
  const [primaryCategory, setPrimaryCategory] = useState("Stay");
  const [cityDistrict, setCityDistrict] = useState("Ella");
  const [sltdaLicense, setSltdaLicense] = useState("");
  const [licenseExpiry, setLicenseExpiry] = useState("");
  const [bankMasked, setBankMasked] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  // New Listing form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Stay");
  const [destination, setDestination] = useState("Ella");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [priceUsd, setPriceUsd] = useState(120);
  const [starRating, setStarRating] = useState(3);
  const [allowsDeposit, setAllowsDeposit] = useState(false);
  const [cancellationPolicy, setCancellationPolicy] = useState("Free cancellation up to 48 hours before service date.");
  const [freeCancellationDays, setFreeCancellationDays] = useState(2);
  const [pricingUnit, setPricingUnit] = useState("night");
  const [instantConfirm, setInstantConfirm] = useState(false);
  const [vehicleType, setVehicleType] = useState("");
  const [vehicleCapacity, setVehicleCapacity] = useState(4);
  const [driverName, setDriverName] = useState("");
  const [driverStatus, setDriverStatus] = useState("Pending assignment");

  // Per-row price override for booking responses
  const [rateOverrides, setRateOverrides] = useState<Record<string, string>>(
    {}
  );

  // Availability calendar day status (Available / High demand / Closed)
  const [dayStates, setDayStates] = useState<
    Record<number, "Available" | "High demand" | "Closed">
  >({
    4: "High demand",
    5: "High demand",
    12: "Closed",
    13: "Closed",
    19: "High demand",
  });

  const isAuthorized = Boolean(
    user?.roles.includes("Supplier") || user?.roles.includes("Admin")
  );
  const loading = authLoading || (isAuthorized && loadedUserId !== user?.userId);

  const loadSupplierData = async () => {
    const [prof, reqs] = await Promise.all([
      fetchSupplierProfile(),
      fetchAvailabilityRequests(),
    ]);
    return { prof, reqs };
  };

  const applySupplierData = (
    prof: SupplierProfile | null,
    reqs: SupplierAvailabilityRequest[]
  ) => {
    setProfile(prof);
    if (prof) {
      setBusinessName(prof.businessName);
      setPrimaryCategory(prof.primaryCategory);
      setCityDistrict(prof.cityDistrict);
      setSltdaLicense(prof.sltdaLicenseNumber ?? "");
      setLicenseExpiry(prof.licenseExpiryDate ?? "");
      setBankMasked(prof.bankAccountMasked ?? "");
      setContactEmail(prof.contactEmail);
      setContactPhone(prof.contactPhone);
    } else if (user) {
      setContactEmail(user.email);
    }

    setBookings(reqs);
  };

  useEffect(() => {
    if (!isAuthorized) return;

    loadSupplierData()
      .then(({ prof, reqs }) => applySupplierData(prof, reqs))
      .catch((err: unknown) =>
        setError(
          err instanceof Error ? err.message : "Failed to load supplier portal."
        )
      )
      .finally(() => setLoadedUserId(user?.userId ?? null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthorized, user?.userId]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await upsertSupplierProfile({
        businessName,
        primaryCategory,
        cityDistrict,
        sltdaLicenseNumber: sltdaLicense,
        licenseExpiryDate: licenseExpiry || null,
        bankAccountMasked: bankMasked,
        contactEmail,
        contactPhone,
      });
      setProfile(updated);
      setMessage(
        "Supplier profile & SLTDA details saved. Awaiting Admin verification."
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingImage) return;
    if (!imageUrl.trim()) {
      setError("Upload a cover photo or enter an image URL before publishing.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await createSupplierListing({
        title,
        description: description.trim(),
        category,
        destination,
        starRating: category === "Stay" ? starRating : null,
        basePriceUsd: Number(priceUsd),
        pricingUnit,
        requiresManualCheck: !instantConfirm,
        allowsDeposit,
        cancellationPolicyText: cancellationPolicy.trim(),
        freeCancellationDaysBefore: freeCancellationDays,
        imageUrl: imageUrl.trim(),
        vehicleType: ["CarRental", "LocalTransport"].includes(category) ? vehicleType.trim() : undefined,
        vehicleCapacity: ["CarRental", "LocalTransport"].includes(category) ? vehicleCapacity : null,
        driverName: ["CarRental", "LocalTransport"].includes(category) ? driverName.trim() : undefined,
        driverStatus: ["CarRental", "LocalTransport"].includes(category) ? driverStatus.trim() : undefined,
      });
      setTitle("");
      setDescription("");
      setImageUrl("");
      setMessage("New catalog listing published and live on Explore.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Listing creation failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setImageUrl("");
    if (!/\.(jpe?g|png|webp)$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
      setError("Choose a JPG, PNG, or WebP image no larger than 5 MB.");
      return;
    }
    setUploadingImage(true);
    try {
      setImageUrl(await uploadListingImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleBookingAction = async (
    itemId: string,
    status: "Confirmed" | "Declined"
  ) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const rawRate = rateOverrides[itemId];
      const override = rawRate ? Number(rawRate) : undefined;
      await respondToAvailability(itemId, status, override);
      const { prof, reqs } = await loadSupplierData();
      applySupplierData(prof, reqs);
      setMessage(`Booking item marked as ${status}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const cycleDayState = (day: number) => {
    const current = dayStates[day] ?? "Available";
    const next =
      current === "Available"
        ? "High demand"
        : current === "High demand"
          ? "Closed"
          : "Available";
    setDayStates((prev) => ({ ...prev, [day]: next }));
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading Supplier Portal...</p>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="font-editorial text-2xl font-bold text-[#0c0f12]">
            Supplier Role Required
          </h1>
          <p className="mt-2 text-xs text-[#46636c]">
            Sign in with a <strong>Supplier</strong> or <strong>Admin</strong>{" "}
            account to manage SLTDA verification, catalog listings, and booking
            requests.
          </p>
          <Link
            href="/register"
            className="mt-6 inline-block rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12]"
          >
            Register as a Supplier
          </Link>
        </div>
      </main>
    );
  }

  const pendingCount = bookings.filter(
    (b) => b.supplierStatus !== "Confirmed" && b.supplierStatus !== "Declined"
  ).length;
  const confirmedTotal = bookings
    .filter((b) => b.supplierStatus === "Confirmed")
    .reduce((sum, b) => sum + requestTotal(b), 0);

  const navItems: SidebarNavItem[] = [
    { id: "overview", label: "Overview" },
    { id: "listings", label: "My listings" },
    { id: "availability", label: "Availability" },
    { id: "bookings", label: "Bookings", badge: pendingCount },
    { id: "payouts", label: "Payouts" },
    { id: "profile", label: "Business profile" },
    { id: "agreement", label: "Agreement" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#d8e3e2] lg:flex-row">
      <WorkspaceSidebar
        workspaceLabel="Supplier Portal"
        items={navItems}
        activeId={section}
        onSelect={setSection}
      />

      <main className="flex-1 px-4 py-8 sm:px-8 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold tracking-widest text-[#46636c] uppercase">
              {profile?.businessName || "Supplier Partner"} • Sri Lanka Time
              (UTC+5:30)
            </span>
            <h1 className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
              {section === "overview" &&
                greeting}
              {section === "listings" && "Manage & Publish Listings"}
              {section === "availability" && "Availability & Rate Calendar"}
              {section === "bookings" &&
                "Booking requests • respond before 4h SLA"}
              {section === "payouts" && "Payouts & Settlement Statements"}
              {section === "profile" && "Business profile & SLTDA verification"}
              {section === "agreement" && "Agreement"}
            </h1>
          </div>

          {profile && (
            <div className="flex items-center gap-3 rounded-2xl border border-[#123a4a]/10 bg-white px-4 py-2.5 text-xs">
              <span className="font-mono font-bold text-[#123a4a]">
                {profile.supplierCode}
              </span>
              <StatusBadge status={profile.verificationStatus} />
              {profile.agreementStatus === "APPROVED" && <span className="rounded-full bg-[#b6fce1] px-3 py-1 font-bold text-[#0c0f12]">Agreement Approved</span>}
              {profile.hasApprovedAgreementPdf && <a href="/partner/agreement" className="font-bold text-[#123a4a] underline">View / Download Approved Agreement PDF</a>}
            </div>
          )}
        </div>

        {message && (
          <div className="mt-5 rounded-2xl bg-[#0c0f12] px-5 py-3 text-xs text-[#b6fce1]">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-2xl border border-red-300 bg-red-50 px-5 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        {/* 1. OVERVIEW */}
        {section === "overview" && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Requests to confirm</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  {pendingCount}
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Confirmed bookings</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#123a4a]">
                  {
                    bookings.filter((b) => b.supplierStatus === "Confirmed")
                      .length
                  }
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Confirmed volume</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  ${confirmedTotal.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
                <p className="text-xs text-[#d8e3e2]/70">Response SLA</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                  98% &lt; 4h
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                  Pending SLA Queue
                </h2>
                <button
                  type="button"
                  onClick={() => setSection("bookings")}
                  className="text-xs font-bold text-[#123a4a] underline"
                >
                  Open full queue →
                </button>
              </div>
              {bookings.length === 0 ? (
                <p className="mt-4 text-xs text-[#46636c]">
                  No incoming booking requests yet.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#123a4a]/10 text-xs">
                  {bookings.slice(0, 4).map((b) => (
                    <div
                      key={b.itineraryItemId}
                      className="flex flex-wrap items-center justify-between gap-2 py-3.5"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#0c0f12]">
                          {b.tripReferenceCode}
                        </span>{" "}
                        • <strong>{b.listingTitle}</strong> ({b.serviceDate} •
                        Qty {b.quantity})
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#0c0f12]">
                          ${requestTotal(b).toFixed(2)}
                        </span>
                        <StatusBadge status={b.supplierStatus} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. MY LISTINGS */}
        {section === "listings" && (
          <form
            onSubmit={handleCreateListing}
            className="mt-6 max-w-3xl space-y-5 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8"
          >
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                Publish Service Listing
              </h2>
              <p className="mt-1 text-xs text-[#46636c]">
                Listings appear immediately in the traveler Explore catalog.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Listing Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nine Arch Boutique Mountain Suite"
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12]"
                >
                  <option value="Stay">Stays</option>
                  <option value="Restaurant">Restaurants</option>
                  <option value="Activity">Activities</option>
                  <option value="Gem and Jewelleries">Gem and Jewelleries</option>
                  <option value="ShowOrEvent">Shows</option>
                  <option value="LocalTransport">Transport</option>
                  <option value="CarRental">Vehicle rental</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Destination
                </label>
                <input
                  type="text"
                  list="supplier-destination-options"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Choose or enter a destination"
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
                <datalist id="supplier-destination-options">
                  {Object.values(SRI_LANKA_PLACES).map((place) => (
                    <option key={place.name} value={place.name} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Base Price (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Pricing Unit
                </label>
                <input
                  type="text"
                  value={pricingUnit}
                  onChange={(e) => setPricingUnit(e.target.value)}
                  placeholder="night / person / day"
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              {category === "Stay" && (
                <div>
                  <label className="block text-xs font-semibold text-[#123a4a]">
                    Hotel star rating
                  </label>
                  <select
                    value={starRating}
                    onChange={(e) => setStarRating(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12]"
                  >
                    {[3, 5].map((rating) => (
                      <option key={rating} value={rating}>{rating} star{rating > 1 ? "s" : ""}</option>
                    ))}
                  </select>
                </div>
              )}

              {["CarRental", "LocalTransport"].includes(category) && <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[#123a4a]">Vehicle type
                  <input required value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} placeholder="Air-conditioned van"
                    className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-[#123a4a]">Passenger capacity
                  <input required type="number" min={1} value={vehicleCapacity} onChange={(e) => setVehicleCapacity(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-[#123a4a]">Assigned driver name
                  <input value={driverName} onChange={(e) => setDriverName(e.target.value)} placeholder="Assign after confirmation"
                    className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3 py-2 text-sm" />
                </label>
                <label className="text-xs font-semibold text-[#123a4a]">Driver status
                  <select value={driverStatus} onChange={(e) => setDriverStatus(e.target.value)} className="mt-1 w-full rounded-xl border border-[#46636c]/30 bg-white px-3 py-2 text-sm">
                    <option value="Pending assignment">Pending assignment</option><option value="Assigned">Assigned</option><option value="Confirmed">Confirmed</option>
                  </select>
                </label>
              </div>}

              <label className="flex items-center gap-2 text-xs font-semibold text-[#0c0f12]">
                <input
                  type="checkbox"
                  checked={allowsDeposit}
                  onChange={(e) => setAllowsDeposit(e.target.checked)}
                />
                Allow deposit payment
              </label>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Cancellation policy
                </label>
                <textarea
                  rows={2}
                  required
                  value={cancellationPolicy}
                  onChange={(e) => setCancellationPolicy(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Free cancellation days before arrival
                </label>
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={freeCancellationDays}
                  onChange={(e) => setFreeCancellationDays(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Description & Inclusions
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Private balcony overlooking Ella Gap, organic Sri Lankan breakfast included."
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Hotel / listing cover photo
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={handleImageSelected}
                  disabled={uploadingImage || busy}
                  className="mt-1 block w-full text-sm text-[#0c0f12]"
                />
                {uploadingImage && <p className="mt-1 text-xs text-[#46636c]">Uploading photo...</p>}
                <input
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste an HTTPS image URL"
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
                <p className="mt-1 text-[11px] text-[#46636c]">
                  Upload a cover photo (JPG, PNG, or WebP; up to 5 MB) or enter an HTTPS image URL.
                </p>
                {imageUrl && (
                  <img
                    src={resolveListingImageUrl(imageUrl)}
                    alt={`Preview for ${destination || "new destination"}`}
                    onError={handleImageError}
                    className="mt-3 h-40 w-full rounded-xl object-cover"
                    loading="lazy"
                  />
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#0c0f12] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={instantConfirm}
                  onChange={(e) => setInstantConfirm(e.target.checked)}
                />
                Enable Instant Confirmation (no manual 4h SLA hold required)
              </label>
            </div>

            <button
              type="submit"
              disabled={busy || uploadingImage || !imageUrl.trim()}
              className="rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12] disabled:opacity-50"
            >
              {busy ? "Publishing..." : "Publish Listing →"}
            </button>
          </form>
        )}

        {/* 3. AVAILABILITY CALENDAR */}
        {section === "availability" && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                  30-Day Inventory & Blackout Dates
                </h2>
                <p className="text-xs text-[#46636c]">
                  Click any day to cycle status between Available, High demand,
                  and Closed.
                </p>
              </div>
              <div className="flex gap-3 text-[11px] font-bold">
                <span className="rounded-full bg-[#b6fce1] px-3 py-1 text-[#0c0f12]">
                  Available
                </span>
                <span className="rounded-full bg-[#f6ff52] px-3 py-1 text-[#0c0f12]">
                  High demand
                </span>
                <span className="rounded-full bg-[#0c0f12] px-3 py-1 text-white">
                  Closed
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-5 gap-2.5 sm:grid-cols-6 lg:grid-cols-10">
              {CALENDAR_DAYS.map((day) => {
                const st = dayStates[day] ?? "Available";
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => cycleDayState(day)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      st === "Closed"
                        ? "border-[#0c0f12] bg-[#0c0f12] text-white"
                        : st === "High demand"
                          ? "border-[#0c0f12]/20 bg-[#f6ff52] text-[#0c0f12]"
                          : "border-[#123a4a]/10 bg-[#b6fce1]/45 text-[#0c0f12]"
                    }`}
                  >
                    <p className="text-xs font-extrabold">Day {day}</p>
                    <p className="mt-1 text-[10px] opacity-85">{st}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. BOOKINGS */}
        {section === "bookings" && (
          <div className="mt-6 overflow-x-auto rounded-3xl border border-[#123a4a]/10 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
              <thead className="bg-[#0c0f12] text-[#d8e3e2]">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">
                    Trip / Traveller
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Service & Date</th>
                  <th className="px-4 py-3.5 font-semibold">Qty</th>
                  <th className="px-4 py-3.5 font-semibold">Line Total</th>
                  <th className="px-4 py-3.5 font-semibold">SLA Status</th>
                  <th className="px-4 py-3.5 font-semibold">
                    Rate Override & Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#123a4a]/10">
                {bookings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-[#46636c]"
                    >
                      No incoming booking requests yet.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr key={b.itineraryItemId} className="hover:bg-[#d8e3e2]/25">
                      <td className="px-4 py-3.5">
                        <p className="font-mono font-bold text-[#0c0f12]">
                          {b.tripReferenceCode}
                        </p>
                        <p className="text-[#46636c]">{b.leadFullName}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#0c0f12]">
                          {b.listingTitle}
                        </p>
                        <p className="text-[#46636c]">{b.serviceDate}</p>
                      </td>
                      <td className="px-4 py-3.5">{b.quantity}</td>
                      <td className="px-4 py-3.5 font-bold text-[#0c0f12]">
                        ${requestTotal(b).toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={b.supplierStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="0.01"
                            placeholder={b.estimatedPriceUsd.toFixed(2)}
                            value={rateOverrides[b.itineraryItemId] ?? ""}
                            onChange={(e) =>
                              setRateOverrides((prev) => ({
                                ...prev,
                                [b.itineraryItemId]: e.target.value,
                              }))
                            }
                            className="w-20 rounded-xl border border-[#46636c]/30 px-2.5 py-1 text-xs text-[#0c0f12]"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleBookingAction(b.itineraryItemId, "Confirmed")
                            }
                            className="rounded-full bg-[#f6ff52] px-3.5 py-1 text-[11px] font-extrabold text-[#0c0f12]"
                          >
                            Confirm booking
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleBookingAction(b.itineraryItemId, "Declined")
                            }
                            className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-[11px] font-bold text-red-700"
                          >
                            Decline
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. PAYOUTS */}
        {section === "payouts" && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
                <p className="text-xs text-[#d8e3e2]/70">
                  Confirmed payout pool
                </p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                  ${(confirmedTotal * 0.88).toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#b6fce1]/40 p-5">
                <p className="text-xs text-[#123a4a]">Platform commission</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  12.0%
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/15 p-5">
                <p className="text-xs text-[#46636c]">Settlement account</p>
                <p className="mt-2 font-mono text-sm font-bold text-[#0c0f12]">
                  {bankMasked || "BOC •••• 4812"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 6. BUSINESS PROFILE & SLTDA VERIFICATION */}
        {section === "profile" && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 max-w-3xl space-y-5 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8"
          >
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                SLTDA Onboarding & Bank Settlement Details
              </h2>
              <p className="mt-1 text-xs text-[#46636c]">
                Operations Admin verifies SLTDA credentials before applying the
                Verified Partner badge.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Business Name
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ella Cloud Nine Boutique"
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Primary Category
                </label>
                <select
                  value={primaryCategory}
                  onChange={(e) => setPrimaryCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12]"
                >
                  <option value="Stay">Stays</option>
                  <option value="Restaurant">Restaurants</option>
                  <option value="Activity">Activities</option>
                  <option value="Gem and Jewelleries">Gem and Jewelleries</option>
                  <option value="ShowOrEvent">Shows</option>
                  <option value="LocalTransport">Transport</option>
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
                  placeholder="Ella, Badulla District"
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  SLTDA License Number
                </label>
                <input
                  type="text"
                  required
                  value={sltdaLicense}
                  onChange={(e) => setSltdaLicense(e.target.value)}
                  placeholder="SLTDA/HTL/2026/08812"
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">SLTDA License Expiry Date</label>
                <input type="date" required value={licenseExpiry} onChange={(e) => setLicenseExpiry(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Settlement Bank Account (Masked)
                </label>
                <input
                  type="text"
                  required
                  value={bankMasked}
                  onChange={(e) => setBankMasked(e.target.value)}
                  placeholder="BOC •••• 4812"
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Operations Phone
                </label>
                <input
                  type="text"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Operations Contact Email
                </label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-sm text-[#0c0f12]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12] disabled:opacity-50"
            >
              {busy ? "Saving..." : "Save Profile & Verification"}
            </button>
          </form>
        )}

        {section === "agreement" && (
          <PartnerAgreementPanel
            onAgreementChange={(status) => setProfile((current) => current ? { ...current, agreementStatus: status, hasApprovedAgreementPdf: false } : current)}
            partnerRole="Supplier"
            defaultBusinessName={businessName}
            defaultEmail={contactEmail || user?.email || ""}
            defaultLicense={sltdaLicense}
          />
        )}
      </main>
    </div>
  );
}
