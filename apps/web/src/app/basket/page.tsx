"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import {
  fetchTripDraft,
  GUEST_DRAFT_KEY,
  TripDraft,
} from "@/lib/planningApi";
import {
  Booking,
  fetchLatestQuote,
  generateQuote,
  Quote,
  submitCheckout,
} from "@/lib/checkoutApi";

export default function TripBasketCheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [confirmedBooking, setConfirmedBooking] =
    useState<Booking | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Additional Traveller Confirmation Details (Final_UI Page 21)
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [nationality, setNationality] = useState("Sri Lanka");
  const [passportName, setPassportName] = useState("");
  const [arrivalFlight, setArrivalFlight] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [dietaryNotes, setDietaryNotes] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(true);

  // Step 2: Payment Options (Final_UI Page 09 / 16)
  const [paymentMode, setPaymentMode] = useState<"Full" | "Deposit">("Full");
  const [gateway, setGateway] = useState<"Stripe" | "PayHere">("Stripe");
  const [cardLast4, setCardLast4] = useState("4242");

  useEffect(() => {
    async function init() {
      const draftId = localStorage.getItem(GUEST_DRAFT_KEY);
      if (!draftId) {
        setLoading(false);
        return;
      }

      try {
        const loadedDraft = await fetchTripDraft(draftId);
        setDraft(loadedDraft);
        if (loadedDraft) {
          setPassportName(loadedDraft.leadFullName);
          if (loadedDraft.items.length > 0) {
            const existingQuote = await fetchLatestQuote(loadedDraft.id);
            if (existingQuote) {
              setQuote(existingQuote);
            } else {
              const created = await generateQuote(loadedDraft.id);
              setQuote(created);
            }
          }
        }
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : "Failed to load trip basket."
        );
      } finally {
        setLoading(false);
      }
    }

    init();
  }, []);

  const handleRefreshQuote = async () => {
    if (!draft) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await generateQuote(draft.id);
      setQuote(updated);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not recalculate quote."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCompletePayment = async () => {
    if (!draft || !quote) return;
    setBusy(true);
    setError(null);

    try {
      const booking = await submitCheckout({
        tripDraftId: draft.id,
        quoteId: quote.id,
        paymentOption: paymentMode,
        gatewayProvider: gateway,
        maskedCardLast4: cardLast4 || "4242",
      });

      setConfirmedBooking(booking);
      setCheckoutStep(3);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Preparing secure checkout...</p>
      </main>
    );
  }

  if (!draft) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="font-editorial text-3xl font-bold text-[#0c0f12]">
            Your trip basket is empty
          </h1>
          <p className="mt-2 text-xs text-[#46636c]">
            Start a Sri Lanka itinerary draft or add experiences from the
            catalog before checking out.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/plan"
              className="rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12]"
            >
              Plan my trip →
            </Link>
            <Link
              href="/explore"
              className="rounded-full border border-[#0c0f12] px-6 py-3 text-xs font-bold text-[#0c0f12]"
            >
              Explore catalog
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const payableToday =
    quote && paymentMode === "Deposit" && (quote.eligibleDepositUsd ?? 0) > 0
      ? quote.eligibleDepositUsd!
      : quote?.totalUsd ?? draft.estimatedTotalUsd;

  return (
    <main className="min-h-screen bg-[#d8e3e2] pb-16">
      {/* Top Checkout Stepper Header */}
      <section className="border-b border-[#123a4a]/10 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#f6ff52] px-3 py-0.5 text-[11px] font-extrabold text-[#0c0f12]">
                CHECKOUT • {draft.referenceCode}
              </span>
              <span className="text-xs font-semibold text-[#46636c]">
                {draft.destinationsCsv} • {draft.nights} nights • {draft.adults}{" "}
                adults
              </span>
            </div>
            <h1 className="font-editorial mt-2 text-2xl font-bold text-[#0c0f12] sm:text-3xl">
              {checkoutStep === 1 && "Review your trip & traveller details."}
              {checkoutStep === 2 && "One trip. One clear total."}
              {checkoutStep === 3 &&
                "Payment received. Your trip is moving ahead."}
            </h1>
          </div>

          {/* 3-Step Indicator */}
          <div className="flex items-center gap-2">
            {[
              { num: 1, label: "1. Review" },
              { num: 2, label: "2. Payment" },
              { num: 3, label: "3. Confirmation" },
            ].map((s) => (
              <span
                key={s.num}
                className={`rounded-full px-4 py-1.5 text-xs font-extrabold ${
                  checkoutStep === s.num
                    ? "bg-[#0c0f12] text-[#f6ff52]"
                    : checkoutStep > s.num
                    ? "bg-[#b6fce1] text-[#0c0f12]"
                    : "bg-[#d8e3e2]/60 text-[#46636c]"
                }`}
              >
                {s.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-6 rounded-2xl border border-red-300 bg-red-50 px-5 py-3.5 text-xs text-red-800">
            {error}
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 1 & STEP 2: MAIN TWO-COLUMN CHECKOUT LAYOUT          */}
        {/* ========================================================= */}
        {checkoutStep !== 3 && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              {/* STEP 1 CONTENT */}
              {checkoutStep === 1 && (
                <>
                  {/* Booking Items Table */}
                  <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between border-b border-[#123a4a]/10 pb-4">
                      <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                        Selected Services ({draft.items.length})
                      </h2>
                      <Link
                        href="/plan"
                        className="text-xs font-bold text-[#123a4a] underline"
                      >
                        Edit trip items
                      </Link>
                    </div>

                    <div className="mt-4 divide-y divide-[#123a4a]/10">
                      {draft.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-4 py-4"
                        >
                          <div>
                            <p className="text-sm font-bold text-[#0c0f12]">
                              {item.title}
                            </p>
                            <p className="text-xs text-[#46636c]">
                              Day {item.dayNumber} • {item.serviceDate} •{" "}
                              {item.destination} • Qty {item.quantity}
                            </p>
                            <p className="mt-1 text-[11px] text-[#123a4a]/80">
                              {item.policySnapshot}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <StatusBadge status={item.supplierStatus} />
                            <span className="text-sm font-extrabold text-[#0c0f12]">
                              ${item.lineTotalUsd.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Additional Traveller Details for Confirmations (Final_UI Page 21) */}
                  <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
                    <span className="text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                      Lead Traveller • Required for Supplier Confirmations
                    </span>
                    <h2 className="font-editorial mt-1 text-xl font-bold text-[#0c0f12]">
                      A few details before payment
                    </h2>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-[#123a4a]">
                          Passport / Full Name
                        </label>
                        <input
                          type="text"
                          value={passportName}
                          onChange={(e) => setPassportName(e.target.value)}
                          placeholder="As printed on passport"
                          className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#123a4a]">
                          Nationality
                        </label>
                        <input
                          type="text"
                          value={nationality}
                          onChange={(e) => setNationality(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#123a4a]">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          value={dateOfBirth}
                          onChange={(e) => setDateOfBirth(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#123a4a]">
                          Arrival Flight (Optional)
                        </label>
                        <input
                          type="text"
                          value={arrivalFlight}
                          onChange={(e) => setArrivalFlight(e.target.value)}
                          placeholder="e.g. UL 504"
                          className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#123a4a]">
                          Pickup / Hotel Address
                        </label>
                        <input
                          type="text"
                          value={pickupAddress}
                          onChange={(e) => setPickupAddress(e.target.value)}
                          placeholder="Bandaranaike Airport (CMB) or Colombo hotel"
                          className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#123a4a]">
                          Dietary / Accessibility Notes
                        </label>
                        <input
                          type="text"
                          value={dietaryNotes}
                          onChange={(e) => setDietaryNotes(e.target.value)}
                          placeholder="Vegetarian, nut allergy, step-free access..."
                          className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2.5 text-xs text-[#0c0f12]"
                        />
                      </div>
                    </div>

                    <label className="mt-5 flex items-start gap-2.5 rounded-2xl bg-[#b6fce1]/30 p-3.5 text-xs text-[#0c0f12]">
                      <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I have reviewed each supplier’s cancellation terms. Items
                        needing manual confirmation are requested immediately
                        after payment and shown separately in My Trips.
                      </span>
                    </label>
                  </div>
                </>
              )}

              {/* STEP 2 CONTENT: PAYMENT CHOICE & GATEWAY */}
              {checkoutStep === 2 && (
                <div className="space-y-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
                  <div>
                    <span className="text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                      How would you like to pay?
                    </span>
                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMode("Full")}
                        className={`rounded-2xl border p-5 text-left transition ${
                          paymentMode === "Full"
                            ? "border-[#0c0f12] bg-[#b6fce1]/35 ring-1 ring-[#0c0f12]"
                            : "border-[#123a4a]/15 bg-white"
                        }`}
                      >
                        <p className="text-sm font-extrabold text-[#0c0f12]">
                          Pay in full now
                        </p>
                        <p className="font-editorial mt-1 text-2xl font-bold text-[#0c0f12]">
                          ${(quote?.totalUsd ?? 0).toFixed(2)} USD
                        </p>
                        <p className="mt-1 text-xs text-[#46636c]">
                          Confirm ready items immediately & unlock vouchers.
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={!quote || (quote.eligibleDepositUsd ?? 0) <= 0}
                        onClick={() => setPaymentMode("Deposit")}
                        className={`rounded-2xl border p-5 text-left transition disabled:opacity-50 ${
                          paymentMode === "Deposit"
                            ? "border-[#0c0f12] bg-[#b6fce1]/35 ring-1 ring-[#0c0f12]"
                            : "border-[#123a4a]/15 bg-white"
                        }`}
                      >
                        <p className="text-sm font-extrabold text-[#0c0f12]">
                          Pay eligible 25% deposit
                        </p>
                        <p className="font-editorial mt-1 text-2xl font-bold text-[#0c0f12]">
                          ${(quote?.eligibleDepositUsd ?? 0).toFixed(2)} USD
                        </p>
                        <p className="mt-1 text-xs text-[#46636c]">
                          Available only where supplier terms allow.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Gateway & Card Token */}
                  <div className="border-t border-[#123a4a]/10 pt-5">
                    <span className="text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                      Select Secure Payment Gateway
                    </span>
                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {(["Stripe", "PayHere"] as const).map((gw) => (
                        <button
                          key={gw}
                          type="button"
                          onClick={() => setGateway(gw)}
                          className={`rounded-2xl border p-4 text-left transition ${
                            gateway === gw
                              ? "border-[#0c0f12] bg-[#0c0f12] text-white"
                              : "border-[#123a4a]/15 bg-white text-[#0c0f12]"
                          }`}
                        >
                          <p className="text-sm font-extrabold">{gw}</p>
                          <p
                            className={`mt-0.5 text-xs ${
                              gateway === gw
                                ? "text-[#b6fce1]"
                                : "text-[#46636c]"
                            }`}
                          >
                            {gw === "Stripe"
                              ? "International Visa / Mastercard / Apple Pay (3-D Secure)"
                              : "Sri Lanka Local Cards, LKR/USD & Mobile Wallets"}
                          </p>
                        </button>
                      ))}
                    </div>

                    <div className="mt-4 max-w-xs">
                      <label className="block text-xs font-semibold text-[#123a4a]">
                        Card Last 4 Digits (Receipt Reference)
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        value={cardLast4}
                        onChange={(e) =>
                          setCardLast4(e.target.value.replace(/\D/g, ""))
                        }
                        className="mt-1 w-full rounded-xl border border-[#46636c]/30 px-3.5 py-2 text-xs font-bold text-[#0c0f12]"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#d8e3e2]/45 p-4 text-xs text-[#123a4a]">
                    <strong>Payment protection:</strong> Card details are
                    collected directly by {gateway}. Lanka Trip Studio never
                    stores raw card numbers.
                  </div>

                  <button
                    type="button"
                    onClick={() => setCheckoutStep(1)}
                    className="text-xs font-bold text-[#46636c] hover:text-[#0c0f12]"
                  >
                    ← Back to Traveller Details
                  </button>
                </div>
              )}
            </div>

            {/* RIGHT STICKY DARK SUMMARY CARD */}
            <div className="lg:col-span-4">
              <div className="sticky top-20 rounded-3xl bg-[#0c0f12] p-6 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-widest text-[#b6fce1] uppercase">
                    Secure Checkout
                  </span>
                  {quote && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleRefreshQuote}
                      className="text-[11px] font-semibold text-[#f6ff52] underline"
                    >
                      Quote v{quote.version} • Refresh
                    </button>
                  )}
                </div>

                <h3 className="font-editorial mt-2 text-2xl font-bold text-white">
                  Price summary
                </h3>

                {quote ? (
                  <div className="mt-5 space-y-2.5 border-y border-white/10 py-4 text-xs">
                    <div className="flex justify-between text-[#d8e3e2]/80">
                      <span>Items subtotal</span>
                      <span>${quote.itemsSubtotalUsd.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[#d8e3e2]/80">
                      <span>Tourism & local taxes</span>
                      <span>${quote.taxesUsd.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[#d8e3e2]/80">
                      <span>Platform service fee</span>
                      <span>${quote.serviceFeeUsd.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between border-t border-white/10 pt-2.5 text-sm font-extrabold text-white">
                      <span>Total USD</span>
                      <span>${quote.totalUsd.toFixed(2)}</span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-[#d8e3e2]/70">
                    Add items in Trip Planner to generate a live quote.
                  </p>
                )}

                <div className="mt-5">
                  <p className="text-[11px] text-[#d8e3e2]/70">
                    Due today ({paymentMode})
                  </p>
                  <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                    ${payableToday.toFixed(2)} USD
                  </p>
                </div>

                {!user ? (
                  <div className="mt-5 rounded-2xl bg-[#1c242b] p-4 text-xs">
                    <p className="font-bold text-[#f6ff52]">
                      Sign in required to issue vouchers
                    </p>
                    <p className="mt-1 text-[#d8e3e2]/80">
                      Your draft {draft.referenceCode} links automatically to
                      your account.
                    </p>
                    <Link
                      href="/login"
                      className="mt-3 inline-block w-full rounded-full bg-[#f6ff52] py-2.5 text-center font-extrabold text-[#0c0f12]"
                    >
                      Sign in to continue →
                    </Link>
                  </div>
                ) : checkoutStep === 1 ? (
                  <button
                    type="button"
                    disabled={!termsAccepted || !quote || draft.items.length === 0}
                    onClick={() => setCheckoutStep(2)}
                    className="mt-6 w-full rounded-full bg-[#f6ff52] py-3.5 text-xs font-extrabold text-[#0c0f12] transition hover:brightness-95 disabled:opacity-50"
                  >
                    Continue to payment →
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy || !quote}
                    onClick={handleCompletePayment}
                    className="mt-6 w-full rounded-full bg-[#f6ff52] py-3.5 text-xs font-extrabold text-[#0c0f12] transition hover:brightness-95 disabled:opacity-50"
                  >
                    {busy
                      ? "Authorizing with Gateway..."
                      : `Pay $${payableToday.toFixed(2)} securely`}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* STEP 3: PAYMENT VERIFIED & RECEIPT (Final_UI Page 18)     */}
        {/* ========================================================= */}
        {checkoutStep === 3 && confirmedBooking && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8 lg:col-span-8">
              <span className="inline-block rounded-full bg-[#b6fce1] px-3.5 py-1 text-xs font-extrabold text-[#0c0f12]">
                ✓ PAYMENT VERIFIED
              </span>
              <h2 className="font-editorial mt-3 text-3xl font-bold text-[#0c0f12]">
                Thanks, {confirmedBooking.leadFullName}. Your trip is in
                progress.
              </h2>
              <p className="mt-1 text-xs text-[#46636c]">
                Booking reference{" "}
                <strong>{confirmedBooking.bookingReference}</strong> • Receipt
                and updates sent to {confirmedBooking.leadEmail}
              </p>

              {/* Issued Vouchers Summary */}
              <div className="mt-6 space-y-3">
                {confirmedBooking.vouchers.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#123a4a]/10 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0c0f12]">
                        {v.itemTitle}
                      </p>
                      <p className="text-xs text-[#46636c]">
                        {v.serviceDate} • {v.destination}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <StatusBadge status={confirmedBooking.operationalStatus} />
                      <span className="rounded-full bg-[#0c0f12] px-3 py-1 font-mono text-xs font-bold text-[#f6ff52]">
                        {v.voucherCode}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/bookings")}
                  className="rounded-full bg-[#0c0f12] px-6 py-3 text-xs font-extrabold text-[#f6ff52]"
                >
                  View My Trips & Digital Vouchers →
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-full border border-[#0c0f12] px-5 py-3 text-xs font-bold text-[#0c0f12]"
                >
                  Download receipt
                </button>
              </div>
            </div>

            {/* Dark Payment Receipt Card */}
            <div className="lg:col-span-4">
              <div className="rounded-3xl bg-[#0c0f12] p-6 text-white shadow-lg">
                <span className="text-[11px] font-bold tracking-widest text-[#b6fce1] uppercase">
                  Payment Receipt
                </span>
                <h3 className="font-editorial mt-2 text-2xl font-bold text-white">
                  Lanka Trip Studio
                </h3>

                <div className="mt-5 space-y-2.5 border-y border-white/10 py-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#d8e3e2]/70">Payment status</span>
                    <span className="font-bold text-[#b6fce1]">Received</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#d8e3e2]/70">Gateway</span>
                    <span className="font-bold">
                      {confirmedBooking.payments[0]?.gatewayProvider ?? gateway}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#d8e3e2]/70">Transaction ID</span>
                    <span className="font-mono text-[11px] text-[#f6ff52]">
                      {confirmedBooking.payments[0]?.gatewayTransactionRef}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 text-sm font-extrabold">
                    <span>Total paid | USD</span>
                    <span className="text-[#f6ff52]">
                      ${confirmedBooking.paidAmountUsd.toFixed(2)}
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-[11px] text-[#d8e3e2]/70">
                  Payment and supplier states remain distinct. Your My Trips
                  record shows each voucher as suppliers confirm.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
