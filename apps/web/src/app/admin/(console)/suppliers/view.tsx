"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";
import { downloadSupplierAgreementPdf, fetchAdminSuppliers, updateSupplierVerification, type AdminSupplierItem } from "@/lib/adminFinanceApi";
import { useLoad } from "@/components/admin/useLoad";
import { AdminHeader, DataList, SearchBox, Tabs } from "@/components/admin/AdminUI";
import { Alert, Badge } from "@/components/ui/Feedback";
import { useNotice } from "@/components/ui/Toast";

const STATUSES = ["Pending", "InReview", "MissingDocuments", "Verified", "Suspended"] as const;
const tone = (status: string) => status === "Verified" ? "ok" : status === "Suspended" ? "bad" : status === "MissingDocuments" ? "warn" : "neutral";

export default function AdminSuppliers() {
  const suppliers = useLoad(fetchAdminSuppliers);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"review" | "verified" | "all">("review");
  const [notice, setNotice] = useNotice<{ tone: "ok" | "bad"; text: string }>();
  const all = suppliers.data ?? [];
  const waiting = (item: AdminSupplierItem) => item.verificationStatus !== "Verified" && item.verificationStatus !== "Suspended";
  const rows = all.filter((item) => (tab === "all" || (tab === "review" ? waiting(item) : item.verificationStatus === "Verified"))
    && `${item.businessName} ${item.cityDistrict} ${item.supplierCode}`.toLowerCase().includes(query.toLowerCase()));

  const change = async (item: AdminSupplierItem, status: string) => {
    const previous = item.verificationStatus;
    suppliers.setData((current) => current && current.map((s) => s.id === item.id ? { ...s, verificationStatus: status } : s));
    try { await updateSupplierVerification(item.id, status); setNotice({ tone: "ok", text: `${item.businessName} is now ${status}.` }); }
    catch (error) {
      suppliers.setData((current) => current && current.map((s) => s.id === item.id ? { ...s, verificationStatus: previous } : s));
      setNotice({ tone: "bad", text: (error as Error).message });
    }
  };

  return (
    <>
      <AdminHeader title="Suppliers" description="Check licences and agreements before a partner goes live." actions={<SearchBox value={query} onChange={setQuery} placeholder="Search suppliers" />} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: "review", label: "To review", count: all.filter(waiting).length },
        { id: "verified", label: "Verified", count: all.filter((s) => s.verificationStatus === "Verified").length },
        { id: "all", label: "All", count: all.length },
      ]} />
      {suppliers.error && <Alert className="mb-4">{suppliers.error}</Alert>}
      {notice && <Alert tone={notice.tone} className="mb-4">{notice.text}</Alert>}
      <DataList loading={suppliers.loading} rows={rows} rowKey={(row) => row.id} empty="No suppliers here."
        columns={[
          { header: "Supplier", mobileLabel: false, cell: (row) => (
            <div><p className="font-semibold">{row.businessName}</p>
              <p className="text-xs text-ink-faint">{row.supplierCode} · {row.primaryCategory} · {row.cityDistrict}</p>
              <p className="text-xs text-ink-faint">{row.contactEmail}</p></div>) },
          { header: "Licence", cell: (row) => <span className="text-sm">{row.sltdaLicenseNumber || <span className="text-ink-faint">Not provided</span>}{row.licenseExpiryDate ? <span className="block text-xs text-ink-faint">until {row.licenseExpiryDate}</span> : null}</span> },
          { header: "Agreement", cell: (row) => row.hasSignedAgreement ? (
            <button onClick={() => downloadSupplierAgreementPdf(row.id).catch((e: Error) => setNotice({ tone: "bad", text: e.message }))}
              className="inline-flex items-center gap-1 text-sm font-semibold text-lagoon"><FileDown size={15} /> Signed PDF</button>) : <Badge tone="warn">{row.agreementStatus}</Badge> },
          { header: "Status", cell: (row) => (
            <div className="flex items-center gap-2">
              <Badge tone={tone(row.verificationStatus)}>{row.verificationStatus}</Badge>
              <select aria-label={`Change status for ${row.businessName}`} value={row.verificationStatus} onChange={(event) => change(row, event.target.value)}
                className="rounded-lg border border-line bg-white/80 px-2 py-1 text-sm">
                {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>) },
        ]} />
    </>
  );
}
