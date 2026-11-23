"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import {
  fetchFinanceOverview,
  FinanceLedgerItem,
  FinanceOverview,
  issueBookingRefund,
  toggleLedgerSettled,
} from "@/lib/adminFinanceApi";

export default function FinanceConsolePage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<FinanceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refundInputs, setRefundInputs] = useState<Record<string, string>>({});

  const isAuthorized =
    user?.roles.includes("Finance") || user?.roles.includes("Admin");

  const loadFinance = async () => {
    const data = await fetchFinanceOverview();
    setOverview(data);
  };

  useEffect(() => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }

    loadFinance()
      .catch((err: unknown) =>
        setError(
          err instanceof Error ? err.message : "Failed to load finance console."
        )
      )
      .finally(() => setLoading(false));
  }, [isAuthorized]);

  const handleToggleSettled = async (entry: FinanceLedgerItem) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await toggleLedgerSettled(entry.id);
      await loadFinance();
      setMessage(
        `Updated settlement status for ${entry.gatewayTransactionRef}.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = async (entry: FinanceLedgerItem) => {
    const rawAmt = refundInputs[entry.id];
    const amt = rawAmt ? Number(rawAmt) : entry.amount;
    if (!amt || amt <= 0) return;

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await issueBookingRefund(
        entry.bookingId,
        amt,
        "Finance console refund adjustment"
      );
      await loadFinance();
      setMessage(
        `Recorded $${amt.toFixed(2)} USD refund for ${entry.bookingReference}.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Refund failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading Finance Console...</p>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="text-2xl font-bold text-[#0c0f12]">
            Finance or Admin Role Required
          </h1>
          <p className="mt-2 text-sm text-[#46636c]">
            Sign in with a <strong>Finance</strong> or <strong>Admin</strong>{" "}
            account to inspect payment ledgers, settlements, and refunds.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-[#0c0f12] px-5 py-2.5 text-xs font-bold text-[#f6ff52]"
          >
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <span className="inline-block rounded-full bg-[#b6fce1] px-3 py-1 text-xs font-bold text-[#0c0f12]">
          Treasury & Reconciliation
        </span>
        <h1 className="mt-2 text-3xl font-bold text-[#0c0f12]">
          Finance & Settlement Console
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

      {/* KPI Cards */}
      {overview && (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
            <p className="text-xs text-[#d8e3e2]/70">Gross Collected</p>
            <p className="mt-1 text-2xl font-extrabold text-[#f6ff52]">
              ${overview.grossCollectedUsd.toFixed(2)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
            <p className="text-xs text-[#46636c]">Net Settled</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0c0f12]">
              ${overview.netSettledUsd.toFixed(2)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
            <p className="text-xs text-[#46636c]">Pending Settlement</p>
            <p className="mt-1 text-2xl font-extrabold text-[#123a4a]">
              ${overview.pendingSettlementUsd.toFixed(2)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
            <p className="text-xs text-[#46636c]">Gateway Fees</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0c0f12]">
              ${overview.totalGatewayFeesUsd.toFixed(2)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
            <p className="text-xs text-[#46636c]">Total Refunded</p>
            <p className="mt-1 text-2xl font-extrabold text-red-700">
              ${overview.totalRefundedUsd.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {/* Ledger Table */}
      <div className="mt-8 overflow-x-auto rounded-2xl border border-[#123a4a]/10 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
          <thead className="bg-[#0c0f12] text-[#d8e3e2]">
            <tr>
              <th className="px-4 py-3 font-semibold">Booking Ref</th>
              <th className="px-4 py-3 font-semibold">Gateway / Txn Ref</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">Net</th>
              <th className="px-4 py-3 font-semibold">Booking Status</th>
              <th className="px-4 py-3 font-semibold">Settlement</th>
              <th className="px-4 py-3 font-semibold">Refund Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#123a4a]/10">
            {overview?.ledgerEntries.map((entry) => (
              <tr key={entry.id} className="hover:bg-[#d8e3e2]/25">
                <td className="px-4 py-3 font-bold text-[#0c0f12]">
                  {entry.bookingReference}
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[#0c0f12]">
                    {entry.gatewayProvider}
                  </p>
                  <p className="font-mono text-[11px] text-[#46636c]">
                    {entry.gatewayTransactionRef}
                  </p>
                </td>
                <td className="px-4 py-3 font-semibold">{entry.entryType}</td>
                <td
                  className={`px-4 py-3 font-bold ${
                    entry.amount < 0 ? "text-red-700" : "text-[#0c0f12]"
                  }`}
                >
                  ${entry.amount.toFixed(2)} {entry.currency}
                </td>
                <td className="px-4 py-3 text-[#123a4a]">
                  ${entry.netAmount.toFixed(2)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={entry.bookingPaymentStatus} />
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleSettled(entry)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      entry.isSettled
                        ? "bg-[#b6fce1] text-[#0c0f12]"
                        : "bg-[#f6ff52] text-[#0c0f12]"
                    }`}
                  >
                    {entry.isSettled ? "Settled" : "Mark Settled"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  {entry.entryType !== "Refund" &&
                    entry.bookingPaymentStatus !== "Refunded" && (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.01"
                          placeholder={entry.amount.toFixed(2)}
                          value={refundInputs[entry.id] ?? ""}
                          onChange={(e) =>
                            setRefundInputs((prev) => ({
                              ...prev,
                              [entry.id]: e.target.value,
                            }))
                          }
                          className="w-20 rounded-lg border border-[#46636c]/30 px-2 py-1 text-xs text-[#0c0f12]"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRefund(entry)}
                          className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700"
                        >
                          Refund
                        </button>
                      </div>
                    )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}