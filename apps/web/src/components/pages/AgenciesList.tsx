"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, MapPin, Package } from "lucide-react";
import { fetchAgencies, type AgencySummary } from "@/lib/publicApi";
import { Alert, Badge, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { ButtonLink } from "@/components/ui/Button";

export function useAgencies() {
  const [agencies, setAgencies] = useState<AgencySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    fetchAgencies().then((items) => { if (active) setAgencies(items); })
      .catch(() => { if (active) setError("We could not load the agencies right now. Please try again shortly."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return { agencies, loading, error };
}

export function AgenciesList() {
  const { agencies, loading, error } = useAgencies();
  return (
    <div className="container-page py-12 md:py-16">
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {loading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-72" />)}
        {agencies.map((agency) => (
          <Link key={agency.id} href={`/agencies/${agency.id}`} className="card group flex flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
            <div className="flex items-center gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-lagoon-soft font-display text-2xl text-lagoon-deep">
                {agency.businessName.charAt(0)}
              </span>
              <div>
                <h3 className="text-xl leading-snug">{agency.businessName}</h3>
                <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-faint"><MapPin size={14} /> {agency.cityDistrict}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {agency.isVerified && <Badge tone="ok"><BadgeCheck size={13} /> Verified partner</Badge>}
              {agency.sltdaLicenseNumber && <Badge>SLTDA {agency.sltdaLicenseNumber}</Badge>}
            </div>
            <p className="mt-4 text-ink-soft">{agency.summary}</p>
            <p className="mt-auto flex items-center justify-between pt-6 text-sm font-semibold">
              <span className="flex items-center gap-1.5 text-ink-soft"><Package size={15} /> {agency.packages.length} {agency.packages.length === 1 ? "package" : "packages"}</span>
              <span className="flex items-center gap-1 text-lagoon">View agency <ArrowRight size={16} className="transition group-hover:translate-x-1" /></span>
            </p>
          </Link>
        ))}
      </div>
      {!loading && !error && agencies.length === 0 && (
        <EmptyState title="Agencies are joining soon" action={<ButtonLink href="/contact">Ask us for a recommendation</ButtonLink>}>
          We only list agencies we have verified. In the meantime our own team can help shape your route.
        </EmptyState>
      )}
    </div>
  );
}
