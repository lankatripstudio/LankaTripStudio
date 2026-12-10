"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { ArrivalDaySummary } from "@/components/ArrivalDaySummary";
import { DepartureDaySummary } from "@/components/DepartureDaySummary";
import { BookingInquiryForm } from "@/components/BookingInquiryForm";
import { buildModelCItinerary, MODEL_C_SETUP_KEY, type ModelCSetup } from "@/lib/modelCPlanning";
import { assessNamedRoute } from "@/lib/routePlanning";
import { DEPARTURE_DAY_KEY, DEFAULT_DEPARTURE_DAY, readDepartureDayChoice, type DepartureDayChoice } from "@/lib/departureDay";
import { ARRIVAL_DAY_KEY, DEFAULT_ARRIVAL_DAY, readArrivalDayChoice, type ArrivalDayChoice } from "@/lib/arrivalDay";
import {
  fetchTripDraft,
  GUEST_DRAFT_KEY,
  removeItineraryItem,
  TripDraft,
} from "@/lib/planningApi";
import {
  Booking,
  DEMO_CHECKOUT_ENABLED,
  fetchBookingByReference,
  fetchLatestQuote,
  generateQuote,
  Quote,
  requestItemCancellation,
  submitCheckout,
  submitItemCheckout,
} from "@/lib/checkoutApi";

export default function TripBasketCheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState<TripDraft | null>(null);
  const [marketplaceArrivalDay, setMarketplaceArrivalDay] = useState<ArrivalDayChoice>(DEFAULT_ARRIVAL_DAY);
  const [marketplaceDepartureDay, setMarketplaceDepartureDay] = useState<DepartureDayChoice>(DEFAULT_DEPARTURE_DAY);
  const [hasMarketplaceDepartureChoice, setHasMarketplaceDepartureChoice] = useState(false);
  const [hasMarketplaceArrivalChoice, setHasMarketplaceArrivalChoice] = useState(false);
  const [modelCSetup, setModelCSetup] = useState<ModelCSetup | null>(null);
  const [showModelC, setShowModelC] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [confirmedBooking, setConfirmedBooking] =
    useState<Booking | null>(null);
  const [basketBooking, setBasketBooking] = useState<Booking | null>(null);
  const [selectedPaymentItemId, setSelectedPaymentItemId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
      setMarketplaceArrivalDay(readArrivalDayChoice());
      setMarketplaceDepartureDay(readDepartureDayChoice());
      setHasMarketplaceDepartureChoice(Boolean(localStorage.getItem(DEPARTURE_DAY_KEY)));
      setHasMarketplaceArrivalChoice(Boolean(localStorage.getItem(ARRIVAL_DAY_KEY)));
      try {
        const stored = JSON.parse(localStorage.getItem(MODEL_C_SETUP_KEY) ?? "null");
        if (stored && Array.isArray(stored.bookings) && Array.isArray(stored.cities)) setModelCSetup(stored as ModelCSetup);
      } catch { /* Ignore an invalid local plan. */ }
      if (new URLSearchParams(window.location.search).get("model") === "C") {
        setShowModelC(true); setLoading(false); return;
      }
      const draftId = localStorage.getItem(GUEST_DRAFT_KEY);
      if (!draftId) {
        setLoading(false);
        return;
      }

      try {
        const loadedDraft = await fetchTripDraft(draftId);
        setDraft(loadedDraft);
        if (loadedDraft) {
          setBasketBooking(await fetchBookingByReference(loadedDraft.referenceCode));
          setPassportName(loadedDraft.leadFullName);
          if (loadedDraft.items.length > 0) {
            const existingQuote = await fetchLatestQuote(loadedDraft.id);
            const subtotal = loadedDraft.items.reduce((sum, item) => sum + item.lineTotalUsd, 0);
            const expected = subtotal + Math.round(subtotal * 0.1 * 100) / 100 + Math.round(subtotal * 0.03 * 100) / 100;
            if (existingQuote && Math.abs(existingQuote.totalUsd - expected) < 0.01) {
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
    if (!DEMO_CHECKOUT_ENABLED || !draft || !quote) return;
    setBusy(true);
    setError(null);

    try {
      const booking = selectedPaymentItemId
        ? await submitItemCheckout({ tripDraftId: draft.id, quoteId: quote.id,
            itineraryItemId: selectedPaymentItemId, gatewayProvider: gateway, maskedCardLast4: cardLast4 || "4242" })
        : await submitCheckout({ tripDraftId: draft.id, quoteId: quote.id,
            paymentOption: paymentMode, gatewayProvider: gateway, maskedCardLast4: cardLast4 || "4242" });
      setBasketBooking(booking);
      setDraft(await fetchTripDraft(draft.id));
      if (selectedPaymentItemId && booking.balanceDueUsd > 0) {
        setNotice("Item payment recorded. Your remaining items are saved in the basket.");
        setSelectedPaymentItemId(null);
        setCheckoutStep(1);
      } else {
        setConfirmedBooking(booking);
        setCheckoutStep(3);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!draft) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      const updated = await removeItineraryItem(draft.id, itemId);
      setDraft(updated);
      setQuote(updated.items.length > 0 ? await generateQuote(updated.id) : null);
      setBasketBooking(await fetchBookingByReference(updated.referenceCode));
      setNotice("Item removed. The rest of your saved plan is still here.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not remove item."); }
    finally { setBusy(false); }
  };

  const handleRequestCancellation = async (itemId: string) => {
    if (!basketBooking) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      const message = await requestItemCancellation(basketBooking.bookingReference, itemId);
      setBasketBooking(await fetchBookingByReference(basketBooking.bookingReference));
      setNotice(message);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not request cancellation."); }
    finally { setBusy(false); }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading your trip basket…</p>
      </main>
    );
  }

  if (showModelC && modelCSetup) {
    const modelCDays = buildModelCItinerary(modelCSetup, marketplaceArrivalDay, marketplaceDepartureDay);
    const route = assessNamedRoute(modelCSetup.cities, modelCDays.length);
    return <main className="min-h-screen bg-[#d8e3e2] px-4 py-12 text-[#0d2b2a]">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-editorial text-3xl font-bold">Model C trip basket</h1>
        <p className="mt-2 text-sm">{modelCSetup.arrivalDate} to {modelCSetup.departureDate} · {modelCSetup.bookings.length} selected bookings</p>
        <div className="mt-5"><ArrivalDaySummary choice={marketplaceArrivalDay} /></div>
        <div className="mt-3"><DepartureDaySummary choice={marketplaceDepartureDay} city={modelCDays.at(-1)?.city || "Colombo"} /></div>
        <section className="mt-6 rounded-3xl bg-white p-6">
          <h2 className="font-editorial text-xl font-bold">Selected experiences</h2>
          {modelCSetup.bookings.length ? <ul className="mt-3 space-y-2">{modelCSetup.bookings.map((item) =>
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm">
              <span>Day {item.dayNumber} · {item.title} · {item.city} · {item.date}</span>
              <button type="button" onClick={() => { const next = { ...modelCSetup, bookings: modelCSetup.bookings.filter((booking) => booking.id !== item.id) };
                localStorage.setItem(MODEL_C_SETUP_KEY, JSON.stringify(next)); setModelCSetup(next); }}
                className="text-xs font-bold text-red-700">Remove</button>
            </li>)}</ul> : <p className="mt-3 text-sm">No bookings selected yet. Your route is ready for an agency inquiry.</p>}
        </section>
        <section className="mt-6 rounded-3xl bg-white p-6">
          <h2 className="font-editorial text-xl font-bold">Day-by-day itinerary</h2>
          <div className="mt-3 space-y-3">{modelCDays.map((day) => <article key={day.dayNumber} className="rounded-xl border p-4 text-sm">
            <h3 className="font-bold">Day {day.dayNumber} · {day.title} · {day.city}</h3>
            <p className="mt-1">{day.date}: {day.morning} {day.afternoon} {day.evening}</p>
          </article>)}</div>
        </section>
        {modelCDays.length > 0 && <div className="mt-6 rounded-3xl bg-[#0d2b2a] p-6 text-white">
          <h2 className="font-editorial text-xl font-bold">Ask an agency to arrange this route</h2>
          <BookingInquiryForm label="Send itinerary inquiry" initialFullName={modelCSetup.fullName} initialEmail={modelCSetup.email}
            initialPhone={modelCSetup.phone} initialArrivalDate={modelCSetup.arrivalDate} initialDepartureDate={modelCSetup.departureDate}
            arrivalDay={marketplaceArrivalDay} departureDay={marketplaceDepartureDay}
            planDetails={{ interests: [], activities: [...new Set(modelCDays.flatMap((day) => day.activities))].slice(0, 30),
              cities: route.ordered.map((city) => city.name), days: modelCDays.map((day) => ({ dayNumber: day.dayNumber,
                date: day.date, city: day.city, morning: day.morning, afternoon: day.afternoon, evening: day.evening })) }}
            className="mt-4 rounded-full bg-[#b6fce1] px-5 py-3 text-xs font-bold text-[#0d2b2a]" />
        </div>}
        <Link href="/explore" className="mt-6 inline-block rounded-full bg-white px-5 py-3 text-sm font-bold">Edit Model C trip</Link>
      </div>
    </main>;
  }

  if (!draft) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="font-editorial text-3xl font-bold text-[#0c0f12]">
            Your trip basket is empty
          </h1>
          <p className="mt-2 text-xs text-[#46636c]">
            Start a Sri Lanka itinerary draft or add experiences from the catalog.
          </p>
          {hasMarketplaceArrivalChoice && <div className="mt-5 text-left"><ArrivalDaySummary choice={marketplaceArrivalDay} /></div>}
          {hasMarketplaceDepartureChoice && <div className="mt-3 text-left"><DepartureDaySummary choice={marketplaceDepartureDay} city="your final city" /></div>}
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

  const selectedPaymentItem = draft.items.find((item) => item.id === selectedPaymentItemId);
  const remainingDue = Math.max(0, (quote?.totalUsd ?? draft.estimatedTotalUsd) - (basketBooking?.paidAmountUsd ?? 0));
  const payableToday = selectedPaymentItem
    ? Math.min(remainingDue, Math.round(selectedPaymentItem.lineTotalUsd * 1.13 * 100) / 100)
    : quote && paymentMode === "Deposit" && (quote.eligibleDepositUsd ?? 0) > 0
      ? Math.min(remainingDue, quote.eligibleDepositUsd!)
      : remainingDue;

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
              {checkoutStep === 2 && (selectedPaymentItem ? `Pay for ${selectedPaymentItem.title}.` : "Review the remaining trip total.")}
              {checkoutStep === 3 &&
                "Demo payment recorded."}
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
        <div className="mb-6"><ArrivalDaySummary choice={draft} /></div>
        <div className="mb-6"><DepartureDaySummary choice={draft} city={draft.destinationsCsv.split(",").at(-1)?.trim() || "Colombo"} /></div>
        {error && (
          <div className="mb-6 rounded-2xl border border-red-300 bg-red-50 px-5 py-3.5 text-xs text-red-800">
            {error}
          </div>
        )}
        {notice && <p role="status" className="mb-6 rounded-2xl bg-[#b6fce1] px-5 py-3.5 text-xs font-bold text-[#123a4a]">{notice}</p>}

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
                            {basketBooking?.vouchers.some((voucher) => voucher.itineraryItemId === item.id) ?
                              basketBooking.cancellationRequestedItemIds?.includes(item.id)
                                ? <span className="text-xs font-bold text-[#123a4a]">Cancellation requested</span>
                                : <button type="button" disabled={busy} onClick={() => handleRequestCancellation(item.id)}
                                    className="text-xs font-bold text-red-700 underline disabled:opacity-50">Request cancellation</button> : <>
                                <button type="button" disabled={busy} onClick={() => handleRemoveItem(item.id)}
                                  className="text-xs font-bold text-red-700 underline disabled:opacity-50">Remove / Cancel Item</button>
                                {DEMO_CHECKOUT_ENABLED && <button type="button" disabled={busy || !user || !termsAccepted || !quote} onClick={() => {
                                  setSelectedPaymentItemId(item.id); setPaymentMode("Full"); setCheckoutStep(2); setNotice(null);
                                }} className="rounded-full bg-[#f6ff52] px-3 py-2 text-xs font-extrabold text-[#0c0f12] disabled:opacity-50">Test Item Payment</button>}
                              </>}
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
                      Traveller details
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
              {DEMO_CHECKOUT_ENABLED && checkoutStep === 2 && (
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
                          ${selectedPaymentItem ? payableToday.toFixed(2) : remainingDue.toFixed(2)} USD
                        </p>
                        <p className="mt-1 text-xs text-[#46636c]">
                          Confirm ready items immediately & unlock vouchers.
                        </p>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(selectedPaymentItem) || !quote || (quote.eligibleDepositUsd ?? 0) <= 0}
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
                      Select Demo Payment Provider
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
                    <strong>Demo checkout:</strong> This flow records a simulated payment; it does not charge a card or connect to {gateway}.
                  </div>

                  <button
                    type="button"
                    onClick={() => setCheckoutStep(1)}
                    className="text-xs font-bold text-[#46636c] hover:text-[#0c0f12]"
                  >
                    ← Back to Traveller Details
                  </button>
                  <button type="button" onClick={() => { setCheckoutStep(1); setNotice("Your saved basket is ready whenever you return."); }}
                    className="ml-4 text-xs font-bold text-[#123a4a] underline">Save for later</button>
                </div>
              )}
            </div>

            {/* RIGHT STICKY DARK SUMMARY CARD */}
            <div className="lg:col-span-4">
              <div className="sticky top-20 rounded-3xl bg-[#0c0f12] p-6 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-widest text-[#b6fce1] uppercase">
                    {DEMO_CHECKOUT_ENABLED ? "Demo Checkout" : "Trip Estimate"}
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
                  {basketBooking && <div className="flex justify-between text-[#d8e3e2]/80"><span>Already recorded</span><span>${basketBooking.paidAmountUsd.toFixed(2)}</span></div>}
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-[#d8e3e2]/70">
                    Add items in Trip Planner to generate a live quote.
                  </p>
                )}

                <div className="mt-5">
                  <p className="text-[11px] text-[#d8e3e2]/70">
                    {DEMO_CHECKOUT_ENABLED ? `Demo payment (${paymentMode})` : "Estimated balance"}
                  </p>
                  <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                    ${payableToday.toFixed(2)} USD
                  </p>
                </div>

                {!DEMO_CHECKOUT_ENABLED ? (
                  <p className="mt-5 rounded-2xl bg-[#1c242b] p-4 text-xs">Online payments are currently unavailable. Contact the provider to confirm booking and cancellation terms.</p>
                ) : !user ? (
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
                    disabled={!termsAccepted || !quote || draft.items.length === 0 || remainingDue <= 0}
                    onClick={() => { setSelectedPaymentItemId(null); setCheckoutStep(2); }}
                    className="mt-6 w-full rounded-full bg-[#f6ff52] py-3.5 text-xs font-extrabold text-[#0c0f12] transition hover:brightness-95 disabled:opacity-50"
                  >
                    Test Trip Payment →
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy || !quote}
                    onClick={handleCompletePayment}
                    className="mt-6 w-full rounded-full bg-[#f6ff52] py-3.5 text-xs font-extrabold text-[#0c0f12] transition hover:brightness-95 disabled:opacity-50"
                  >
                    {busy
                      ? "Recording demo payment..."
                      : `Record $${payableToday.toFixed(2)} demo payment`}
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
                ✓ DEMO PAYMENT RECORDED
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
                    <span className="font-bold text-[#b6fce1]">Recorded in demo</span>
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
