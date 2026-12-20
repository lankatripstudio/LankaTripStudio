"use client";

import Link from "next/link";
import { ArrowRight, Plane } from "lucide-react";
import { Photo } from "@/components/travel/Media";
import type { FlightRoute } from "@/lib/flightsShared";
import { useT } from "@/lib/i18n";

/** One popular route. Opens the route page, where the visitor picks a date. */
export function RouteCard({ route }: { route: FlightRoute }) {
  const { t } = useT();
  return (
    <Link href={`/flights/${route.slug}`} className="group flex flex-col overflow-hidden rounded-[1.5rem] bg-white shadow-[var(--shadow-soft)] ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
      <div className="relative">
        <Photo src={route.image} alt={`${route.destination.city}, ${route.destination.country}`} label={route.destination.city} kicker={route.destination.country}
          className="aspect-[16/10] w-full" sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 font-mono text-xs font-bold tracking-wider text-ink shadow-sm">
          {route.origin.code} <Plane size={12} className="text-lagoon" /> {route.destination.code}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-lagoon">{route.destination.country}</p>
        <h3 className="mt-1 text-lg font-bold leading-snug">{route.title}</h3>
        {route.summary && <p className="mt-1.5 line-clamp-2 text-sm text-ink-soft">{route.summary}</p>}
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-faint"><Plane size={12} className="shrink-0 rotate-45" /><span className="truncate">{route.origin.code} {route.origin.city} → {route.destination.code} {route.destination.name}</span></p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-lagoon-deep">{t("rc.view")} <ArrowRight size={15} className="transition group-hover:translate-x-0.5" /></span>
      </div>
    </Link>
  );
}
