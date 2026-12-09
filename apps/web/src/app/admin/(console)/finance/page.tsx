"use client";

import { fetchFinanceOverview, toggleLedgerSettled } from "@/lib/adminFinanceApi";
import { useLoad } from "@/components/admin/useLoad";
import { AdminHeader, DataList, StatCard, Switch } from "@/components/admin/AdminUI";
import { Alert, Badge } from "@/components/ui/Feedback";

const usd = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value || 0);

export default function AdminFinance() {
  const finance = useLoad(fetchFinanceOverview);
  const data = finance.data;
  const toggle = async (id: string) => {
    try { await toggleLedgerSettled(id); await finance.reload(); } catch { /* reload shows the true state */ await finance.reload(); }
  };
  return (
    <>
      <AdminHeader title="Finance" description="Payments recorded by the platform. Partner (affiliate) bookings are paid to the partner and do not appear here." />
      {finance.error && <Alert className="mb-4">{finance.error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Collected" value={data ? usd(data.grossCollectedUsd) : "–"} />
        <StatCard label="Gateway fees" value={data ? usd(data.totalGatewayFeesUsd) : "–"} tone="clay" />
        <StatCard label="Waiting to settle" value={data ? usd(data.pendingSettlementUsd) : "–"} tone="warn" />
        <StatCard label="Refunded" value={data ? usd(data.totalRefundedUsd) : "–"} tone="palm" />
      </div>
      <h2 className="mb-4 mt-10 text-2xl">Ledger</h2>
      <DataList loading={finance.loading} rows={data?.ledgerEntries ?? []} rowKey={(row) => row.id} empty="No payments recorded yet."
        columns={[
          { header: "Booking", mobileLabel: false, cell: (row) => <div><p className="font-mono text-sm font-semibold">{row.bookingReference}</p><p className="text-xs text-ink-faint">{new Date(row.createdAtUtc).toLocaleString("en-GB")}</p></div> },
          { header: "Type", cell: (row) => <Badge tone={row.entryType.toLowerCase().includes("refund") ? "clay" : "lagoon"}>{row.entryType}</Badge> },
          { header: "Amount", cell: (row) => <span className="font-semibold">{usd(row.amount)} <span className="font-normal text-ink-faint">net {usd(row.netAmount)}</span></span> },
          { header: "Settled", className: "md:w-28", cell: (row) => <Switch checked={row.isSettled} label="Settled" onChange={() => toggle(row.id)} /> },
        ]} />
    </>
  );
}
