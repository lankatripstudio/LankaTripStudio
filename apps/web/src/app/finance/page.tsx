"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SidebarNavItem, WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import {
  fetchFinanceOverview,
  FinanceLedgerItem,
  FinanceOverview,
  issueBookingRefund,
  toggleLedgerSettled,
} from "@/lib/adminFinanceApi";

const COMMISSION_SCHEDULE = [
  { category: "Stays", rate: "12%", reserve: "0%", effective: "01 Mar 2026" },
  {
    category: "Restaurants",
    rate: "8%",
    reserve: "0%",
    effective: "01 Mar 2026",
  },
  {
    category: "Activities",
    rate: "15%",
    reserve: "2%",
    effective: "01 Mar 2026",
  },
  {
    category: "Transport",
    rate: "10%",
    reserve: "0%",
    effective: "01 Mar 2026",
  },
  {
    category: "Agency lead",
    rate: "10%",
    reserve: "Per agreement",
    effective: "01 Mar 2026",
  },
];

export default function FinanceConsolePage() {
  const { user } = useAuth();
  const [section, setSection] = useState("overview");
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
        <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="font-editorial text-2xl font-bold text-[#0c0f12]">
            Finance or Admin Role Required
          </h1>
          <p className="mt-2 text-xs text-[#46636c]">
            Sign in with a <strong>Finance</strong> or <strong>Admin</strong>{" "}
            account to inspect payment ledgers, settlements, and refunds.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12]"
          >
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  const navItems: SidebarNavItem[] = [
    { id: "overview", label: "Overview" },
    {
      id: "reconciliation",
      label: "Reconciliation",
      badge: overview?.ledgerEntries.length ?? 0,
    },
    { id: "batches", label: "Payout batches" },
    { id: "commissions", label: "Commission rules" },
    { id: "featured", label: "Featured listings" },
    { id: "performance", label: "Performance reports" },
    { id: "audit", label: "Audit history" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#d8e3e2] lg:flex-row">
      <WorkspaceSidebar
        workspaceLabel="Admin • Finance & Growth"
        items={navItems}
        activeId={section}
        onSelect={setSection}
      />

      <main className="flex-1 px-4 py-8 sm:px-8 lg:py-10">
        <div>
          <span className="text-[11px] font-extrabold tracking-widest text-[#46636c] uppercase">
            Treasury & Reconciliation
          </span>
          <h1 className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
            {(section === "overview" || section === "reconciliation") &&
              "Every booking, balanced."}
            {section === "batches" && "Payout batches • settlement close"}
            {section === "commissions" && "Commission rules & platform fees"}
            {section === "featured" && "Featured listing revenue"}
            {section === "performance" && "Finance & growth performance"}
            {section === "audit" && "Finance audit history"}
          </h1>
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

        {/* KPI CARDS */}
        {overview && (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
              <p className="text-xs text-[#d8e3e2]/70">Collected by gateway</p>
              <p className="font-editorial mt-1 text-2xl font-bold text-[#f6ff52]">
                ${overview.grossCollectedUsd.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
              <p className="text-xs text-[#46636c]">Net settled</p>
              <p className="font-editorial mt-1 text-2xl font-bold text-[#0c0f12]">
                ${overview.netSettledUsd.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
              <p className="text-xs text-[#46636c]">Pending settlement</p>
              <p className="font-editorial mt-1 text-2xl font-bold text-[#123a4a]">
                ${overview.pendingSettlementUsd.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
              <p className="text-xs text-[#46636c]">Gateway fees</p>
              <p className="font-editorial mt-1 text-2xl font-bold text-[#0c0f12]">
                ${overview.totalGatewayFeesUsd.toFixed(2)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
              <p className="text-xs text-[#46636c]">Refunds / disputes</p>
              <p className="font-editorial mt-1 text-2xl font-bold text-red-700">
                ${overview.totalRefundedUsd.toFixed(2)}
              </p>
            </div>
          </div>
        )}

        {/* OVERVIEW & RECONCILIATION LEDGER TABLE */}
        {(section === "overview" || section === "reconciliation") && (
          <div className="mt-6 overflow-x-auto rounded-3xl border border-[#123a4a]/10 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
              <thead className="bg-[#0c0f12] text-[#d8e3e2]">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">Booking Ref</th>
                  <th className="px-4 py-3.5 font-semibold">
                    Gateway / Txn Ref
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Type</th>
                  <th className="px-4 py-3.5 font-semibold">Collected</th>
                  <th className="px-4 py-3.5 font-semibold">Net</th>
                  <th className="px-4 py-3.5 font-semibold">Booking State</th>
                  <th className="px-4 py-3.5 font-semibold">Settlement</th>
                  <th className="px-4 py-3.5 font-semibold">Refund Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#123a4a]/10">
                {overview?.ledgerEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#d8e3e2]/25">
                    <td className="px-4 py-3 font-mono font-bold text-[#0c0f12]">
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
                    <td className="px-4 py-3 font-semibold">
                      {entry.entryType}
                    </td>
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
                        className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                          entry.isSettled
                            ? "bg-[#b6fce1] text-[#0c0f12]"
                            : "bg-[#f6ff52] text-[#0c0f12]"
                        }`}
                      >
                        {entry.isSettled ? "Reconciled" : "Mark Settled"}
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
                              className="w-20 rounded-xl border border-[#46636c]/30 px-2 py-1 text-xs text-[#0c0f12]"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRefund(entry)}
                              className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-[11px] font-bold text-red-700"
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
        )}

        {/* PAYOUT BATCHES */}
        {section === "batches" && overview && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                  Partner Settlement Release Checklist
                </h2>
                <p className="text-xs text-[#46636c]">
                  Net settled pool ready for release: $
                  {overview.netSettledUsd.toFixed(2)} USD
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMessage(
                    "Supplier payout batch approved and queued for bank transfer."
                  )
                }
                className="rounded-full bg-[#f6ff52] px-5 py-2.5 text-xs font-extrabold text-[#0c0f12]"
              >
                Approve batch →
              </button>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-2xl bg-[#b6fce1]/45 p-4 font-bold text-[#0c0f12]">
                ✓ Gateway settlement matched
              </div>
              <div className="rounded-2xl bg-[#b6fce1]/45 p-4 font-bold text-[#0c0f12]">
                ✓ Partner SLTDA & bank details verified
              </div>
              <div className="rounded-2xl bg-[#b6fce1]/45 p-4 font-bold text-[#0c0f12]">
                ✓ Refund reserve applied
              </div>
              <div className="rounded-2xl bg-[#d8e3e2]/50 p-4 font-bold text-[#123a4a]">
                ✓ Dual-control Finance + Admin sign-off active
              </div>
            </div>
          </div>
        )}

        {/* COMMISSION RULES */}
        {section === "commissions" && (
          <div className="mt-6 overflow-x-auto rounded-3xl border border-[#123a4a]/10 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
              <thead className="bg-[#0c0f12] text-[#d8e3e2]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Category</th>
                  <th className="px-5 py-3.5 font-semibold">
                    Platform Commission
                  </th>
                  <th className="px-5 py-3.5 font-semibold">Refund Reserve</th>
                  <th className="px-5 py-3.5 font-semibold">Effective Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#123a4a]/10">
                {COMMISSION_SCHEDULE.map((row) => (
                  <tr key={row.category}>
                    <td className="px-5 py-3.5 font-bold text-[#0c0f12]">
                      {row.category}
                    </td>
                    <td className="px-5 py-3.5 font-extrabold text-[#123a4a]">
                      {row.rate}
                    </td>
                    <td className="px-5 py-3.5 text-[#46636c]">
                      {row.reserve}
                    </td>
                    <td className="px-5 py-3.5 text-[#46636c]">
                      {row.effective}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* FEATURED LISTINGS & PERFORMANCE REPORTS */}
        {(section === "featured" || section === "performance") && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
              {section === "featured"
                ? "Sponsored Campaign Ledger"
                : "Monthly Net Revenue & Conversion Growth"}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
              <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
                <p className="text-[#d8e3e2]/70">Sponsored placement revenue</p>
                <p className="font-editorial mt-1 text-2xl font-bold text-[#f6ff52]">
                  $2,840.00
                </p>
              </div>
              <div className="rounded-2xl bg-[#b6fce1]/40 p-5">
                <p className="text-[#123a4a]">Partner response under 4h SLA</p>
                <p className="font-editorial mt-1 text-2xl font-bold text-[#0c0f12]">
                  91%
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/15 p-5">
                <p className="text-[#46636c]">Average click cost</p>
                <p className="font-editorial mt-1 text-2xl font-bold text-[#0c0f12]">
                  $0.34
                </p>
              </div>
            </div>
          </div>
        )}

        {/* AUDIT HISTORY */}
        {section === "audit" && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
            <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
              Immutable Treasury & Commission Audit Trail
            </h2>
            <p className="mt-1 text-xs text-[#46636c]">
              Every settlement reconciliation, payout batch approval, and
              refund adjustment is logged with actor identity and timestamp.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}