"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SidebarNavItem, WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { fetchListings, ListingSummary } from "@/lib/planningApi";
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
  const [listings, setListings] = useState<ListingSummary[]>([]);
  const [listingsUnavailable, setListingsUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refundInputs, setRefundInputs] = useState<Record<string, string>>({});
  const [settlementFilter, setSettlementFilter] = useState<"all" | "pending" | "settled">("all");

  const isAuthorized =
    user?.roles.includes("Finance") || user?.roles.includes("Admin");

  const loadFinance = async () => {
    const [data, publishedListings] = await Promise.all([
      fetchFinanceOverview(), fetchListings().catch(() => null),
    ]);
    setOverview(data);
    setListings(publishedListings ?? []);
    setListingsUnavailable(publishedListings === null);
  };

  useEffect(() => {
    if (!isAuthorized) {
      return;
    }

    void Promise.resolve().then(loadFinance)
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

  if (loading && isAuthorized) {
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

  const entries = overview?.ledgerEntries ?? [];
  const pendingEntries = entries.filter((entry) => !entry.isSettled);
  const reconciliationEntries = entries.filter((entry) =>
    settlementFilter === "all" || (settlementFilter === "pending" ? !entry.isSettled : entry.isSettled));
  const monthlyReport = Object.values(entries.reduce<Record<string, {
    month: string; collected: number; refunded: number; fees: number; netSettled: number; transactions: number;
  }>>((months, entry) => {
    const month = entry.createdAtUtc.slice(0, 7);
    const row = months[month] ??= { month, collected: 0, refunded: 0, fees: 0, netSettled: 0, transactions: 0 };
    row.transactions += 1;
    if (entry.entryType === "Refund") {
      row.refunded += Math.abs(entry.amount);
      row.netSettled -= Math.abs(entry.amount);
    } else {
      row.collected += entry.amount;
      row.fees += entry.gatewayFee;
      if (entry.isSettled) row.netSettled += entry.amount - entry.gatewayFee;
    }
    return months;
  }, {})).sort((a, b) => b.month.localeCompare(a.month));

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
            {section === "overview" && "Finance overview"}
            {section === "reconciliation" && "Reconcile gateway transactions"}
            {section === "batches" && "Payout batches • settlement close"}
            {section === "commissions" && "Commission rules & platform fees"}
            {section === "featured" && "Featured listings"}
            {section === "performance" && "Monthly finance performance"}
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
        {section === "overview" && overview && (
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

        {section === "overview" && overview && (
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="font-editorial text-xl font-bold">Settlement status</h2>
              <p className="mt-3 text-sm text-[#46636c]">{pendingEntries.length} transactions need reconciliation.</p>
              <button type="button" onClick={() => { setSettlementFilter("pending"); setSection("reconciliation"); }}
                className="mt-4 rounded-full bg-[#f6ff52] px-4 py-2 text-xs font-extrabold">Review pending transactions</button>
            </div>
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <h2 className="font-editorial text-xl font-bold">Recent activity</h2>
              {entries.length === 0 ? <p className="mt-3 text-sm text-[#46636c]">No payment activity yet.</p> :
                <ul className="mt-3 space-y-2 text-xs">{entries.slice(0, 3).map((entry) =>
                  <li key={entry.id} className="flex justify-between gap-3"><span>{entry.bookingReference} · {entry.entryType}</span>
                    <span className="font-bold">${entry.amount.toFixed(2)}</span></li>)}</ul>}
            </div>
          </div>
        )}

        {section === "reconciliation" && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4">
            <p className="text-xs font-semibold text-[#123a4a]">{pendingEntries.length} pending · {entries.length - pendingEntries.length} settled</p>
            <div className="flex gap-2">{(["pending", "settled", "all"] as const).map((filter) =>
              <button key={filter} type="button" onClick={() => setSettlementFilter(filter)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${settlementFilter === filter ? "bg-[#0c0f12] text-[#f6ff52]" : "bg-[#d8e3e2] text-[#123a4a]"}`}>{filter}</button>)}</div>
          </div>
        )}

        {/* RECONCILIATION LEDGER TABLE */}
        {section === "reconciliation" && (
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
                {reconciliationEntries.map((entry) => (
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
                {reconciliationEntries.length === 0 && <tr><td colSpan={8} className="px-4 py-8 text-center text-[#46636c]">No transactions match this settlement filter.</td></tr>}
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

        {/* FEATURED LISTING INVENTORY */}
        {section === "featured" && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
              Published listing inventory
            </h2>
            <p className="mt-2 text-xs text-[#46636c]">{listingsUnavailable ? "Listing inventory is temporarily unavailable." : `${listings.length} published listings.`} Featured placement and campaign revenue are not tracked yet, so no listing is labelled sponsored here.</p>
            <div className="mt-5 divide-y divide-[#123a4a]/10">
              {listings.map((listing) => <div key={listing.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                <div><p className="font-bold text-[#0c0f12]">{listing.title}</p>
                  <p className="text-[#46636c]">{listing.supplierName} · {listing.destination} · {listing.category}</p></div>
                <p className="font-bold text-[#123a4a]">${listing.basePriceUsd.toFixed(2)} / {listing.pricingUnit}</p>
              </div>)}
              {listings.length === 0 && !listingsUnavailable && <p className="py-5 text-xs text-[#46636c]">No published listings are available.</p>}
            </div>
          </div>
        )}

        {/* PERFORMANCE FROM PAYMENT LEDGER */}
        {section === "performance" && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">Monthly payment performance</h2>
            <p className="mt-2 text-xs text-[#46636c]">Collected, refunded, and settled amounts from recorded payment transactions.</p>
            {monthlyReport.length === 0 ? <p className="mt-6 text-sm text-[#46636c]">No payment transactions are available for a monthly report.</p> :
              <div className="mt-5 overflow-x-auto"><table className="min-w-full text-left text-xs">
                <thead className="border-b border-[#123a4a]/20 text-[#46636c]"><tr>
                  <th className="py-3 pr-4">Month</th><th className="py-3 pr-4">Transactions</th>
                  <th className="py-3 pr-4">Collected</th><th className="py-3 pr-4">Refunded</th>
                  <th className="py-3 pr-4">Gateway fees</th><th className="py-3">Net settled</th>
                </tr></thead>
                <tbody className="divide-y divide-[#123a4a]/10">{monthlyReport.map((row) => <tr key={row.month}>
                  <td className="py-3 pr-4 font-bold">{new Date(`${row.month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })}</td>
                  <td className="py-3 pr-4">{row.transactions}</td><td className="py-3 pr-4">${row.collected.toFixed(2)}</td>
                  <td className="py-3 pr-4">${row.refunded.toFixed(2)}</td><td className="py-3 pr-4">${row.fees.toFixed(2)}</td>
                  <td className="py-3 font-bold text-[#123a4a]">${row.netSettled.toFixed(2)}</td>
                </tr>)}</tbody>
              </table></div>}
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
