"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { fetchAdminCatalog, fetchAdminSuppliers, fetchAuditLogs } from "@/lib/adminFinanceApi";
import { fetchInquiries } from "@/lib/adminExtraApi";
import { useAuth } from "@/context/AuthContext";
import { useLoad } from "@/components/admin/useLoad";
import { AdminHeader, StatCard } from "@/components/admin/AdminUI";
import { Alert, Badge, Skeleton } from "@/components/ui/Feedback";

export default function AdminOverview() {
  const { user } = useAuth();
  const catalog = useLoad(fetchAdminCatalog);
  const suppliers = useLoad(fetchAdminSuppliers);
  const enquiries = useLoad(fetchInquiries);
  const audit = useLoad(() => fetchAuditLogs(8));

  const c = catalog.data;
  const hidden = c ? [...c.destinations, ...c.activities, ...c.listings, ...c.packages].filter((item) => !item.isVisible).length : 0;
  const pending = suppliers.data?.filter((item) => item.verificationStatus !== "Verified" && item.verificationStatus !== "Suspended") ?? [];
  const newEnquiries = enquiries.data?.filter((item) => item.status === "PENDING") ?? [];

  return (
    <>
      <AdminHeader title={`Hello${user?.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}`} description="Here is what needs your attention today." />
      {catalog.error && <Alert className="mb-6">Catalog: {catalog.error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Destinations" value={c ? c.destinations.length : "–"} note={c ? `${c.destinations.filter((d) => d.isVisible).length} visible` : undefined} />
        <StatCard label="Activities" value={c ? c.activities.length : "–"} note={c ? `${hidden} hidden items across the catalog` : undefined} tone="palm" />
        <StatCard label="Suppliers waiting" value={suppliers.data ? pending.length : "–"} note="Need a verification decision" tone="warn" />
        <StatCard label="New enquiries" value={enquiries.data ? newEnquiries.length : "–"} note={enquiries.data ? `${enquiries.data.length} in total` : undefined} tone="clay" />
      </div>

      <div className="mt-10 grid gap-6 xl:grid-cols-2">
        <Panel title="Latest enquiries" href="/admin/enquiries">
          {enquiries.loading ? <Skeleton className="h-40" /> : enquiries.error ? <p className="text-sm text-bad">{enquiries.error}</p> :
            enquiries.data!.length === 0 ? <p className="text-sm text-ink-soft">No enquiries yet.</p> : (
              <ul className="divide-y divide-line">
                {enquiries.data!.slice(0, 5).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0"><p className="truncate font-semibold">{item.fullName || "Guest"}</p>
                      <p className="text-xs text-ink-faint">{item.arrivalDate} → {item.departureDate} · {item.travelExperience}</p></div>
                    <Badge tone={item.status === "PENDING" ? "clay" : "ok"}>{item.status.toLowerCase()}</Badge>
                  </li>
                ))}
              </ul>
            )}
        </Panel>
        <Panel title="Suppliers to review" href="/admin/suppliers">
          {suppliers.loading ? <Skeleton className="h-40" /> : suppliers.error ? <p className="text-sm text-bad">{suppliers.error}</p> :
            pending.length === 0 ? <p className="text-sm text-ink-soft">Everyone is reviewed. Nice.</p> : (
              <ul className="divide-y divide-line">
                {pending.slice(0, 5).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0"><p className="truncate font-semibold">{item.businessName}</p>
                      <p className="text-xs text-ink-faint">{item.primaryCategory} · {item.cityDistrict}</p></div>
                    <Badge tone="warn">{item.verificationStatus}</Badge>
                  </li>
                ))}
              </ul>
            )}
        </Panel>
        <Panel title="Recent activity" href="/admin/audit" className="xl:col-span-2">
          {audit.loading ? <Skeleton className="h-40" /> : audit.error ? <p className="text-sm text-bad">{audit.error}</p> :
            audit.data!.length === 0 ? <p className="text-sm text-ink-soft">No changes recorded yet.</p> : (
              <ul className="divide-y divide-line">
                {audit.data!.map((item) => (
                  <li key={item.id} className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                    <p><span className="font-semibold">{item.action.replace(/_/g, " ")}</span> <span className="text-ink-faint">on {item.entityName}</span></p>
                    <p className="text-xs text-ink-faint">{item.actorRole} · {new Date(item.timestampUtc).toLocaleString("en-GB")}</p>
                  </li>
                ))}
              </ul>
            )}
        </Panel>
      </div>
    </>
  );
}

function Panel({ title, href, children, className }: { title: string; href: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-6 ${className ?? ""}`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl">{title}</h2>
        <Link href={href} className="flex items-center gap-1 text-sm font-semibold text-lagoon">View all <ArrowRight size={15} /></Link>
      </div>
      {children}
    </section>
  );
}
