"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { cx } from "@/lib/cx";
import type { HotelCard } from "@/lib/travel";
import { HotelTile } from "@/components/travel/Cards";

const ORDER = ["Luxury", "Boutique", "Mid-range", "Budget"];

/** Stays for one destination, with quick tabs by style. */
export function StaysPicker({ hotels, destination, slug, limit = 6 }: { hotels: HotelCard[]; destination: string; slug: string; limit?: number }) {
  const tiers = useMemo(() => ORDER.filter((tier) => hotels.some((h) => h.tier === tier)), [hotels]);
  const [tier, setTier] = useState<string>("All");
  const shown = (tier === "All" ? hotels : hotels.filter((h) => h.tier === tier)).slice(0, limit);
  return (
    <div>
      {tiers.length > 1 && (
        <div role="tablist" aria-label="Stay style" className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1">
          {["All", ...tiers].map((name) => {
            const count = name === "All" ? hotels.length : hotels.filter((h) => h.tier === name).length;
            return (
              <button key={name} role="tab" aria-selected={tier === name} onClick={() => setTier(name)}
                className={cx("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition",
                  tier === name ? "border-lagoon bg-lagoon text-white" : "border-line bg-white text-ink-soft hover:border-lagoon hover:text-lagoon")}>
                {name} <span className={cx("ml-1 text-xs", tier === name ? "text-white/70" : "text-ink-faint")}>{count}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((hotel) => <HotelTile key={hotel.slug} item={hotel} />)}
      </div>
      {hotels.length > limit && (
        <Link href={`/hotels?destination=${slug}`} className="mt-8 inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:border-lagoon hover:text-lagoon">
          See all {hotels.length} stays in {destination} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}
