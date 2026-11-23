"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import {
  fetchTripDraft,
  GUEST_DRAFT_KEY,
  removeItineraryItem,
  TripDraft,
} from "@/lib/planningApi";
import {
  fetchLatestQuote,
  generateQuote,
  Quote,
  submitCheckout,
} from "@/lib/checkoutApi";

const LAST_BOOKING_REF_KEY = "lts_last_booking_ref";

export default function BasketPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Checkout Selection State
  const [paymentOption, setPaymentOption] = useState<"Deposit" | "Full">("Full");
  const [gatewayProvider, setGatewayProvider] = useState<"PayHere" | "Stripe">("Stripe");
  const [cardLast4, setCardLast4] = useState("4242");

  useEffect(() => {
    async function loadBasket() {
      const draftId = localStorage.getItem(GUEST_DRAFT_KEY);
      if (!draftId) {
        setLoading(false);
        return;
      }

      try {
        const loadedDraft = await fetchTripDraft(draftId);
        if (!loadedDraft) {
          localStorage.removeItem(GUEST_DRAFT_KEY);
          setLoading(false);
          return;
        }
        setDraft(loadedDraft);

        if (loadedDraft.items.length > 0) {
          const existingQuote = await fetchLatestQuote(loadedDraft.id);
          if (existingQuote) {
            setQuote(existingQuote);
          } else {
            const freshQuote = await generateQuote(loadedDraft.id);
            setQuote(freshQuote);
          }
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Could not load basket.");
      } finally {
        setLoading(false);
      }
    }
    loadBasket();
  }, []);

  const handleRecalculateQuote = async () => {
    if (!draft) return;
    setProcessing(true);
    setError(null);
    try {
      const updatedQuote = await generateQuote(draft.id);
      setQuote(updatedQuote);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not generate quote.");
    } finally {
      setProcessing(false);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!draft) return;
    setProcessing(true);
    try {
      const updatedDraft = await removeItineraryItem(draft.id, itemId);
      setDraft(updatedDraft);
      if (updatedDraft.items.length > 0) {
        const updatedQuote = await generateQuote(updatedDraft.id);
        setQuote(updatedQuote);
      } else {
        setQuote(null);
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !quote) return;

    setProcessing(true);
    setError(null);
    try {
      const booking = await submitCheckout({
        tripDraftId: draft.id,
        quoteId: quote.id,
        paymentOption,
        gatewayProvider,
        maskedCardLast4: cardLast4 || "4242",
      });

      localStorage.setItem(LAST_BOOKING_REF_KEY, booking.bookingReference);
      localStorage.removeItem(GUEST_DRAFT_KEY);
      router.push(`/bookings?ref=${encodeURIComponent(booking.bookingReference)}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Payment failed.");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading your Trip Basket...</p>
      </main>
    );
  }

  if (!draft || draft.items.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <span className="inline-block rounded-full bg-[#b6fce1] px-3 py-1 text-xs font-bold text-[#0c0f12]">
            Trip Basket
          </span>
          <h1 className="mt-3 text-2xl font-bold text-[#0c0f12]">
            Your Trip Basket is empty
          </h1>
          <p className="mt-2 text-sm text-[#46636c]">
            Start a multi-day itinerary in the Trip Planner or browse curated Sri
            Lanka stays and safaris to build your quote.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/plan"
              className="rounded-xl bg-[#0c0f12] px-5 py-2.5 text-xs font-bold text-[#f6ff52]"
            >
              Open Trip Planner
            </Link>
            <Link
              href="/explore"
              className="rounded-xl border border-[#123a4a]/20 px-5 py-2.5 text-xs font-bold text-[#123a4a]"
            >
              Explore Catalog
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const amountDueNow =
    paymentOption === "Deposit" && quote?.eligibleDepositUsd
      ? quote.eligibleDepositUsd
      : quote?.totalUsd ?? 0;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#f6ff52] px-3 py-1 text-xs font-bold text-[#0c0f12]">
            Reference {draft.referenceCode}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-[#0c0f12]">
            Trip Basket & Checkout
          </h1>
          <p className="mt-1 text-sm text-[#46636c]">
            {draft.destinationsCsv} • {draft.nights} Nights • {draft.adults} Adults
            {draft.children > 0 ? `, ${draft.children} Children` : ""}
          </p>
        </div>
        <StatusBadge status={draft.status} />
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Itemized Itinerary */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0c0f12]">
              Selected Experiences & Stays ({draft.items.length})
            </h2>
            <Link
              href="/plan"
              className="text-xs font-bold text-[#123a4a] underline decoration-[#b6fce1] decoration-2 underline-offset-4"
            >
              + Add more days/items
            </Link>
          </div>

          {draft.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#123a4a]/10 bg-white p-5 shadow-sm"
            >
              <div>
                <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-[11px] font-bold text-[#0c0f12]">
                  Day {item.dayNumber} • {item.serviceDate} • {item.destination}
                </span>
                <h3 className="mt-2 text-base font-bold text-[#0c0f12]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-[#46636c]">
                  {item.quantity} × ${item.unitPriceUsd.toFixed(2)} USD
                </p>
                <p className="mt-2 text-[11px] text-[#123a4a]/75">
                  {item.policySnapshot}
                </p>
              </div>

              <div className="text-right">
                <p className="text-base font-extrabold text-[#0c0f12]">
                  ${item.lineTotalUsd.toFixed(2)}
                </p>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => handleRemoveItem(item.id)}
                  className="mt-2 text-xs font-semibold text-red-700 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Itemized Quote & Payment Gateway */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleCheckout}
            className="sticky top-20 rounded-2xl border border-[#123a4a]/15 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0c0f12]">
                Quote Summary {quote ? `(v${quote.version})` : ""}
              </h2>
              <button
                type="button"
                disabled={processing}
                onClick={handleRecalculateQuote}
                className="text-xs font-bold text-[#123a4a] hover:underline"
              >
                Refresh Quote
              </button>
            </div>

            {quote && (
              <div className="mt-4 space-y-2.5 border-b border-[#123a4a]/10 pb-4 text-sm">
                <div className="flex justify-between text-[#46636c]">
                  <span>Items Subtotal</span>
                  <span>${quote.itemsSubtotalUsd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#46636c]">
                  <span>Tourism Taxes (10%)</span>
                  <span>${quote.taxesUsd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#46636c]">
                  <span>Service Fee (3%)</span>
                  <span>${quote.serviceFeeUsd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-[#46636c]/80">
                  <span>Disclosed Partner Commission</span>
                  <span>${quote.platformCommissionDisclosedUsd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 text-base font-extrabold text-[#0c0f12]">
                  <span>Total Trip Cost</span>
                  <span>${quote.totalUsd.toFixed(2)} USD</span>
                </div>
              </div>
            )}

            {/* Payment Option: Full vs 25% Deposit */}
            {quote && (
              <div className="mt-5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#46636c]">
                  Payment Schedule
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentOption("Full")}
                    className={`rounded-xl border p-3 text-left transition ${
                      paymentOption === "Full"
                        ? "border-[#0c0f12] bg-[#0c0f12] text-white"
                        : "border-[#123a4a]/20 bg-white text-[#123a4a]"
                    }`}
                  >
                    <p className="text-xs font-bold">Pay in Full</p>
                    <p className="mt-0.5 text-sm font-extrabold text-[#b6fce1]">
                      ${quote.totalUsd.toFixed(2)}
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={!quote.eligibleDepositUsd}
                    onClick={() => setPaymentOption("Deposit")}
                    className={`rounded-xl border p-3 text-left transition disabled:opacity-40 ${
                      paymentOption === "Deposit"
                        ? "border-[#0c0f12] bg-[#0c0f12] text-white"
                        : "border-[#123a4a]/20 bg-white text-[#123a4a]"
                    }`}
                  >
                    <p className="text-xs font-bold">25% Deposit</p>
                    <p className="mt-0.5 text-sm font-extrabold text-[#f6ff52]">
                      {quote.eligibleDepositUsd
                        ? `$${quote.eligibleDepositUsd.toFixed(2)}`
                        : "Not eligible"}
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* Gateway Selection */}
            <div className="mt-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#46636c]">
                Payment Gateway
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["Stripe", "PayHere"] as const).map((gw) => (
                  <button
                    key={gw}
                    type="button"
                    onClick={() => setGatewayProvider(gw)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                      gatewayProvider === gw
                        ? "border-[#0c0f12] bg-[#b6fce1] text-[#0c0f12]"
                        : "border-[#123a4a]/20 bg-white text-[#123a4a]"
                    }`}
                  >
                    {gw}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-[#123a4a]">
                Card Last 4 Digits (Sandbox)
              </label>
              <input
                type="text"
                maxLength={4}
                pattern="\d{4}"
                required
                value={cardLast4}
                onChange={(e) => setCardLast4(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#46636c]/30 px-3 py-2 text-sm text-[#0c0f12]"
              />
            </div>

            <button
              type="submit"
              disabled={processing || !quote}
              className="mt-6 w-full rounded-xl bg-[#f6ff52] px-4 py-3.5 text-sm font-extrabold text-[#0c0f12] transition hover:brightness-95 disabled:opacity-60"
            >
              {processing
                ? "Processing Payment..."
                : `Pay $${amountDueNow.toFixed(2)} USD & Issue Vouchers`}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}