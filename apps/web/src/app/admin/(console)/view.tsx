"use client";

import Link from "next/link";
import { ArrowRight, BedDouble, ImageOff, Link2, MapPinned, Plus, Ticket, Type } from "lucide-react";
import { fetchInquiries } from "@/lib/adminExtraApi";
import { fetchAffiliate, fetchClicks, fetchTravelCatalog } from "@/lib/adminTravelApi";
import { useAuth } from "@/context/AuthContext";
import { useLoad } from "@/components/admin/useLoad";
import { AdminHeader, StatCard } from "@/components/admin/AdminUI";
import { Alert, Badge, Skeleton } from "@/components/ui/Feedback";

export default function AdminOverview() {
  const { user } = useAuth();
  const catalog = useLoad(fetchTravelCatalog);
  const enquiries = useLoad(fetchInquiries);
  const clicks = useLoad(() => fetchClicks(30));
  const affiliate = useLoad(fetchAffiliate);

  const c = catalog.data;
  const newEnquiries = enquiries.data?.filter((item) => item.status === "PENDING") ?? [];
  const noPhoto = c?.hotels.filter((h) => h.isVisible && !h.images.length).length ?? 0;
  const notEarning = affiliate.data?.programs.filter((p) => p.kind !== "flight" && !p.ready).map((p) => p.name) ?? [];
  const tracked = clicks.data?.byPartner.filter((r) => r.tracked).reduce((n, r) => n + r.clicks, 0) ?? 0;

  return (
    <>
      <AdminHeader title={`Hello${user?.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}`} description="Everything on the website, in one place." />
      {catalog.error && <Alert className="mb-6">{catalog.error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Destinations" value={c ? c.destinations.length : "–"} note={c ? `${c.destinations.filter((d) => d.isVisible).length} on the website` : undefined} />
        <StatCard label="Activities" value={c ? c.tours.length : "–"} note={c ? `${c.tours.filter((t) => t.isVisible).length} on the website` : undefined} tone="palm" />
        <StatCard label="Hotels" value={c ? c.hotels.length : "–"} note={c ? `${c.hotels.filter((h) => h.isVisible).length} on the website` : undefined} tone="clay" />
        <StatCard label="Booking clicks · 30 days" value={clicks.data ? clicks.data.total : "–"} note={clicks.data ? `${tracked} with our commission link` : undefined} tone="warn" />
      </div>

      {(notEarning.length > 0 || newEnquiries.length > 0 || noPhoto > 0) && (
        <section className="mt-8 rounded-2xl border border-line bg-white p-5">
          <h2 className="text-lg font-semibold">Needs your attention</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {newEnquiries.length > 0 && <Todo href="/admin/enquiries" text={`${newEnquiries.length} new ${newEnquiries.length === 1 ? "enquiry" : "enquiries"} waiting for a reply`} />}
            {notEarning.length > 0 && <Todo href="/admin/affiliate" text={`Not earning commission yet: ${notEarning.join(", ")} — add the AID when the partner approves you`} />}
            {noPhoto > 0 && <Todo href="/admin/hotels" text={`${noPhoto} hotels on the website have no photo yet (they show a drawn placeholder)`} />}
          </ul>
        </section>
      )}

      <h2 className="mb-4 mt-10 text-xl font-semibold">Quick actions</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Action href="/admin/hotels?new=1" icon={BedDouble} title="Add a hotel" text="Paste a Booking.com or Agoda link" />
        <Action href="/admin/tours?new=1" icon={Ticket} title="Add an activity" text="Paste a GetYourGuide link" />
        <Action href="/admin/destinations" icon={MapPinned} title="Edit destinations" text="Stories, photos and order" />
        <Action href="/admin/content" icon={Type} title="Edit website text" text="Home page, footer and contact details" />
        <Action href="/admin/affiliate" icon={Link2} title="Affiliate links" text="PID, AIDs and booking clicks" />
        <Action href="/admin/hotels?filter=nophoto" icon={ImageOff} title="Hotels without photos" text="Add photo links or match Google photos" />
      </div>

      <section className="mt-10 rounded-2xl border border-line bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Latest enquiries</h2>
          <Link href="/admin/enquiries" className="flex items-center gap-1 text-sm font-semibold text-lagoon">View all <ArrowRight size={15} /></Link>
        </div>
        {enquiries.loading ? <Skeleton className="h-32" /> : enquiries.error ? <p className="text-sm text-bad">{enquiries.error}</p> :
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
      </section>
    </>
  );
}

function Todo({ href, text }: { href: string; text: string }) {
  return (
    <li><Link href={href} className="flex items-center justify-between gap-3 rounded-xl bg-sand-soft px-4 py-3 font-medium text-ink hover:bg-sand">
      <span>{text}</span><ArrowRight size={16} className="shrink-0 text-lagoon" /></Link></li>
  );
}

function Action({ href, icon: Icon, title, text }: { href: string; icon: typeof Plus; title: string; text: string }) {
  return (
    <Link href={href} className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-lagoon/40 hover:shadow-[var(--shadow-soft)]">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lagoon-soft text-lagoon"><Icon size={20} /></span>
      <span className="min-w-0"><span className="block font-semibold">{title}</span><span className="block truncate text-sm text-ink-faint">{text}</span></span>
      <ArrowRight size={16} className="ml-auto shrink-0 text-ink-faint transition group-hover:translate-x-0.5 group-hover:text-lagoon" />
    </Link>
  );
}
