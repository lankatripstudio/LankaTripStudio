"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Booking,
  fetchBookingByReference,
  fetchMyBookings,
} from "@/lib/checkoutApi";

const LAST_BOOKING_REF_KEY = "lts_last_booking_ref";

function BookingsContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [lookupRef, setLookupRef] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const refFromUrl =
          searchParams.get("ref") ||
          localStorage.getItem(LAST_BOOKING_REF_KEY);

        const list: Booking[] = [];

        if (user) {
          const my = await fetchMyBookings();
          list.push(...my);
        }

        if (
          refFromUrl &&
          !list.some(
            (b) => b.bookingReference.toLowerCase() === refFromUrl.toLowerCase()
          )
        ) {
          const single = await fetchBookingByReference(refFromUrl);
          if (single) list.unshift(single);
        }

        setBookings(list);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : "Could not load bookings."
        );
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [searchParams, user]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupRef.trim()) return;
    setError(null);
    const found = await fetchBookingByReference(lookupRef.trim());
    if (!found) {
      setError(`No booking found for reference "${lookupRef.trim()}".`);
      return;
    }
    localStorage.setItem(LAST_BOOKING_REF_KEY, found.bookingReference);
    setBookings((prev) =>
      prev.some((b) => b.id === found.id) ? prev : [found, ...prev]
    );
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#b6fce1] px-3 py-1 text-xs font-bold text-[#0c0f12]">
            Confirmed Trips & Vouchers
          </span>
          <h1 className="mt-2 text-3xl font-bold text-[#0c0f12]">
            My Bookings & Digital Vouchers
          </h1>
        </div>

        <form onSubmit={handleLookup} className="flex items-center gap-2">
          <input
            type="text"
            value={lookupRef}
            onChange={(e) => setLookupRef(e.target.value)}
            placeholder="Lookup ref e.g. TL-20481"
            className="rounded-xl border border-[#46636c]/30 bg-white px-3.5 py-2 text-xs text-[#0c0f12]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#0c0f12] px-4 py-2 text-xs font-bold text-[#f6ff52]"
          >
            Find
          </button>
        </form>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-[#46636c]">Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#123a4a]/10 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-bold text-[#0c0f12]">
            No confirmed bookings yet
          </p>
          <p className="mt-1 text-sm text-[#46636c]">
            Complete checkout from your Trip Basket to generate instant digital
            vouchers.
          </p>
          <Link
            href="/plan"
            className="mt-5 inline-block rounded-xl bg-[#0c0f12] px-5 py-2.5 text-xs font-bold text-[#f6ff52]"
          >
            Start Planning
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {bookings.map((booking) => (
            <section
              key={booking.id}
              className="rounded-2xl border border-[#123a4a]/15 bg-white p-6 shadow-sm sm:p-8"
            >
              {/* Booking Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#123a4a]/10 pb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#46636c]">
                    Booking Reference
                  </span>
                  <h2 className="text-2xl font-extrabold text-[#0c0f12]">
                    {booking.bookingReference}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge status={booking.operationalStatus} />
                  <StatusBadge status={booking.paymentStatus} />
                </div>
              </div>

              {/* Financial Summary */}
              <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-[#d8e3e2]/45 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-[#46636c]">Total Booking Value</p>
                  <p className="text-lg font-extrabold text-[#0c0f12]">
                    ${booking.totalAmountUsd.toFixed(2)} {booking.currency}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#46636c]">Amount Paid</p>
                  <p className="text-lg font-extrabold text-[#123a4a]">
                    ${booking.paidAmountUsd.toFixed(2)} {booking.currency}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#46636c]">Remaining Balance Due</p>
                  <p className="text-lg font-extrabold text-[#0c0f12]">
                    ${booking.balanceDueUsd.toFixed(2)} {booking.currency}
                  </p>
                </div>
              </div>

              {/* Digital Vouchers */}
              <div className="mt-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#123a4a]">
                  Issued Digital Vouchers ({booking.vouchers.length})
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {booking.vouchers.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-xl border border-[#123a4a]/15 bg-[#0c0f12] p-5 text-[#d8e3e2]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[#f6ff52] px-3 py-0.5 text-xs font-extrabold text-[#0c0f12]">
                          {v.voucherCode}
                        </span>
                        <span className="text-[11px] text-[#b6fce1]">
                          Supplier Ref: {v.supplierConfirmationRef}
                        </span>
                      </div>
                      <h4 className="mt-3 text-base font-bold text-white">
                        {v.itemTitle}
                      </h4>
                      <p className="mt-1 text-xs text-[#d8e3e2]/80">
                        {v.destination} • Service Date: {v.serviceDate}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Ledger Receipts */}
              <div className="mt-6 border-t border-[#123a4a]/10 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#46636c]">
                  Payment Ledger
                </h3>
                <div className="mt-2 space-y-2">
                  {booking.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between text-xs text-[#123a4a]"
                    >
                      <span>
                        <strong>{p.gatewayProvider}</strong> ({p.entryType}) •{" "}
                        {p.gatewayTransactionRef}
                        {p.maskedCardLast4 ? ` • Card •••• ${p.maskedCardLast4}` : ""}
                      </span>
                      <span className="font-bold text-[#0c0f12]">
                        ${p.amount.toFixed(2)} {p.currency}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

export default function BookingsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-4 py-12">
          <p className="text-sm text-[#46636c]">Loading bookings...</p>
        </main>
      }
    >
      <BookingsContent />
    </Suspense>
  );
}