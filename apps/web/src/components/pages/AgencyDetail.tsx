"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, MapPin, Moon } from "lucide-react";
import { useAgencies } from "@/components/pages/AgenciesList";
import { InquiryForm } from "@/components/site/InquiryForm";
import { Alert, Badge, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { ButtonLink } from "@/components/ui/Button";
import { money } from "@/lib/site";

export function AgencyDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { agencies, loading, error } = useAgencies();
  const agency = agencies.find((item) => item.id === id);

  if (loading) return <div className="container-page pt-28"><Skeleton className="h-64" /></div>;
  if (!agency) {
    return (
      <div className="container-page pt-32">
        {error ? <Alert>{error}</Alert> : <EmptyState title="Agency not found" action={<ButtonLink href="/agencies">See all agencies</ButtonLink>} />}
      </div>
    );
  }

  return (
    <div className="container-page pb-8 pt-28 md:pt-32">
      <Link href="/agencies" className="inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-lagoon">
        <ArrowLeft size={16} /> All agencies
      </Link>
      <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-center">
        <span className="grid size-20 shrink-0 place-items-center rounded-3xl bg-lagoon-soft font-display text-4xl text-lagoon-deep">{agency.businessName.charAt(0)}</span>
        <div>
          <h1 className="text-4xl md:text-5xl">{agency.businessName}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-ink-soft">
            <span className="flex items-center gap-1"><MapPin size={16} /> {agency.cityDistrict}</span>
            {agency.isVerified && <Badge tone="ok"><BadgeCheck size={13} /> Verified partner</Badge>}
            {agency.sltdaLicenseNumber && <Badge>SLTDA licence {agency.sltdaLicenseNumber}</Badge>}
          </div>
        </div>
      </div>
      <p className="mt-6 max-w-2xl text-lg text-ink-soft">{agency.summary}</p>

      <div className="mt-14 grid gap-12 lg:grid-cols-[1.2fr_1fr]">
        <section>
          <h2 className="text-3xl">Ready-made packages</h2>
          {agency.packages.length ? (
            <ul className="mt-6 space-y-4">
              {agency.packages.map((item) => (
                <li key={item.packageId} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="text-xl">{item.title}</h3>
                    {money(item.priceFromUsd) && <p className="font-semibold">from {money(item.priceFromUsd)}</p>}
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-faint"><Moon size={14} /> {item.durationNights} nights · {item.destinationsCsv.split(",").map((s) => s.trim()).join(" → ")}</p>
                  {item.highlights && <p className="mt-3 text-sm text-ink-soft">{item.highlights}</p>}
                </li>
              ))}
            </ul>
          ) : <div className="mt-6"><EmptyState title="No packages yet">Send an enquiry and this agency will design a route around your interests.</EmptyState></div>}
        </section>
        <section className="card h-fit p-6 md:p-8">
          <h2 className="text-2xl">Ask {agency.businessName} to plan your trip</h2>
          <p className="mt-2 text-ink-soft">Share a few details. The agency replies directly, usually within one working day.</p>
          <div className="mt-6"><InquiryForm extra={{ agencyId: agency.id }} submitLabel="Send to agency" /></div>
        </section>
      </div>
    </div>
  );
}
