"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  addItineraryItem,
  createTripDraft,
  fetchListings,
  fetchTripDraft,
  GUEST_DRAFT_KEY,
  ListingSummary,
} from "@/lib/planningApi";
import { getDestinationImageUrl } from "@/lib/sriLankaLocations";
import { resolveListingImageUrl } from "@/lib/partnerApi";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";

const FILTER_PILLS = [
  { label: "All", value: "" },
  { label: "Hotels (Stays)", value: "Stays" },
  { label: "Restaurants (Food)", value: "Food" },
  { label: "Night Clubs", value: "Night Clubs" },
  { label: "Pubs", value: "Pubs" },
  { label: "Adventures", value: "Adventures" },
  { label: "Shows", value: "Shows" },
  { label: "Transport", value: "Transport" },
];

const matchesCategory = (listing: ListingSummary, filter: string) => {
  if (!filter) return true;
  if (["Stays", "Stay", "Hotels"].includes(filter)) return listing.category === "Stay";
  if (["Food", "Restaurant", "Restaurants"].includes(filter)) return listing.category === "Restaurant";
  if (["Adventure", "Adventures", "Activity"].includes(filter)) return listing.category === "Activity";
  if (["Shows", "ShowOrEvent"].includes(filter)) return listing.category === "ShowOrEvent";
  if (filter === "Transport") return ["CarRental", "LocalTransport"].includes(listing.category);
  if (filter === "Night Clubs") return listing.category === "ClubOrPub" && !/\bpub\b/i.test(`${listing.title} ${listing.description}`);
  if (filter === "Pubs") return listing.category === "ClubOrPub" && /\bpub\b/i.test(`${listing.title} ${listing.description}`);
  return listing.category === filter;
};

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [selectedListing, setSelectedListing] = useState<ListingSummary | null>(
    null
  );
  const [searchText, setSearchText] = useState("");
  const [destination, setDestination] = useState(
    searchParams.get("destination") ?? ""
  );
  const [category, setCategory] = useState(searchParams.get("category") ?? "");
  const [showMap, setShowMap] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchListings({
      destination: destination || undefined,
      category: ["Stays", "Stay", "Hotels"].includes(category) ? "Stay" : undefined,
      q: searchText || undefined,
    })
      .then((data) => {
        if (!active) return;
        const filtered = data.filter((item) => matchesCategory(item, category));
        setListings(filtered);
        setSelectedListing((current) =>
          filtered.find((item) => item.id === current?.id) ?? filtered[0] ?? null
        );
      })
      .catch(() => {
        if (active) {
          setListings([]);
          setSelectedListing(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [destination, category, searchText]);

  const handleAddToTrip = async (listing: ListingSummary) => {
    setAddingId(listing.id);
    setAddError(null);
    try {
      const draftId = localStorage.getItem(GUEST_DRAFT_KEY);
      let draft = draftId ? await fetchTripDraft(draftId) : null;

      if (!draft || draft.selectedPath !== "SelfService" || draft.nights !== 1) {
        draft = await createTripDraft({
          leadFullName: "Guest Traveller",
          leadEmail: "guest@lankatripstudio.lk",
          leadPhone: "+94 77 000 0000",
          leadCountry: "Sri Lanka",
          destinationsCsv: listing.destination,
          startDate: null,
          nights: 1,
          datesFlexible: true,
          adults: 2,
          children: 0,
          pace: "Balanced",
          selectedPath: "SelfService",
        });
        localStorage.setItem(GUEST_DRAFT_KEY, draft.id);
      }

      await addItineraryItem(draft.id, listing.id, 1, quantity);

      router.push("/basket");
    } catch (error) {
      setAddError(error instanceof Error ? error.message : "Could not add item to trip.");
    } finally {
      setAddingId(null);
    }
  };

  const uniqueDestinationsCsv = Array.from(
    new Set(listings.map((l) => l.destination))
  ).join(", ");

  return (
    <main className="min-h-screen bg-[#d8e3e2]">
      {/* Dark Search Header */}
      <section className="bg-[#0c0f12] pb-10 pt-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-bold tracking-widest text-[#b6fce1] uppercase">
            Sri Lanka • {listings.length} Experiences
          </p>
          <h1 className="font-editorial mt-2 text-3xl font-bold text-white sm:text-5xl">
            Book individual locations across Sri Lanka.
          </h1>
          <p className="mt-3 text-sm text-[#d8e3e2]">Model C · Choose one or more places and add them directly to your Trip Basket. No multi-day itinerary needed.</p>

          {/* Search Bar */}
          <div className="mt-6 grid grid-cols-1 gap-2 rounded-2xl bg-white p-2 text-[#0c0f12] shadow-lg sm:grid-cols-12">
            <input
              type="text"
              value={searchText}
              onChange={(e) => {
                setLoading(true);
                setSearchText(e.target.value);
              }}
              placeholder="Search stays, food, activities..."
              className="rounded-xl px-4 py-2.5 text-sm outline-none sm:col-span-5"
            />
            <input
              type="text"
              value={destination}
              onChange={(e) => {
                setLoading(true);
                setDestination(e.target.value);
              }}
              placeholder="Destination (Sigiriya, Ella, Kandy, Galle)"
              className="border-t border-[#123a4a]/10 px-4 py-2.5 text-sm outline-none sm:col-span-5 sm:border-l sm:border-t-0"
            />
            <button
              type="button"
              onClick={() => {
                if (searchText || destination || category) setLoading(true);
                setSearchText("");
                setDestination("");
                setCategory("");
              }}
              className="rounded-xl bg-[#f6ff52] px-5 py-2.5 text-xs font-extrabold text-[#0c0f12] sm:col-span-2"
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Filter Pills + Map Toggle */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold tracking-wider text-[#46636c] uppercase">
              Filters
            </span>
            {FILTER_PILLS.map((pill) => {
              const active = category === pill.value;
              return (
                <button
                  key={pill.label}
                  type="button"
                  onClick={() => {
                    if (category !== pill.value) setLoading(true);
                    setCategory(pill.value);
                  }}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-[#b6fce1] text-[#0c0f12] ring-1 ring-[#0c0f12]"
                      : "bg-white text-[#123a4a] hover:bg-[#0c0f12] hover:text-white"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
              showMap
                ? "bg-[#0c0f12] text-[#f6ff52]"
                : "border border-[#123a4a]/20 bg-white text-[#0c0f12]"
            }`}
          >
            {showMap ? "Hide OpenStreetMap" : "Map view (OSM)"}
          </button>
        </div>

        {addError && (
          <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-5 py-3 text-xs text-red-800">
            {addError}
          </p>
        )}

        {/* Collapsible OpenStreetMap */}
        {showMap && (
          <div className="mt-6">
            <SriLankaRouteMap
              destinationsCsv={uniqueDestinationsCsv || "Colombo, Kandy, Ella, Galle"}
              heightClass="h-[340px]"
            />
          </div>
        )}

        {/* Split Grid: Cards Left + Listing Inspector Right */}
        {loading ? (
          <p className="mt-10 text-sm text-[#46636c]">
            Loading Sri Lanka catalog...
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Cards Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {listings.length === 0 && <p className="rounded-2xl bg-white p-6 text-sm text-[#123a4a]">No locations match this search. Try another category or destination.</p>}
              {listings.map((item) => {
                const isSelected = selectedListing?.id === item.id;
                const imageUrl =
                  item.imageUrl ? resolveListingImageUrl(item.imageUrl) : getDestinationImageUrl(item.destination);
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedListing(item)}
                    className={`cursor-pointer rounded-2xl border bg-white p-4 transition ${
                      isSelected
                        ? "border-[#0c0f12] ring-2 ring-[#0c0f12]"
                        : "border-[#123a4a]/10 hover:border-[#123a4a]/40"
                    }`}
                  >
                    <div className="relative flex h-32 flex-col justify-between overflow-hidden rounded-xl bg-[#123a4a] p-3.5 text-white">
                      <img
                        src={imageUrl}
                        alt={item.title}
                        className="absolute inset-0 h-full w-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#123a4a]/75 to-[#0c0f12]/70" />
                      <span className="relative z-10 self-start rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-[#b6fce1]">
                        {item.destination} • {item.category}
                      </span>
                      <p className="font-editorial relative text-base font-bold leading-snug">
                        {item.title}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.requiresManualCheck
                            ? "bg-[#f6ff52]/40 text-[#0c0f12]"
                            : "bg-[#b6fce1] text-[#0c0f12]"
                        }`}
                      >
                        {item.requiresManualCheck
                          ? "Availability checked manually"
                          : "Instant availability"}
                      </span>
                      {item.isVerifiedSupplier && (
                        <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-[10px] font-bold text-[#0c0f12]">
                          Verified supplier
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-[#46636c]">
                      {item.supplierName}
                      {item.starRating ? ` • ${item.starRating}★` : ""}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-[#123a4a]/10 pt-3">
                      <p className="text-sm font-extrabold text-[#0c0f12]">
                        ${item.basePriceUsd}{" "}
                        <span className="text-xs font-normal text-[#46636c]">
                          / {item.pricingUnit}
                        </span>
                      </p>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedListing(item);
                        }}
                        className="rounded-full bg-[#f6ff52] px-4 py-1.5 text-xs font-extrabold text-[#0c0f12]"
                      >
                        View
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Detailed Listing Inspector */}
            <div className="lg:col-span-5">
              {selectedListing ? (
                <div className="sticky top-20 rounded-3xl border border-[#123a4a]/15 bg-white p-6 shadow-sm">
                  <div className="relative flex h-44 flex-col justify-between overflow-hidden rounded-2xl bg-[#123a4a] p-5 text-white">
                    <img
                      src={
                        (selectedListing.imageUrl && resolveListingImageUrl(selectedListing.imageUrl)) ||
                        getDestinationImageUrl(selectedListing.destination)
                      }
                      alt={selectedListing.title}
                      className="absolute inset-0 h-full w-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#0c0f12]/70 via-[#123a4a]/55 to-[#1c242b]/70" />
                    {selectedListing.isVerifiedSupplier && (
                      <span className="relative z-10 self-start rounded-full bg-[#b6fce1] px-3 py-1 text-[11px] font-extrabold text-[#0c0f12]">
                        ✓ Verified supplier
                      </span>
                    )}
                    <div className="relative">
                      <p className="text-xs text-[#d8e3e2]/80">
                        {selectedListing.supplierName}
                      </p>
                      <h2 className="font-editorial text-2xl font-bold text-white">
                        {selectedListing.title}
                      </h2>
                    </div>
                  </div>

                  <p className="mt-4 text-xs font-semibold text-[#46636c]">
                    {selectedListing.destination} • {selectedListing.category}
                    {selectedListing.starRating
                      ? ` • ${selectedListing.starRating}-star`
                      : ""}
                  </p>
                  {selectedListing.description && (
                    <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-[#123a4a]">
                      {selectedListing.description}
                    </p>
                  )}

                  {/* Line Calculation */}
                  <div className="mt-4 flex items-baseline justify-between border-y border-[#123a4a]/10 py-3">
                    <span className="text-sm text-[#123a4a]">
                      ${selectedListing.basePriceUsd} × {quantity}{" "}
                      {selectedListing.pricingUnit}(s)
                    </span>
                    <span className="text-xl font-extrabold text-[#0c0f12]">
                      ${(selectedListing.basePriceUsd * quantity).toFixed(2)} USD
                    </span>
                  </div>

                  {/* Quantity Control */}
                  <div className="mt-4">
                    <div>
                      <label className="block text-[11px] font-bold text-[#46636c] uppercase">
                        Quantity ({selectedListing.pricingUnit})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3 py-2 text-xs font-bold text-[#0c0f12]"
                      />
                    </div>
                  </div>

                  {/* Cancellation Box */}
                  <div className="mt-4 rounded-2xl bg-[#b6fce1]/35 p-4 text-xs text-[#0c0f12]">
                    <p className="font-bold">Cancellation & Terms</p>
                    <p className="mt-1 text-[#123a4a]">
                      {selectedListing.cancellationPolicyText}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={addingId === selectedListing.id}
                    onClick={() => handleAddToTrip(selectedListing)}
                    className="mt-5 w-full rounded-full bg-[#f6ff52] py-3.5 text-xs font-extrabold text-[#0c0f12] shadow-sm transition hover:brightness-95 disabled:opacity-60"
                  >
                    {addingId === selectedListing.id
                      ? "Adding to Trip..."
                      : "Add to Trip Basket / Book Location"}
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-8 text-center text-xs text-[#46636c]">
                  Select any experience card to inspect policies and add to your
                  trip.
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-12">
          <p className="text-sm text-[#46636c]">Loading Explore catalog...</p>
        </main>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
