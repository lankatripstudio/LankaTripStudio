"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";

import { fetchCatalog } from "@/lib/catalogApi";
interface Package { id: string; title: string; durationNights: number; destinationsCsv: string;
  priceFromUsd: number; highlights: string[] }

function AgencyPackagesContent({ params }: { params: Promise<{ agencySlug: string }> }) {
  const { agencySlug } = use(params);
  const [packages, setPackages] = useState<Package[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]);
    void fetchCatalog<Package[]>(`agencies/${encodeURIComponent(agencySlug)}/packages`, signal)
      .then((items) => { if (!controller.signal.aborted) setPackages(items); })
      .catch(() => { if (!controller.signal.aborted) setError("Agency packages are unavailable."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [agencySlug]);
  return <main className="min-h-screen bg-[#d8e3e2] px-4 py-12 text-[#0c0f12]">
    <div className="mx-auto max-w-5xl">
      <Link href="/agencies" className="text-sm font-bold underline">← Back to agencies</Link>
      <h1 className="font-editorial mt-5 text-3xl font-bold">Agency travel packages</h1>
      {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
      {loading && <p role="status" className="mt-5 text-sm">Loading packages?</p>}
      {!loading && !error && !packages.length && <p className="mt-5 text-sm">No visible packages are available for this agency yet.</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">{packages.map((item) => <article key={item.id} className="rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="font-editorial text-xl font-bold">{item.title}</h2>
        <p className="mt-2 text-sm text-[#46636c]">{item.durationNights} nights · {item.destinationsCsv}</p>
        <p className="mt-2 font-bold">From ${item.priceFromUsd}</p>
        <ul className="mt-4 list-inside list-disc space-y-1 text-sm">{item.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
      </article>)}</div>
      {!loading && !error && <Link href={`/plan?model=A&agencyId=${encodeURIComponent(agencySlug)}`}
        className="mt-7 inline-block rounded-full bg-[#0c0f12] px-6 py-3 text-sm font-bold text-[#f6ff52]">Design Based on Your Interest</Link>}
    </div>
  </main>;
}

export default function AgencyPackagesPage({ params }: { params: Promise<{ agencySlug: string }> }) {
  return <Suspense fallback={<main className="p-8 text-sm">Loading agency packages...</main>}>
    <AgencyPackagesContent params={params} />
  </Suspense>;
}
