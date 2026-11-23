"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { fetchTripDraft, TripDraft } from "@/lib/planningApi";
import { generateQuote } from "@/lib/checkoutApi";
import {
  claimPlannerTrip,
  dispatchSlaChecks,
  fetchPlannerTrips,
  PlannerTripSummary,
  updatePlannerItem,
} from "@/lib/partnerApi";

export default function PlannerWorkbenchPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [trips, setTrips] = useState<PlannerTripSummary[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<TripDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rateEdits, setRateEdits] = useState<Record<string, string>>({});

  const isAuthorized =
    user?.roles.includes("Planner") ||
    user?.roles.includes("Agency") ||
    user?.roles.includes("Admin");

  const loadQueue = async () => {
    const queue = await fetchPlannerTrips();
    setTrips(queue);
    if (queue.length > 0 && !selectedTrip) {
      const detail = await fetchTripDraft(queue[0].id);
      setSelectedTrip(detail);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthorized) {
      setLoading(false);
      return;
    }

    loadQueue()
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load queue.")
      )
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthorized]);

  const handleSelectTrip = async (draftId: string) => {
    setBusy(true);
    setMessage(null);
    try {
      const detail = await fetchTripDraft(draftId);
      setSelectedTrip(detail);
    } finally {
      setBusy(false);
    }
  };

  const handleClaim = async (draftId: string) => {
    setBusy(true);
    setError(null);
    try {
      await claimPlannerTrip(draftId);
      await loadQueue();
      const detail = await fetchTripDraft(draftId);
      setSelectedTrip(detail);
      setMessage("Trip assigned to your Planner/Agency workbench.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Claim failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDispatchSla = async (draftId: string) => {
    setBusy(true);
    setError(null);
    try {
      await dispatchSlaChecks(draftId);
      await loadQueue();
      const detail = await fetchTripDraft(draftId);
      setSelectedTrip(detail);
      setMessage("4-hour SLA availability checks sent to suppliers.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Dispatch failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmItemRate = async (
    itemId: string,
    defaultRate: number,
    status: string
  ) => {
    if (!selectedTrip) return;
    setBusy(true);
    setError(null);
    try {
      const rate = rateEdits[itemId] ? Number(rateEdits[itemId]) : defaultRate;
      await updatePlannerItem(itemId, rate, status);
      const detail = await fetchTripDraft(selectedTrip.id);
      setSelectedTrip(detail);
      await loadQueue();
      setMessage("Item rate and status updated.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleIssueQuote = async () => {
    if (!selectedTrip) return;
    setBusy(true);
    setError(null);
    try {
      const quote = await generateQuote(selectedTrip.id);
      const detail = await fetchTripDraft(selectedTrip.id);
      setSelectedTrip(detail);
      await loadQueue();
      setMessage(
        `Quote v${quote.version} generated ($${quote.totalUsd.toFixed(
          2
        )} USD) — traveler is now ReadyToBook.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Quote failed.");
    } finally {
      setBusy(false);
    }
  };

  if (authLoading || loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#46636c]">
          Loading Planner & Agency Workbench...
        </p>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="text-2xl font-bold text-[#0c0f12]">
            Planner or Agency Role Required
          </h1>
          <p className="mt-2 text-sm text-[#46636c]">
            Sign in with a <strong>Planner</strong>, <strong>Agency</strong>, or{" "}
            <strong>Admin</strong> account to manage traveler itineraries and
            issue versioned quotes.
          </p>
          <Link
            href="/register"
            className="mt-6 inline-block rounded-xl bg-[#0c0f12] px-5 py-2.5 text-xs font-bold text-[#f6ff52]"
          >
            Register as a Planner / Agency
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <span className="inline-block rounded-full bg-[#b6fce1] px-3 py-1 text-xs font-bold text-[#0c0f12]">
          {user?.roles.join(" • ")} Workspace
        </span>
        <h1 className="mt-2 text-3xl font-bold text-[#0c0f12]">
          Itinerary Operations & Quote Workbench
        </h1>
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

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Traveler Trip Queue */}
        <div className="space-y-3 lg:col-span-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#46636c]">
            Active Trip Drafts ({trips.length})
          </h2>

          {trips.map((t) => {
            const isSelected = selectedTrip?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTrip(t.id)}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? "border-[#0c0f12] bg-[#0c0f12] text-white"
                    : "border-[#123a4a]/10 bg-white text-[#0c0f12] hover:border-[#123a4a]/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isSelected
                        ? "bg-[#f6ff52] text-[#0c0f12]"
                        : "bg-[#d8e3e2] text-[#123a4a]"
                    }`}
                  >
                    {t.referenceCode}
                  </span>
                  <StatusBadge status={t.status} />
                </div>
                <p className="mt-2 text-sm font-bold">{t.destinationsCsv}</p>
                <p
                  className={`mt-1 text-xs ${
                    isSelected ? "text-[#d8e3e2]/80" : "text-[#46636c]"
                  }`}
                >
                  {t.leadFullName} • {t.nights}N • {t.itemsCount} items ($
                  {t.estimatedTotalUsd.toFixed(2)})
                </p>
              </button>
            );
          })}
        </div>

        {/* Right: Selected Itinerary Inspector */}
        <div className="lg:col-span-8">
          {!selectedTrip ? (
            <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-10 text-center">
              <p className="text-sm text-[#46636c]">
                Select a trip draft from the queue to inspect items and issue a
                quote.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#123a4a]/15 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#123a4a]/10 pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-extrabold text-[#0c0f12]">
                      {selectedTrip.referenceCode} —{" "}
                      {selectedTrip.destinationsCsv}
                    </h2>
                    <StatusBadge status={selectedTrip.status} />
                  </div>
                  <p className="mt-1 text-xs text-[#46636c]">
                    Lead: {selectedTrip.leadFullName} ({selectedTrip.leadEmail} •{" "}
                    {selectedTrip.leadPhone}) • Mode: {selectedTrip.selectedPath}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleClaim(selectedTrip.id)}
                    className="rounded-xl border border-[#123a4a]/20 bg-[#d8e3e2]/60 px-3.5 py-2 text-xs font-bold text-[#0c0f12]"
                  >
                    Claim Trip
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDispatchSla(selectedTrip.id)}
                    className="rounded-xl bg-[#123a4a] px-3.5 py-2 text-xs font-bold text-[#b6fce1]"
                  >
                    Send 4h SLA Checks
                  </button>
                  <button
                    type="button"
                    disabled={busy || selectedTrip.items.length === 0}
                    onClick={handleIssueQuote}
                    className="rounded-xl bg-[#f6ff52] px-4 py-2 text-xs font-extrabold text-[#0c0f12]"
                  >
                    Issue Quote
                  </button>
                </div>
              </div>

              {/* Itinerary Line Items */}
              <div className="mt-6 space-y-3">
                {selectedTrip.items.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#46636c]">
                    This trip draft has no itinerary items yet.
                  </p>
                ) : (
                  selectedTrip.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#123a4a]/10 p-4"
                    >
                      <div>
                        <span className="text-[11px] font-bold uppercase text-[#123a4a]">
                          Day {item.dayNumber} • {item.serviceDate} •{" "}
                          {item.destination}
                        </span>
                        <h3 className="text-sm font-bold text-[#0c0f12]">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#46636c]">
                          Qty {item.quantity} × ${item.unitPriceUsd.toFixed(2)}{" "}
                          = ${item.lineTotalUsd.toFixed(2)} USD
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.supplierStatus} />
                        <input
                          type="number"
                          step="0.01"
                          placeholder={item.unitPriceUsd.toFixed(2)}
                          value={rateEdits[item.id] ?? ""}
                          onChange={(e) =>
                            setRateEdits((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          className="w-24 rounded-lg border border-[#46636c]/30 px-2.5 py-1.5 text-xs text-[#0c0f12]"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleConfirmItemRate(
                              item.id,
                              item.unitPriceUsd,
                              "Confirmed"
                            )
                          }
                          className="rounded-lg bg-[#0c0f12] px-3 py-1.5 text-xs font-bold text-[#f6ff52]"
                        >
                          Lock Rate
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#123a4a]/10 pt-4">
                <span className="text-sm font-semibold text-[#46636c]">
                  Current Itinerary Subtotal
                </span>
                <span className="text-xl font-extrabold text-[#0c0f12]">
                  ${selectedTrip.estimatedTotalUsd.toFixed(2)} USD
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}