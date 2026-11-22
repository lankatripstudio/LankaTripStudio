"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addItineraryItem,
  fetchListings,
  GUEST_DRAFT_KEY,
  ListingSummary,
} from "@/lib/planningApi";

const DESTINATIONS = ["All", "Sigiriya", "Ella", "Galle", "Yala", "Kandy", "Colombo"];
const CATEGORIES = ["All", "Stay", "Activity", "CarRental", "Restaurant", "LocalTransport"];

export default function ExplorePage() {
  const router = useRouter();
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [destination, setDestination] = useState("All");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchListings({ destination, category, q: search })
      .then((data) => {
        if (active) setListings(data);
      })
      .catch(() => {
        if (active) setListings([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [destination, category, search]);

  const handleAddToTrip = async (listing: ListingSummary) => {
    const draftId = localStorage.getItem(GUEST_DRAFT_KEY);
    if (!draftId) {
      router.push(`/plan?preselect=${listing.id}`);
      return;
    }

    setAddingId(listing.id);
    try {
      await addItineraryItem(draftId, listing.id, 1, 1);
      setToast(`Added "${listing.title}" to Day 1 of your trip draft.`);
      setTimeout(() => setToast(null), 4000);
    } catch {
      router.push("/plan");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#b6fce1] px-3 py-1 text-xs font-semibold text-[#0c0f12]">
            Curated Sri Lanka Catalog
          </span>
          <h1 className="mt-2 text-3xl font-bold text-[#0c0f12]">
            Explore Verified Stays & Experiences
          </h1>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Sigiriya, safari, villa..."
          className="w-full rounded-xl border border-[#46636c]/30 bg-white px-4 py-2.5 text-sm text-[#0c0f12] sm:w-72 focus:border-[#0c0f12] focus:outline-none"
        />
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center gap-6 rounded-2xl border border-[#123a4a]/10 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#46636c]">
            Destination:
          </span>
          {DESTINATIONS.map((dest) => (
            <button
              key={dest}
              type="button"
              onClick={() => setDestination(dest)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                destination === dest
                  ? "bg-[#0c0f12] text-[#f6ff52]"
                  : "bg-[#d8e3e2]/60 text-[#123a4a] hover:bg-[#b6fce1]"
              }`}
            >
              {dest}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#46636c]">
            Category:
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                category === cat
                  ? "bg-[#0c0f12] text-[#f6ff52]"
                  : "bg-[#d8e3e2]/60 text-[#123a4a] hover:bg-[#b6fce1]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#0c0f12] px-4 py-3 text-sm text-[#b6fce1]">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => router.push("/plan")}
            className="font-bold text-[#f6ff52] underline"
          >
            Open Trip Planner →
          </button>
        </div>
      )}

      {/* Listings Grid */}
      {loading ? (
        <p className="mt-10 text-sm text-[#46636c]">Loading Sri Lanka listings...</p>
      ) : listings.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#123a4a]/10 bg-white p-8 text-center">
          <p className="font-semibold text-[#0c0f12]">No listings match these filters.</p>
          <button
            type="button"
            onClick={() => {
              setDestination("All");
              setCategory("All");
              setSearch("");
            }}
            className="mt-3 rounded-lg bg-[#0c0f12] px-4 py-2 text-xs font-semibold text-[#f6ff52]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#123a4a]/10 bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#d8e3e2] px-3 py-0.5 text-xs font-semibold text-[#123a4a]">
                    {item.destination} • {item.category}
                  </span>
                  {item.isVerifiedSupplier && (
                    <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-[11px] font-bold text-[#0c0f12]">
                      SLTDA Verified
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-lg font-bold text-[#0c0f12]">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs text-[#46636c]">
                  Operated by {item.supplierName}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[#123a4a]/80">
                  {item.cancellationPolicyText}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#123a4a]/10 pt-4">
                <div>
                  <span className="text-xl font-extrabold text-[#0c0f12]">
                    ${item.basePriceUsd.toFixed(2)}
                  </span>
                  <span className="text-xs text-[#46636c]"> / {item.pricingUnit}</span>
                </div>
                <button
                  type="button"
                  disabled={addingId === item.id}
                  onClick={() => handleAddToTrip(item)}
                  className="rounded-xl bg-[#0c0f12] px-4 py-2 text-xs font-bold text-[#f6ff52] transition hover:bg-[#123a4a] disabled:opacity-60"
                >
                  {addingId === item.id ? "Adding..." : "+ Add to Trip"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}