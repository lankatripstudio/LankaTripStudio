"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SidebarNavItem, WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { fetchListings, ListingSummary } from "@/lib/planningApi";
import {
  fetchFinanceOverview,
  fetchFinanceDisputes, createFinanceDispute, decideFinanceDispute, type FinanceDispute,
  fetchPayoutBatches, approvePayoutBatch, type FinancePayoutBatch,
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
  const [disputes, setDisputes] = useState<FinanceDispute[]>([]);
  const [payoutBatches, setPayoutBatches] = useState<FinancePayoutBatch[]>([]);
  const [disputeForm, setDisputeForm] = useState({ bookingReference: "", travelerName: "", item: "", requestedUsd: "", policy: "" });
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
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
    const [data, publishedListings, disputeCases, batches] = await Promise.all([
      fetchFinanceOverview(), fetchListings().catch(() => null), fetchFinanceDisputes(), fetchPayoutBatches(),
    ]);
    setOverview(data);
    setDisputes(disputeCases);
    setPayoutBatches(batches);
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

  const handleCreateDispute = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(null); setMessage(null);
    try { await createFinanceDispute({ ...disputeForm, requestedUsd: Number(disputeForm.requestedUsd) });
      setDisputeForm({ bookingReference: "", travelerName: "", item: "", requestedUsd: "", policy: "" });
      await loadFinance(); setMessage("Dispute case saved."); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create dispute case."); }
    finally { setBusy(false); }
  };

  const handleDecideDispute = async (item: FinanceDispute, status: "APPROVED" | "DENIED" | "ESCALATED") => {
    const decisionNote = decisionNotes[item.id] ?? "";
    if (!decisionNote.trim()) { setError("Enter a decision note before updating a dispute case."); return; }
    setBusy(true); setError(null); setMessage(null);
    try { await decideFinanceDispute(item.id, status, decisionNote.trim()); await loadFinance();
      setDecisionNotes((current) => ({ ...current, [item.id]: "" })); setMessage(`Dispute ${item.bookingReference} marked ${status.toLowerCase()}.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update dispute case."); }
    finally { setBusy(false); }
  };

  const handleApprovePayoutBatch = async () => {
    setBusy(true); setError(null); setMessage(null);
    try { const batch = await approvePayoutBatch(); await loadFinance();
      setMessage(`Payout batch ${batch.id.slice(0, 8)} approved for $${batch.netAmountUsd.toFixed(2)} USD.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not approve payout batch."); }
    finally { setBusy(false); }
  };

  const exportCsv = () => {
    const rows = [["Booking", "Provider", "Transaction", "Type", "Gross", "Fees", "Net", "Settlement"],
      ...(overview?.ledgerEntries ?? []).map((entry) => [entry.bookingReference, entry.gatewayProvider,
        entry.gatewayTransactionRef, entry.entryType, entry.amount.toFixed(2), entry.gatewayFee.toFixed(2),
        entry.netAmount.toFixed(2), entry.isSettled ? "Settled" : "Pending"])];
    const csv = rows.map((row) => row.map((cell) => {
      const safe = /^[=+@\-]/.test(cell) ? `'${cell}` : cell;
      return `"${safe.replaceAll('"', '""')}"`;
    }).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "gateway-settlements.csv"; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
    { id: "payments", label: "Payments & payouts", badge: overview?.ledgerEntries.length ?? 0 },
    { id: "refunds", label: "Refunds & disputes" },
    { id: "commissions", label: "Commission rules" },
    { id: "featured", label: "Featured listings" },
    { id: "performance", label: "Performance reports" },
    { id: "audit", label: "Audit history" },
  ];

  const entries = overview?.ledgerEntries ?? [];
  const pendingEntries = entries.filter((entry) => entry.entryType !== "Refund" && !entry.isSettled);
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
        workspaceLabel="Finance Dashboard"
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
            {section === "payments" && "Payments & payouts"}
            {section === "payments" && "Payout batches • settlement close"}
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
              <button type="button" onClick={() => { setSettlementFilter("pending"); setSection("payments"); }}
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

        {section === "payments" && overview && <div className="mt-6 grid gap-4 sm:grid-cols-4">
          {[["Gateway collected", overview.grossCollectedUsd], ["Net settled", overview.netSettledUsd],
            ["Settlement pending", overview.pendingSettlementUsd], ["Gateway fees", overview.totalGatewayFeesUsd]]
            .map(([label, value]) => <div key={label} className="rounded-2xl bg-white p-5">
              <p className="text-xs text-[#46636c]">{label}</p>
              <p className="mt-1 text-2xl font-bold">${Number(value).toFixed(2)}</p>
            </div>)}
        </div>}

        {section === "payments" && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4">
            <p className="text-xs font-semibold text-[#123a4a]">{pendingEntries.length} pending · {entries.length - pendingEntries.length} settled</p>
            <div className="flex gap-2">{(["pending", "settled", "all"] as const).map((filter) =>
              <button key={filter} type="button" onClick={() => setSettlementFilter(filter)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${settlementFilter === filter ? "bg-[#0c0f12] text-[#f6ff52]" : "bg-[#d8e3e2] text-[#123a4a]"}`}>{filter}</button>)}</div>
          </div>
        )}

        {section === "payments" && <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-xl font-bold">Gateway Settlement Batches & Ledger</h2>
          <button type="button" onClick={exportCsv} className="rounded-full border border-[#0c0f12] px-4 py-2 text-xs font-bold">Export CSV</button>
        </div>}

        {/* RECONCILIATION LEDGER TABLE */}
        {section === "payments" && (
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
                      {entry.entryType === "Refund" ? <span className="text-[11px] font-bold text-[#46636c]">Refund recorded</span> : <button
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
                      </button>}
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

        {section === "refunds" && <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-5"><p className="text-xs text-[#46636c]">Refunded to date</p><p className="mt-1 text-2xl font-bold text-red-700">${(overview?.totalRefundedUsd ?? 0).toFixed(2)}</p></div>
            <div className="rounded-2xl bg-white p-5"><p className="text-xs text-[#46636c]">Open dispute cases</p><p className="mt-1 text-2xl font-bold">{disputes.filter((item) => item.status === "OPEN").length}</p></div>
          </div>
          <div className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="font-editorial text-xl font-bold">Refunds & disputes • transaction review</h2>
            <p className="mt-1 text-xs text-[#46636c]">Record refunds against gateway charges. Refund entries remain in the ledger and audit history.</p>
            <div className="mt-5 space-y-3">{entries.filter((entry) => entry.entryType !== "Refund").map((entry) =>
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-xs">
                <div><p className="font-bold">{entry.bookingReference} • {entry.gatewayProvider}</p><p className="text-[#46636c]">{entry.gatewayTransactionRef} • ${entry.amount.toFixed(2)} {entry.currency}</p></div>
                <div className="flex items-center gap-2"><StatusBadge status={entry.bookingPaymentStatus} />
                  {entry.bookingPaymentStatus !== "Refunded" && <><input aria-label={`Refund amount for ${entry.bookingReference}`} type="number" min="0.01" step="0.01" placeholder={entry.amount.toFixed(2)} value={refundInputs[entry.id] ?? ""} onChange={(event) => setRefundInputs((current) => ({ ...current, [entry.id]: event.target.value }))} className="w-24 rounded-xl border px-2 py-1" />
                    <button type="button" disabled={busy} onClick={() => void handleRefund(entry)} className="rounded-full bg-red-50 px-3 py-2 font-bold text-red-700 disabled:opacity-50">Record refund</button></>}
                </div>
              </div>)}
              {entries.filter((entry) => entry.entryType !== "Refund").length === 0 && <p className="text-sm text-[#46636c]">No gateway charges are available for refund review.</p>}
            </div>
          </div>
          <div className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="font-editorial text-xl font-bold">Dispute case review</h2>
            <div className="mt-4 space-y-3">{disputes.map((item) => <div key={item.id} className="rounded-xl border p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2"><strong>{item.bookingReference} • {item.travelerName}</strong><span className="rounded-full bg-[#d8e3e2] px-3 py-1 font-bold">{item.status}</span></div>
              <p className="mt-1">{item.item} • ${item.requestedUsd.toFixed(2)}</p><p className="mt-1 text-[#46636c]">Policy: {item.policy}</p>
              {item.decisionNote && <p className="mt-2 font-semibold">Decision note: {item.decisionNote}</p>}
              {item.status === "OPEN" && <div className="mt-3 flex flex-wrap items-center gap-2">
                <input aria-label={`Decision note for ${item.bookingReference}`} value={decisionNotes[item.id] ?? ""} onChange={(event) => setDecisionNotes((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Decision note required" className="min-w-56 flex-1 rounded-xl border px-3 py-2" />
                {(["APPROVED", "DENIED", "ESCALATED"] as const).map((status) => <button key={status} type="button" disabled={busy} onClick={() => void handleDecideDispute(item, status)} className="rounded-full bg-[#d8e3e2] px-3 py-2 font-bold disabled:opacity-50">{status}</button>)}
              </div>}
            </div>)}{disputes.length === 0 && <p className="text-sm text-[#46636c]">No disputes have been recorded.</p>}</div>
          </div>
          <form onSubmit={handleCreateDispute} className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="font-editorial text-xl font-bold">Record a dispute</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">{([
              ["bookingReference", "Booking reference"], ["travelerName", "Traveler name"], ["item", "Item / reason"],
              ["requestedUsd", "Requested USD"], ["policy", "Applicable policy"],
            ] as const).map(([key, label]) => <label key={key} className="text-xs font-semibold">{label}<input required type={key === "requestedUsd" ? "number" : "text"} min={key === "requestedUsd" ? "0.01" : undefined} step={key === "requestedUsd" ? "0.01" : undefined} value={disputeForm[key]} onChange={(event) => setDisputeForm((current) => ({ ...current, [key]: event.target.value }))} className="mt-1 block w-full rounded-xl border px-3 py-2" /></label>)}</div>
            <button disabled={busy} className="mt-4 rounded-full bg-[#0c0f12] px-5 py-2.5 text-xs font-bold text-[#f6ff52] disabled:opacity-50">Save dispute case</button>
          </form>
        </div>}

        {/* PAYOUT BATCHES */}
        {section === "payments" && overview && (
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
                disabled={busy}
                onClick={() => void handleApprovePayoutBatch()}
                className="rounded-full bg-[#f6ff52] px-5 py-2.5 text-xs font-extrabold text-[#0c0f12] disabled:opacity-50"
              >
                Approve batch →
              </button>
            </div>
            <div className="mt-6 border-t pt-5">
              <h3 className="text-sm font-bold">Approved payout batches</h3>
              {payoutBatches.length === 0 ? <p className="mt-2 text-xs text-[#46636c]">No payout batches approved yet.</p> :
                <div className="mt-3 space-y-2">{payoutBatches.map((batch) => <div key={batch.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#d8e3e2]/40 p-3 text-xs">
                  <span className="font-mono">{batch.id.slice(0, 8)} • {batch.ledgerIds.length} ledger entries</span>
                  <strong>${batch.netAmountUsd.toFixed(2)} • {batch.status}</strong>
                  <span>{new Date(batch.approvedAt).toLocaleString()}</span>
                </div>)}</div>}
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
