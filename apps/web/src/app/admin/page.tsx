"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SidebarNavItem, WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { BookingInquiryList } from "@/components/BookingInquiryList";
import { AdminCatalogManager } from "@/components/AdminCatalogManager";
import { fetchPlannerTrips, PlannerTripSummary } from "@/lib/partnerApi";
import {
  AdminSupplierItem,
  AuditLogItem,
  fetchAdminSuppliers,
  fetchAuditLogs,
  updateSupplierVerification,
  downloadSupplierAgreementPdf,
} from "@/lib/adminFinanceApi";

interface FeaturedPlacement {
  id: string;
  partner: string;
  slot: string;
  period: string;
  spend: string;
  clicks: string;
  impressions: string;
  status: "Live sponsored" | "Needs review" | "Edits requested";
}

export default function AdminOpsPage() {
  const { user } = useAuth();
  const [section, setSection] = useState("overview");
  const [suppliers, setSuppliers] = useState<AdminSupplierItem[]>([]);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [bookingsQueue, setBookingsQueue] = useState<PlannerTripSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filters & Edits
  const [supplierSearch, setSupplierSearch] = useState("");
  const [queueSearch, setQueueSearch] = useState("");
  const [auditSearch, setAuditSearch] = useState("");
  const [commissionEdits, setCommissionEdits] = useState<Record<string, string>>(
    {}
  );

  // Screen 42: Featured Listings Campaigns
  const [featuredCampaigns, setFeaturedCampaigns] = useState<FeaturedPlacement[]>(
    [
      {
        id: "fc-1",
        partner: "Coastline Stays",
        slot: "Southern Coast search slot",
        period: "1–30 Apr",
        spend: "$420",
        clicks: "1,084",
        impressions: "12,480",
        status: "Live sponsored",
      },
      {
        id: "fc-2",
        partner: "Blue Coast Kayaks",
        slot: "Activity listing sponsored search",
        period: "1–30 Apr",
        spend: "$120 / mo",
        clicks: "—",
        impressions: "—",
        status: "Needs review",
      },
    ]
  );

  // Screen 43: Reports Tab Filter
  const [reportScope, setReportScope] = useState<
    "Platform" | "Partners" | "Traveller experience"
  >("Platform");

  const isAdmin = user?.roles.includes("Admin");

  const loadData = async () => {
    const [supList, logList, queueList] = await Promise.all([
      fetchAdminSuppliers(),
      fetchAuditLogs(80),
      fetchPlannerTrips(),
    ]);
    setSuppliers(supList);
    setLogs(logList);
    setBookingsQueue(queueList);
  };

  useEffect(() => {
    if (!isAdmin) {
      void Promise.resolve().then(() => setLoading(false));
      return;
    }

    void Promise.resolve().then(loadData)
      .catch((err: unknown) =>
        setError(
          err instanceof Error ? err.message : "Failed to load admin data."
        )
      )
      .finally(() => setLoading(false));
  }, [isAdmin]);

  const handleUpdateSupplier = async (
    supplier: AdminSupplierItem,
    nextStatus: string
  ) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const rawPct = commissionEdits[supplier.id];
      const rate = rawPct ? Number(rawPct) / 100 : supplier.commissionRate;

      await updateSupplierVerification(supplier.id, nextStatus, rate);
      await loadData();
      setMessage(
        `Supplier ${supplier.supplierCode} (${supplier.businessName}) marked ${nextStatus}.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = (filename: string, rows: string[][]) => {
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading Operations Admin...</p>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="font-editorial text-2xl font-bold text-[#0c0f12]">
            Admin Role Required
          </h1>
          <p className="mt-2 text-xs text-[#46636c]">
            Sign in with an <strong>Admin</strong> account to verify SLTDA
            suppliers and inspect platform audit trails.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12]"
          >
            Sign In as Admin
          </Link>
        </div>
      </main>
    );
  }

  const pendingSuppliers = suppliers.filter(
    (s) => s.verificationStatus !== "Verified"
  );

  const filteredSuppliers = suppliers.filter(
    (s) =>
      !supplierSearch.trim() ||
      s.businessName.toLowerCase().includes(supplierSearch.toLowerCase()) ||
      s.cityDistrict.toLowerCase().includes(supplierSearch.toLowerCase()) ||
      s.supplierCode.toLowerCase().includes(supplierSearch.toLowerCase())
  );

  const filteredQueue = bookingsQueue.filter(
    (b) =>
      !queueSearch.trim() ||
      b.referenceCode.toLowerCase().includes(queueSearch.toLowerCase()) ||
      b.leadFullName.toLowerCase().includes(queueSearch.toLowerCase()) ||
      b.destinationsCsv.toLowerCase().includes(queueSearch.toLowerCase())
  );

  const filteredLogs = logs.filter(
    (l) =>
      !auditSearch.trim() ||
      l.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
      l.actorRole.toLowerCase().includes(auditSearch.toLowerCase()) ||
      l.entityName.toLowerCase().includes(auditSearch.toLowerCase()) ||
      (l.entityId ?? "").toLowerCase().includes(auditSearch.toLowerCase())
  );

  const navItems: SidebarNavItem[] = [
    { id: "overview", label: "Overview" },
    {
      id: "suppliers",
      label: "Supplier approvals",
      badge: pendingSuppliers.length,
    },
    { id: "queue", label: "Booking queue", badge: bookingsQueue.length },
    { id: "inquiries", label: "Booking inquiries" },
    { id: "featured", label: "Featured listings" },
    { id: "destinations", label: "Destinations & Activities" },
    { id: "visibility", label: "Domains & Visibility" },
    { id: "reports", label: "Reports" },
    { id: "audit", label: "Audit log", badge: logs.length },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#d8e3e2] lg:flex-row">
      <WorkspaceSidebar
        workspaceLabel="Operations Admin"
        items={navItems}
        activeId={section}
        onSelect={setSection}
      />

      <main className="flex-1 px-4 py-8 sm:px-8 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold tracking-widest text-[#46636c] uppercase">
              Operations Admin • Lanka Trip Studio
            </span>
            <h1 className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
              {section === "overview" && "Good morning, team."}
              {section === "suppliers" &&
                "Supplier approvals • verification queue"}
              {section === "queue" && "Booking queue • platform-wide operations"}
              {section === "inquiries" && "Booking inquiries • package preferences"}
              {section === "featured" && "Featured listings • placement review"}
              {section === "destinations" && "Destinations & Activities"}
              {section === "visibility" && "Domains & Visibility"}
              {section === "reports" && "Operations reports"}
              {section === "audit" && "Audit log • sensitive changes"}
            </h1>
          </div>

          {section === "overview" && (
            <button
              type="button"
              onClick={() =>
                downloadCsv("operations-overview.csv", [
                  ["Metric", "Value"],
                  ["Active Trips", String(bookingsQueue.length)],
                  ["Pending Suppliers", String(pendingSuppliers.length)],
                ])
              }
              className="rounded-full bg-[#0c0f12] px-5 py-2.5 text-xs font-extrabold text-[#f6ff52]"
            >
              Export report
            </button>
          )}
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

        {section === "inquiries" && <BookingInquiryList />}
        {section === "destinations" && <AdminCatalogManager mode="create" />}
        {section === "visibility" && <AdminCatalogManager mode="visibility" />}

        {/* 1. OVERVIEW (Screen 13) */}
        {section === "overview" && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Bookings & active plans</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  {bookingsQueue.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Awaiting SLTDA review</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#123a4a]">
                  {pendingSuppliers.length}
                </p>
              </div>
            </div>

            {/* Needs Attention SLA Queue */}
            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                  Needs attention • assigned queue oldest first
                </h2>
              </div>
              <div className="mt-4 divide-y divide-[#123a4a]/10 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <span className="font-mono font-bold text-[#0c0f12]">
                      SLTDA-QUEUE
                    </span>{" "}
                    • {pendingSuppliers.length} partner onboarding profile(s)
                    pending document check
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 font-extrabold text-[#0c0f12]">
                      2d SLA
                    </span>
                    <button
                      type="button"
                      onClick={() => setSection("suppliers")}
                      className="font-bold text-[#123a4a] underline"
                    >
                      Open
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                  Recent Governance & Audit Events
                </h2>
                <button
                  type="button"
                  onClick={() => setSection("audit")}
                  className="text-xs font-bold text-[#123a4a] underline"
                >
                  View all logs →
                </button>
              </div>
              <div className="mt-4 divide-y divide-[#123a4a]/10 text-xs">
                {logs.slice(0, 6).map((l) => (
                  <div
                    key={l.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div>
                      <span className="font-bold text-[#0c0f12]">
                        {l.actorRole}
                      </span>{" "}
                      • <span className="text-[#123a4a]">{l.action}</span> (
                      {l.entityName})
                    </div>
                    <span className="text-[#46636c]">
                      {new Date(l.timestampUtc).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. SUPPLIER APPROVALS (Screen 38) */}
        {section === "suppliers" && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={supplierSearch}
                onChange={(e) => setSupplierSearch(e.target.value)}
                placeholder="Search supplier name, code, or city..."
                className="w-full max-w-sm rounded-full border border-[#123a4a]/20 bg-white px-4 py-2 text-xs text-[#0c0f12]"
              />
              <span className="text-xs font-semibold text-[#46636c]">
                Showing {filteredSuppliers.length} of {suppliers.length}{" "}
                suppliers
              </span>
            </div>

            {filteredSuppliers.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#b6fce1] px-3 py-0.5 font-mono text-xs font-extrabold text-[#0c0f12]">
                      {s.supplierCode} • {s.primaryCategory}
                    </span>
                    <StatusBadge status={s.verificationStatus} />
                    <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${s.agreementStatus === "APPROVED" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {s.agreementStatus === "APPROVED" ? "Approved" : "Agreement Pending"}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-bold text-[#0c0f12]">
                    {s.businessName}
                  </h2>
                  <p className="mt-1 text-xs text-[#46636c]">
                    {s.cityDistrict} • {s.contactEmail} • {s.contactPhone} •{" "}
                    {s.listingsCount} active listings
                  </p>
                  <p className="mt-1 text-xs text-[#123a4a]">
                    SLTDA License:{" "}
                    <strong>{s.sltdaLicenseNumber || "Not provided"}</strong>
                    {s.licenseExpiryDate
                      ? ` (Expires ${s.licenseExpiryDate})`
                      : ""}{" "}
                    • Commission:{" "}
                    <strong>{(s.commissionRate * 100).toFixed(1)}%</strong>
                  </p>
                  {!s.hasSignedAgreement && <p className="mt-2 text-xs font-semibold text-amber-700">Supplier must sign the Partner Agreement before approval.</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={50}
                    placeholder={(s.commissionRate * 100).toFixed(1)}
                    value={commissionEdits[s.id] ?? ""}
                    onChange={(e) =>
                      setCommissionEdits((prev) => ({
                        ...prev,
                        [s.id]: e.target.value,
                      }))
                    }
                    className="w-20 rounded-xl border border-[#46636c]/30 px-2.5 py-2 text-xs font-bold text-[#0c0f12]"
                    title="Commission %"
                  />
                  <button
                    type="button"
                    disabled={busy || !s.hasSignedAgreement}
                    onClick={() => handleUpdateSupplier(s, "Verified")}
                    className="rounded-full bg-[#f6ff52] px-4 py-2 text-xs font-extrabold text-[#0c0f12] disabled:opacity-50"
                  >
                    Approve / Verify
                  </button>
                  <button type="button" disabled={busy} onClick={() => { setError(null);
                    void downloadSupplierAgreementPdf(s.id).catch((cause) => setError(cause instanceof Error ? cause.message : "Could not open agreement PDF.")); }}
                    className="rounded-full border border-[#123a4a]/20 bg-white px-4 py-2 text-xs font-bold text-[#123a4a] disabled:opacity-50">
                    View Agreement PDF
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleUpdateSupplier(s, "MissingDocuments")}
                    className="rounded-full border border-[#123a4a]/20 bg-[#d8e3e2]/60 px-3.5 py-2 text-xs font-bold text-[#123a4a]"
                  >
                    Request Docs
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleUpdateSupplier(s, "Suspended")}
                    className="rounded-full border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700"
                  >
                    Suspend
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 3. BOOKING QUEUE (Screen 39) */}
        {section === "queue" && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder="Search trip ref (TL-...), traveller, or destination..."
                className="w-full max-w-sm rounded-full border border-[#123a4a]/20 bg-white px-4 py-2 text-xs text-[#0c0f12]"
              />
              <span className="text-xs font-semibold text-[#46636c]">
                {filteredQueue.length} platform trip records
              </span>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-[#123a4a]/10 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
                <thead className="bg-[#0c0f12] text-[#d8e3e2]">
                  <tr>
                    <th className="px-4 py-3.5 font-semibold">
                      Trip / Traveller
                    </th>
                    <th className="px-4 py-3.5 font-semibold">Route</th>
                    <th className="px-4 py-3.5 font-semibold">Booking Path</th>
                    <th className="px-4 py-3.5 font-semibold">Items</th>
                    <th className="px-4 py-3.5 font-semibold">State</th>
                    <th className="px-4 py-3.5 font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#123a4a]/10">
                  {filteredQueue.map((b) => (
                    <tr key={b.id} className="hover:bg-[#d8e3e2]/25">
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold text-[#0c0f12]">
                          {b.referenceCode}
                        </span>{" "}
                        • {b.leadFullName}
                      </td>
                      <td className="px-4 py-3.5 text-[#123a4a]">
                        {b.destinationsCsv} ({b.nights}N)
                      </td>
                      <td className="px-4 py-3.5">{b.selectedPath}</td>
                      <td className="px-4 py-3.5">{b.itemsCount}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="px-4 py-3.5 font-bold">
                        ${b.estimatedTotalUsd.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. FEATURED LISTINGS (Screen 42) */}
        {section === "featured" && (
          <div className="mt-6 space-y-4">
            {featuredCampaigns.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm"
              >
                <div>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${
                      c.status === "Live sponsored"
                        ? "bg-[#b6fce1] text-[#0c0f12]"
                        : "bg-[#f6ff52] text-[#0c0f12]"
                    }`}
                  >
                    {c.status}
                  </span>
                  <h2 className="mt-2 text-base font-bold text-[#0c0f12]">
                    {c.partner} — {c.slot}
                  </h2>
                  <p className="text-xs text-[#46636c]">
                    Period: {c.period} • Budget: {c.spend} • Impressions:{" "}
                    {c.impressions} • Clicks: {c.clicks}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFeaturedCampaigns((prev) =>
                        prev.map((item) =>
                          item.id === c.id
                            ? { ...item, status: "Edits requested" }
                            : item
                        )
                      );
                      setMessage(`Requested placement edits from ${c.partner}.`);
                    }}
                    className="rounded-full border border-[#123a4a]/20 px-4 py-2 text-xs font-bold text-[#123a4a]"
                  >
                    Request edits
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFeaturedCampaigns((prev) =>
                        prev.map((item) =>
                          item.id === c.id
                            ? { ...item, status: "Live sponsored" }
                            : item
                        )
                      );
                      setMessage(`Placement approved for ${c.partner}.`);
                    }}
                    className="rounded-full bg-[#f6ff52] px-5 py-2 text-xs font-extrabold text-[#0c0f12]"
                  >
                    Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 7. OPERATIONS REPORTS (Screen 43) */}
        {section === "reports" && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    "Platform",
                    "Partners",
                    "Traveller experience",
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setReportScope(tab)}
                    className={`rounded-full px-4 py-1.5 text-xs font-extrabold ${
                      reportScope === tab
                        ? "bg-[#b6fce1] text-[#0c0f12]"
                        : "bg-white text-[#46636c]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadCsv(`operations-report-${reportScope.toLowerCase()}.csv`, [
                    ["Week", "ConversionPct"],
                    ["W1", "48"],
                    ["W2", "62"],
                    ["W3", "55"],
                    ["W4", "74"],
                    ["W5", "68"],
                    ["W6", "91"],
                  ])
                }
                className="rounded-full bg-[#0c0f12] px-4 py-2 text-xs font-extrabold text-[#f6ff52]"
              >
                Export report
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">New trip plans</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  {bookingsQueue.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Plan → Paid</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  68%
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Avg basket</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  $260
                </p>
              </div>
              <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
                <p className="text-xs text-[#d8e3e2]/70">Partner response SLA</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                  91%
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                Trip funnel • weekly ({reportScope})
              </h2>
              <div className="mt-6 grid h-44 grid-cols-6 items-end gap-3 border-b border-[#123a4a]/10 pb-3">
                {[48, 62, 55, 74, 68, 91].map((pct, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-xl ${
                        idx === 5 ? "bg-[#f6ff52]" : "bg-[#b6fce1]"
                      }`}
                    />
                    <span className="text-[11px] font-bold text-[#46636c]">
                      W{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 8. AUDIT LOG (Screen 44) */}
        {section === "audit" && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter by role, action, or record..."
                className="w-full max-w-sm rounded-full border border-[#123a4a]/20 bg-white px-4 py-2 text-xs text-[#0c0f12]"
              />
              <button
                type="button"
                onClick={() =>
                  downloadCsv("audit-log.csv", [
                    ["TimestampUTC", "Actor", "Source", "Action", "Entity", "Details"],
                    ...filteredLogs.map((l) => [
                      l.timestampUtc,
                      l.actorRole,
                      l.source,
                      l.action,
                      l.entityName,
                      l.afterJson || l.entityId || "",
                    ]),
                  ])
                }
                className="rounded-full bg-[#0c0f12] px-4 py-2 text-xs font-extrabold text-[#f6ff52]"
              >
                Download audit CSV
              </button>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-[#123a4a]/10 bg-white shadow-sm">
              <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
                <thead className="bg-[#0c0f12] text-[#d8e3e2]">
                  <tr>
                    <th className="px-4 py-3.5 font-semibold">
                      Timestamp (UTC)
                    </th>
                    <th className="px-4 py-3.5 font-semibold">Actor</th>
                    <th className="px-4 py-3.5 font-semibold">Action</th>
                    <th className="px-4 py-3.5 font-semibold">Entity</th>
                    <th className="px-4 py-3.5 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#123a4a]/10">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#d8e3e2]/25">
                      <td className="whitespace-nowrap px-4 py-3 text-[#46636c]">
                        {new Date(log.timestampUtc).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#0c0f12]">
                        {log.actorRole} ({log.source})
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 font-bold text-[#0c0f12]">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#123a4a]">
                        {log.entityName}
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 font-mono text-[11px] text-[#46636c]">
                        {log.afterJson || log.entityId}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
