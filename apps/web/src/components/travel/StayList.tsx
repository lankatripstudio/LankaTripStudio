"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cx } from "@/lib/cx";
import type { HotelCard } from "@/lib/travel";
import { compact, pickedBecause } from "@/lib/travelShared";
import { useT, scoreLabel, tierLabel } from "@/lib/i18n";
import { HotelTile, Stars } from "@/components/travel/Cards";

const ORDER = ["Luxury", "Boutique", "Mid-range", "Budget"];

/** Stays as an editorial ranked list (no stand-in photos), with quick tabs by style. */
export function StayList({ hotels, destination, slug, limit = 8 }: { hotels: HotelCard[]; destination?: string; slug?: string; limit?: number }) {
  const { t } = useT();
  const tiers = useMemo(() => ORDER.filter((tier) => hotels.some((h) => h.tier === tier)), [hotels]);
  const [tier, setTier] = useState("All");
  // Stays with photos first, so the section looks alive; then the usual ranking.
  const shown = (tier === "All" ? hotels : hotels.filter((h) => h.tier === tier)).slice().sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image))).slice(0, limit);
  return (
    <div>
      {tiers.length > 1 && (
        <div role="tablist" aria-label={t("sl.style")} className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
          {["All", ...tiers].map((name) => (
            <button key={name} role="tab" aria-selected={tier === name} onClick={() => setTier(name)}
              className={cx("shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition",
                tier === name ? "border-lagoon bg-lagoon text-white" : "border-line bg-white text-ink-soft hover:border-lagoon hover:text-lagoon")}>
              {name === "All" ? t("common.all") : tierLabel(t, name)} <span className="ml-1 text-xs font-medium opacity-70">{name === "All" ? hotels.length : hotels.filter((h) => h.tier === name).length}</span>
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((hotel) => <HotelTile key={hotel.slug} item={hotel} />)}
      </div>
      {slug && hotels.length > limit && (
        <Link href={`/hotels?destination=${slug}`} className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-lagoon hover:underline">
          {t("sl.all", { n: hotels.length, place: destination ?? "" })} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}

export function StayRow({ hotel, index }: { hotel: HotelCard; index?: number }) {
  const { t } = useT();
  const score = hotel.bookingScore ?? hotel.agodaScore;
  const reviews = hotel.bookingScore != null ? hotel.bookingReviews : hotel.agodaReviews;
  const why = pickedBecause(hotel.whySelected) || hotel.description;
  return (
    <li>
      <Link href={`/hotels/${hotel.slug}`} className="group grid grid-cols-[auto_1fr] items-start gap-x-5 gap-y-2 py-6 sm:grid-cols-[3rem_1fr_auto] sm:items-center">
        {index != null && <span className="text-2xl font-extrabold tabular-nums text-ink-faint/70 transition group-hover:text-sun-deep">{String(index).padStart(2, "0")}</span>}
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-ink-faint">
            <span>{hotel.tier ? tierLabel(t, hotel.tier) : t("cards.stay")}</span>
            {hotel.stars ? <Stars count={hotel.stars} /> : null}
            {hotel.area && <span className="normal-case tracking-normal">{hotel.area}</span>}
          </p>
          <h3 className="mt-1 text-lg font-bold leading-tight text-ink transition group-hover:text-lagoon">{hotel.name}</h3>
          {why && <p className="mt-1.5 line-clamp-2 max-w-2xl text-[0.95rem] text-ink-soft">{why}</p>}
        </div>
        <div className="col-start-2 flex items-center gap-5 sm:col-start-3">
          {score != null && (
            <div className="text-right">
              <p className="text-2xl font-extrabold leading-none text-lagoon">{score.toFixed(1)}</p>
              <p className="mt-1 text-xs text-ink-faint">{scoreLabel(t, score)}{reviews ? ` · ${compact(reviews)}` : ""}</p>
            </div>
          )}
          <span className="grid size-11 place-items-center rounded-full border border-line text-ink-faint transition group-hover:border-lagoon group-hover:bg-lagoon group-hover:text-white">
            <ArrowUpRight size={18} />
          </span>
        </div>
      </Link>
    </li>
  );
}
