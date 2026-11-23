"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import {
  AdminSupplierItem,
  AuditLogItem,
  fetchAdminSuppliers,
  fetchAuditLogs,
  updateSupplierVerification,
} from "@/lib/adminFinanceApi";

export default function AdminOpsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"suppliers" | "audit">("suppliers");
  const [suppliers, setSuppliers] = useState<AdminSupplierItem[]>([]);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [commissionEdits, setCommissionEdits] = useState<Record<string, string>>({});

  const isAdmin = user?.roles.includes("Admin");

  const loadData = async () => {
    const [supList, logList] = await Promise.all([
      fetchAdminSuppliers(),
      fetchAuditLogs(60),
    ]);
    setSuppliers(supList);
    setLogs(logList);
  };

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    loadData()
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load admin data.")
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

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading Admin Console...</p>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="text-2xl font-bold text-[#0c0f12]">
            Admin Role Required
          </h1>
          <p className="mt-2 text-sm text-[#46636c]">
            Sign in with an <strong>Admin</strong> account to verify SLTDA
            suppliers and inspect platform audit trails.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-[#0c0f12] px-5 py-2.5 text-xs font-bold text-[#f6ff52]"
          >
            Sign In as Admin
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#f6ff52] px-3 py-1 text-xs font-bold text-[#0c0f12]">
            Platform Governance
          </span>
          <h1 className="mt-2 text-3xl font-bold text-[#0c0f12]">
            Admin Operations Console
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("suppliers")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "suppliers"
                ? "bg-[#0c0f12] text-[#f6ff52]"
                : "border border-[#123a4a]/15 bg-white text-[#123a4a]"
            }`}
          >
            SLTDA Suppliers ({suppliers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("audit")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "audit"
                ? "bg-[#0c0f12] text-[#f6ff52]"
                : "border border-[#123a4a]/15 bg-white text-[#123a4a]"
            }`}
          >
            Audit Logs ({logs.length})
          </button>
        </div>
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

      {/* TAB 1: SUPPLIER SLTDA VERIFICATION */}
      {tab === "suppliers" && (
        <div className="mt-8 space-y-4">
          {suppliers.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#123a4a]/10 bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-xs font-bold text-[#0c0f12]">
                    {s.supplierCode} • {s.primaryCategory}
                  </span>
                  <StatusBadge status={s.verificationStatus} />
                </div>
                <h2 className="mt-2 text-lg font-bold text-[#0c0f12]">
                  {s.businessName}
                </h2>
                <p className="mt-1 text-xs text-[#46636c]">
                  {s.cityDistrict} • {s.contactEmail} • {s.contactPhone} •{" "}
                  {s.listingsCount} active listings
                </p>
                <p className="mt-1 text-xs text-[#123a4a]">
                  SLTDA License:{" "}
                  <strong>{s.sltdaLicenseNumber || "Not provided"}</strong>
                  {s.licenseExpiryDate ? ` (Expires ${s.licenseExpiryDate})` : ""} •
                  Commission: <strong>{(s.commissionRate * 100).toFixed(1)}%</strong>
                </p>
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
                  className="w-20 rounded-lg border border-[#46636c]/30 px-2.5 py-2 text-xs text-[#0c0f12]"
                  title="Commission %"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUpdateSupplier(s, "Verified")}
                  className="rounded-xl bg-[#0c0f12] px-4 py-2 text-xs font-bold text-[#f6ff52]"
                >
                  Verify
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUpdateSupplier(s, "MissingDocuments")}
                  className="rounded-xl border border-[#123a4a]/20 bg-[#d8e3e2]/60 px-3 py-2 text-xs font-bold text-[#123a4a]"
                >
                  Request Docs
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUpdateSupplier(s, "Suspended")}
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
                >
                  Suspend
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: AUDIT LOGS */}
      {tab === "audit" && (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-[#123a4a]/10 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
            <thead className="bg-[#0c0f12] text-[#d8e3e2]">
              <tr>
                <th className="px-4 py-3 font-semibold">Timestamp (UTC)</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
                <th className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#123a4a]/10">
              {logs.map((log) => (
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
      )}
    </main>
  );
}