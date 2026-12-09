"use client";

import { useState } from "react";
import { Mail, MessageCircle } from "lucide-react";
import { fetchInquiries, type AdminInquiry } from "@/lib/adminExtraApi";
import { useLoad } from "@/components/admin/useLoad";
import { AdminHeader, Drawer, SearchBox, Tabs } from "@/components/admin/AdminUI";
import { Alert, Badge, Skeleton } from "@/components/ui/Feedback";

export default function AdminEnquiries() {
  const enquiries = useLoad(fetchInquiries);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [open, setOpen] = useState<AdminInquiry | null>(null);
  const all = enquiries.data ?? [];
  const rows = all.filter((item) => (tab === "all" || item.status === "PENDING")
    && `${item.fullName} ${item.email} ${item.phone}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <AdminHeader title="Enquiries" description="Trip requests from the planner, agency pages and the contact form." actions={<SearchBox value={query} onChange={setQuery} placeholder="Search by name or contact" />} />
      <Tabs value={tab} onChange={setTab} items={[{ id: "pending", label: "New", count: all.filter((i) => i.status === "PENDING").length }, { id: "all", label: "All", count: all.length }]} />
      {enquiries.error && <Alert className="mb-4">{enquiries.error}</Alert>}
      {enquiries.loading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div> : rows.length === 0 ? (
        <div className="card px-6 py-12 text-center text-ink-soft">No enquiries here.</div>
      ) : (
        <ul className="grid gap-3">
          {rows.map((item) => (
            <li key={item.id}>
              <button onClick={() => setOpen(item)} className="card flex w-full flex-col gap-2 p-5 text-left transition hover:border-lagoon md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="font-semibold">{item.fullName || "Guest"} <span className="font-normal text-ink-faint">· {item.travelExperience}</span></p>
                  <p className="text-sm text-ink-soft">{item.arrivalDate} → {item.departureDate}{item.planData?.cities?.length ? ` · ${item.planData.cities.join(" → ")}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  {item.agencyId && <Badge tone="lagoon">For agency</Badge>}
                  <Badge tone={item.status === "PENDING" ? "clay" : "ok"}>{item.status.toLowerCase()}</Badge>
                  <span className="text-xs text-ink-faint">{new Date(item.createdAt).toLocaleDateString("en-GB")}</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Drawer open={Boolean(open)} onClose={() => setOpen(null)} title={open?.fullName || "Enquiry"}>
        {open && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap gap-2">
              {open.email && <a href={`mailto:${open.email}`} className="inline-flex items-center gap-1.5 rounded-full bg-lagoon px-4 py-2 font-semibold text-white"><Mail size={15} /> {open.email}</a>}
              {open.phone && <a href={`https://wa.me/${open.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-shell px-4 py-2 font-semibold ring-1 ring-line"><MessageCircle size={15} /> {open.phone}</a>}
            </div>
            <dl className="card grid grid-cols-2 gap-4 p-5">
              <div><dt className="text-ink-faint">Dates</dt><dd className="font-semibold">{open.arrivalDate} → {open.departureDate}</dd></div>
              <div><dt className="text-ink-faint">Style</dt><dd className="font-semibold">{open.travelExperience}</dd></div>
              <div><dt className="text-ink-faint">Reply by</dt><dd className="font-semibold">{open.preferredContactChannel}</dd></div>
              <div><dt className="text-ink-faint">Status</dt><dd className="font-semibold">{open.status}</dd></div>
            </dl>
            {open.planData?.cities?.length ? <div><p className="font-semibold">Route</p><p className="text-ink-soft">{open.planData.cities.join(" → ")}</p></div> : null}
            {open.planData?.interests?.length ? <div><p className="font-semibold">Interests</p><p className="text-ink-soft">{open.planData.interests.join(", ")}</p></div> : null}
            {open.notes && <div><p className="font-semibold">Notes</p><p className="whitespace-pre-line text-ink-soft">{open.notes}</p></div>}
          </div>
        )}
      </Drawer>
    </>
  );
}
