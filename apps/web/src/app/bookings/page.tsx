"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";
import { useTimeGreeting } from "@/lib/greeting";
import {
  Booking,
  fetchBookingByReference,
  fetchMyBookings,
  LAST_BOOKING_REF_KEY,
} from "@/lib/checkoutApi";

export default function MyBookingsPage() {
  const { user } = useAuth();
  const greeting = useTimeGreeting(undefined, user?.email);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selected, setSelected] = useState<Booking | null>(null);
  const [lookupRef, setLookupRef] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [drawerMode, setDrawerMode] = useState<"none" | "change" | "review">(
    "none"
  );
  const [changeNote, setChangeNote] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      try {
        if (user) {
          const list = await fetchMyBookings();
          setBookings(list);
          if (list.length > 0) setSelected(list[0]);
        } else {
          const savedRef = localStorage.getItem(LAST_BOOKING_REF_KEY);
          if (savedRef) {
            setLookupRef(savedRef);
            const record = await fetchBookingByReference(savedRef);
            if (record) {
              setSelected(record);
              setBookings([record]);
            }
          }
        }
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : "Could not load bookings."
        );
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [user]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupRef.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const record = await fetchBookingByReference(lookupRef.trim());
      if (!record) {
        setError("Booking not found.");
        return;
      }
      setSelected(record);
      if (!bookings.some((b) => b.id === record.id)) {
        setBookings((prev) => [record, ...prev]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Booking not found.");
    } finally {
      setLoading(false);
    }
  };

  const handleActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (drawerMode === "change") {
      setActionNotice(
        `Change request logged for ${selected?.bookingReference}. A Sri Lanka Trip Planner will confirm supplier rules within 4 hours.`
      );
      setChangeNote("");
    } else if (drawerMode === "review") {
      setActionNotice(
        `Thank you! Your ${reviewRating}-star review for ${selected?.bookingReference} has been recorded.`
      );
      setReviewText("");
    }
    setDrawerMode("none");
  };

  const bookedDestinations = selected
    ? Array.from(
        new Set(selected.vouchers.map((v) => v.destination).filter(Boolean))
      )
    : [];

  const routeCities =
    bookedDestinations.length > 0
      ? bookedDestinations.join(", ")
      : "Colombo, Kandy, Ella, Galle";

  const isTripBooked =
    !!selected &&
    selected.operationalStatus !== "Cancelled" &&
    selected.operationalStatus !== "Draft";

  return (
    <div className="min-h-screen bg-[#d8e3e2] pb-20">
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold tracking-widest text-[#46636c] uppercase">
              {user ? `${greeting} • My Trips & Vouchers` : "My Trips & Vouchers"}
            </span>
            <h1 className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12] sm:text-4xl">
              {selected
                ? "Your trip is taking shape."
                : "Confirmed Bookings & Vouchers"}
            </h1>
            <p className="mt-1 text-xs text-[#46636c]">
              View supplier vouchers, payment ledger receipts, and live SLA
              status.
            </p>
          </div>

          <form onSubmit={handleLookup} className="flex gap-2">
            <input
              type="text"
              placeholder="Lookup ref e.g. TL-48210"
              value={lookupRef}
              onChange={(e) => setLookupRef(e.target.value)}
              className="rounded-full border border-[#46636c]/30 bg-white px-4 py-2 text-xs text-[#0c0f12]"
            />
            <button
              type="submit"
              className="rounded-full bg-[#0c0f12] px-5 py-2 text-xs font-extrabold text-[#f6ff52]"
            >
              Find Trip
            </button>
          </form>
        </div>

        {actionNotice && (
          <div className="mt-5 rounded-2xl bg-[#0c0f12] px-5 py-3.5 text-xs text-[#b6fce1]">
            {actionNotice}
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-2xl border border-red-300 bg-red-50 px-5 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-8 text-sm text-[#46636c]">Loading trip records...</p>
        ) : bookings.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-[#123a4a]/10 bg-white p-12 text-center shadow-sm">
            <h2 className="font-editorial text-2xl font-bold text-[#0c0f12]">
              No bookings found yet
            </h2>
            <p className="mt-2 text-xs text-[#46636c]">
              Start a personalized Sri Lanka trip plan or search by your booking
              reference above.
            </p>
            <Link
              href="/plan"
              className="mt-6 inline-block rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12]"
            >
              Plan a Trip →
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Booking Selector List */}
            <div className="space-y-3 lg:col-span-4">
              {bookings.map((b) => {
                const isSelected = selected?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelected(b)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? "border-[#0c0f12] bg-[#0c0f12] text-white"
                        : "border-[#123a4a]/10 bg-white text-[#0c0f12] hover:border-[#123a4a]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                          isSelected
                            ? "bg-[#f6ff52] text-[#0c0f12]"
                            : "bg-[#d8e3e2] text-[#123a4a]"
                        }`}
                      >
                        {b.bookingReference}
                      </span>
                      <StatusBadge status={b.operationalStatus} />
                    </div>
                    <p className="mt-2.5 text-sm font-bold">
                      {b.leadFullName}
                    </p>
                    <p
                      className={`mt-1 text-xs ${
                        isSelected ? "text-[#d8e3e2]/80" : "text-[#46636c]"
                      }`}
                    >
                      Paid ${b.paidAmountUsd.toFixed(2)} of $
                      {b.totalAmountUsd.toFixed(2)} USD
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selected Booking Detail & Boarding-Pass Vouchers */}
            {selected && (
              <div className="space-y-6 lg:col-span-8">
                {/* Summary Header */}
                <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="rounded-full bg-[#b6fce1] px-3 py-0.5 font-mono text-xs font-extrabold text-[#0c0f12]">
                        {selected.bookingReference}
                      </span>
                      <h2 className="font-editorial mt-2 text-2xl font-bold text-[#0c0f12]">
                        {selected.leadFullName}
                      </h2>
                      <p className="text-xs text-[#46636c]">
                        {selected.leadEmail} • {selected.leadPhone}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={selected.paymentStatus} />
                      <StatusBadge status={selected.operationalStatus} />
                      <button
                        type="button"
                        onClick={() => setShowMap((v) => !v)}
                        className="rounded-full border border-[#0c0f12] px-3.5 py-1 text-xs font-bold text-[#0c0f12]"
                      >
                        {showMap ? "Hide Route Map" : "Show Route Map"}
                      </button>
                    </div>
                  </div>

                  {showMap && (
                    <div className="mt-5">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0c0f12]">
                          Booked Route Map
                        </span>
                        <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0c0f12]">
                          {bookedDestinations.length > 0
                            ? `${bookedDestinations.length} stops plotted`
                            : "Route plotted"}
                        </span>
                      </div>
                      <SriLankaRouteMap
                        destinationsCsv={routeCities}
                        showRoute={isTripBooked}
                        heightClass="h-[320px]"
                      />
                    </div>
                  )}

                  <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#123a4a]/10 pt-5 text-xs sm:grid-cols-3">
                    <div>
                      <span className="text-[#46636c]">Total Booking</span>
                      <p className="mt-0.5 text-base font-extrabold text-[#0c0f12]">
                        ${selected.totalAmountUsd.toFixed(2)} USD
                      </p>
                    </div>
                    <div>
                      <span className="text-[#46636c]">Amount Paid</span>
                      <p className="mt-0.5 text-base font-extrabold text-[#123a4a]">
                        ${selected.paidAmountUsd.toFixed(2)} USD
                      </p>
                    </div>
                    <div>
                      <span className="text-[#46636c]">Balance Due</span>
                      <p className="mt-0.5 text-base font-extrabold text-[#0c0f12]">
                        ${selected.balanceDueUsd.toFixed(2)} USD
                      </p>
                    </div>
                  </div>

                  {/* Interactive Change Request / Review Drawer */}
                  <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#123a4a]/10 pt-5">
                    <button
                      type="button"
                      onClick={() =>
                        setDrawerMode((m) => (m === "change" ? "none" : "change"))
                      }
                      className="rounded-full border border-[#0c0f12] px-4 py-2 text-xs font-bold text-[#0c0f12] hover:bg-[#0c0f12] hover:text-white"
                    >
                      Request a change
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDrawerMode((m) => (m === "review" ? "none" : "review"))
                      }
                      className="rounded-full bg-[#b6fce1] px-4 py-2 text-xs font-extrabold text-[#0c0f12]"
                    >
                      Leave trip review
                    </button>
                  </div>

                  {drawerMode !== "none" && (
                    <form
                      onSubmit={handleActionSubmit}
                      className="mt-4 rounded-2xl bg-[#d8e3e2]/55 p-4 text-xs"
                    >
                      {drawerMode === "change" ? (
                        <>
                          <p className="font-bold text-[#0c0f12]">
                            Request itinerary or date adjustment
                          </p>
                          <p className="mt-0.5 text-[#46636c]">
                            Cancellation & amendment fees follow each
                            supplier&apos;s disclosed snapshot rule.
                          </p>
                          <textarea
                            rows={2}
                            required
                            value={changeNote}
                            onChange={(e) => setChangeNote(e.target.value)}
                            placeholder="Describe the date, pickup time, or guest adjustment..."
                            className="mt-2 w-full rounded-xl border border-[#46636c]/30 bg-white p-2.5 text-[#0c0f12]"
                          />
                        </>
                      ) : (
                        <>
                          <p className="font-bold text-[#0c0f12]">
                            Rate your Sri Lanka experience
                          </p>
                          <div className="mt-2 flex gap-2">
                            {[5, 4, 3, 2, 1].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setReviewRating(star)}
                                className={`rounded-full px-3 py-1 font-bold ${
                                  reviewRating === star
                                    ? "bg-[#0c0f12] text-[#f6ff52]"
                                    : "bg-white text-[#0c0f12]"
                                }`}
                              >
                                {star} ★
                              </button>
                            ))}
                          </div>
                          <textarea
                            rows={2}
                            required
                            value={reviewText}
                            onChange={(e) => setReviewText(e.target.value)}
                            placeholder="Share feedback on your driver, guide, or stay..."
                            className="mt-2 w-full rounded-xl border border-[#46636c]/30 bg-white p-2.5 text-[#0c0f12]"
                          />
                        </>
                      )}
                      <div className="mt-3 flex gap-2">
                        <button
                          type="submit"
                          className="rounded-full bg-[#f6ff52] px-4 py-1.5 font-extrabold text-[#0c0f12]"
                        >
                          Submit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDrawerMode("none")}
                          className="rounded-full px-3 py-1.5 font-semibold text-[#46636c]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Boarding-Pass Supplier Vouchers */}
                <div>
                  <h3 className="mb-3 text-xs font-extrabold tracking-wider text-[#123a4a] uppercase">
                    Supplier Vouchers ({selected.vouchers.length})
                  </h3>
                  <div className="space-y-3">
                    {selected.vouchers.map((v) => (
                      <div
                        key={v.id}
                        className="rounded-3xl bg-[#0c0f12] p-6 text-white shadow-md"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-white/20 pb-4">
                          <div>
                            <span className="text-[10px] font-bold tracking-widest text-[#b6fce1] uppercase">
                              Official Sri Lanka Service Voucher
                            </span>
                            <h4 className="font-editorial mt-1 text-xl font-bold text-white">
                              {v.itemTitle}
                            </h4>
                          </div>
                          <div className="text-right">
                            <span className="inline-block rounded-xl bg-[#f6ff52] px-3 py-1 font-mono text-xs font-black text-[#0c0f12]">
                              {v.voucherCode}
                            </span>
                            <p className="mt-1 text-[11px] text-[#d8e3e2]/70">
                              {v.status}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                          <div>
                            <span className="text-[#d8e3e2]/60">Service Date</span>
                            <p className="mt-0.5 font-bold">{v.serviceDate}</p>
                          </div>
                          <div>
                            <span className="text-[#d8e3e2]/60">Guests / Qty</span>
                            <p className="mt-0.5 font-bold">{v.quantity}</p>
                          </div>
                          <div>
                            <span className="text-[#d8e3e2]/60">Lead Guest</span>
                            <p className="mt-0.5 font-bold">
                              {selected.leadFullName}
                            </p>
                          </div>
                          <div>
                            <span className="text-[#d8e3e2]/60">Issued</span>
                            <p className="mt-0.5 font-bold">
                              {new Date(v.issuedAtUtc).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
