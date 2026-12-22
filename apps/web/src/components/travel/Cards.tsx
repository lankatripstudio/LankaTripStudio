"use client";

import Link from "next/link";
import { ArrowUpRight, Clock, MapPin, Star, BedDouble, Compass } from "lucide-react";
import { cx } from "@/lib/cx";
import type { ActivityCard, DestinationCard, HotelCard } from "@/lib/travel";
import { compact, pickedBecause, usd } from "@/lib/travelShared";
import { useT, scoreLabel, interestLabel, tierLabel } from "@/lib/i18n";
import { HotelPlaceholder, Photo } from "@/components/travel/Media";

export function Stars({ count, className }: { count: number | null; className?: string }) {
  const { t } = useT();
  if (!count) return null;
  return (
    <span className={cx("inline-flex items-center gap-0.5", className)} aria-label={t("cards.starHotel", { n: count })}>
      {Array.from({ length: count }, (_, i) => <Star key={i} size={11} className="fill-sun text-sun" aria-hidden />)}
    </span>
  );
}

export function ScoreBadge({ score, reviews, source, tone = "light" }: { score: number | null; reviews: number | null; source: string; tone?: "light" | "dark" }) {
  const { t } = useT();
  if (score == null) return null;
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={cx("grid h-9 min-w-10 place-items-center rounded-xl rounded-bl-sm px-2 text-[0.95rem] font-bold", tone === "dark" ? "bg-sun text-ink" : "bg-lagoon text-white")}>{score.toFixed(1)}</span>
      <span className="leading-tight">
        <span className={cx("block text-sm font-semibold", tone === "dark" ? "text-white" : "text-ink")}>{scoreLabel(t, score)}</span>
        <span className={cx("block text-xs", tone === "dark" ? "text-white/65" : "text-ink-faint")}>{reviews ? `${t("hd.nReviews", { n: compact(reviews) })} · ` : ""}{source}</span>
      </span>
    </span>
  );
}

function ActivityMeta({ item }: { item: ActivityCard }) {
  const { t } = useT();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
      {item.rating != null && (
        <span className="inline-flex items-center gap-1 font-semibold text-ink">
          <Star size={13} className="fill-sun text-sun" aria-hidden /> {item.rating.toFixed(1)}
          {item.reviewCount ? <span className="font-normal text-ink-faint">({compact(item.reviewCount)})</span> : null}
        </span>
      )}
      {item.duration && <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden /> {item.duration}</span>}
      {item.priceFromUsd != null && <span>{t("cards.from")} <b className="text-ink">{usd(item.priceFromUsd)}</b></span>}
    </div>
  );
}

/** Grid card for the Activities page. */
export function ActivityTile({ item, className }: { item: ActivityCard; className?: string }) {
  const { t } = useT();
  return (
    <Link href={`/activities/${item.slug}`} className={cx("group flex h-full flex-col", className)}>
      <div className="relative overflow-hidden rounded-[1.1rem]">
        <Photo src={item.image} alt={item.title} label="" monogram={item.title} className="aspect-[4/3] w-full" imgClassName="transition duration-700 ease-out group-hover:scale-[1.04]" />
        {item.interest && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[0.68rem] font-semibold text-lagoon-deep shadow-sm">{interestLabel(t, item.interest)}</span>}
      </div>
      <p className="mt-4 flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-ink-faint"><MapPin size={12} aria-hidden /> {item.destinations.map((d) => d.name).join(" · ")}</p>
      <h3 className="mt-1.5 line-clamp-2 text-[1.05rem] font-bold leading-snug text-ink transition group-hover:text-lagoon">{item.title}</h3>
      <div className="mt-3"><ActivityMeta item={item} /></div>
    </Link>
  );
}

/** Wider editorial card used inside articles. */
export function ActivityStory({ item }: { item: ActivityCard }) {
  const { t } = useT();
  return (
    <Link href={`/activities/${item.slug}`} className="group grid gap-5 sm:grid-cols-[0.9fr_1fr] sm:items-center">
      <div className="overflow-hidden rounded-[1.1rem]">
        <Photo src={item.image} alt={item.title} label="" monogram={item.title} className="aspect-[4/3] w-full" imgClassName="transition duration-700 ease-out group-hover:scale-[1.04]" />
      </div>
      <div>
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-sun-deep">{item.interest ? interestLabel(t, item.interest) : null}</p>
        <h3 className="mt-2 text-xl font-bold leading-snug text-ink transition group-hover:text-lagoon">{item.title}</h3>
        {item.summary && <p className="mt-2 line-clamp-3 text-[0.95rem] text-ink-soft">{item.summary}</p>}
        <div className="mt-4"><ActivityMeta item={item} /></div>
      </div>
    </Link>
  );
}

/** A hotel card: its own photo (or Google Maps photo), else a drawn placeholder — never a stock photo of somewhere else. */
export function HotelTile({ item, className }: { item: HotelCard; className?: string }) {
  const { t } = useT();
  const where = [item.area, item.destinations[0]?.name].filter((v, i, a) => v && a.indexOf(v) === i).join(" · ");
  const score = item.bookingScore ?? item.agodaScore;
  const reviews = item.bookingScore != null ? item.bookingReviews : item.agodaReviews;
  const why = pickedBecause(item.whySelected) || item.description;
  return (
    <Link href={`/hotels/${item.slug}`}
      className={cx("group flex h-full min-w-0 flex-col overflow-hidden rounded-[1.1rem] border border-line bg-white transition duration-300 hover:-translate-y-0.5 hover:border-lagoon/40 hover:shadow-[var(--shadow-lift)]", className)}>
      <div className="relative overflow-hidden">
        {item.image
          ? <Photo src={item.image} alt={item.name} className="aspect-[16/10] w-full" imgClassName="transition duration-700 group-hover:scale-[1.04]"
              fallback={<HotelPlaceholder name={item.name} className="aspect-[16/10] w-full" />} />
          : <HotelPlaceholder name={item.name} className="aspect-[16/10] w-full" />}
        {item.image && item.imageSource === "google" && <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[0.62rem] font-medium text-white backdrop-blur">{t("cards.photoGoogle")}</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-sun-deep">{item.tier ? tierLabel(t, item.tier) : t("cards.stay")}</span>
          <Stars count={item.stars} />
        </div>
        <h3 className="mt-3 text-xl font-bold leading-snug text-ink transition group-hover:text-lagoon">{item.name}</h3>
        <p className="mt-1.5 flex items-center gap-1 text-sm text-ink-faint"><MapPin size={13} aria-hidden /> <span className="truncate">{where}</span></p>
        {why && <p className="mb-6 mt-4 line-clamp-3 text-[0.95rem] leading-relaxed text-ink-soft">{why}</p>}
        <div className="mt-auto flex min-w-0 flex-wrap items-end justify-between gap-x-3 gap-y-2 border-t border-line pt-5">
          {score != null ? <ScoreBadge score={score} reviews={reviews} source={item.bookingScore != null ? "Booking.com" : "Agoda"} /> : <span className="text-sm text-ink-faint">{t("cards.new")}</span>}
          <span className="text-xs font-semibold text-lagoon">{item.partners.length > 1 ? t("cards.compare2") : t("cards.view")}</span>
        </div>
      </div>
    </Link>
  );
}

export function DestinationTile({ item, rank, className, tall }: { item: DestinationCard; rank?: number; className?: string; tall?: boolean }) {
  const { t } = useT();
  return (
    <Link href={`/destinations/${item.slug}`}
      className={cx("group relative block overflow-hidden rounded-[1.4rem] bg-lagoon-deep text-white", className)}>
      <Photo src={item.image} alt={item.name} label="" size={tall ? "lg" : "sm"}
        className={cx("w-full", tall ? "h-full min-h-[24rem]" : "aspect-[4/5]")} imgClassName="transition duration-[1.2s] ease-out group-hover:scale-[1.06]" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#06201f]/90 via-[#06201f]/15 to-transparent" />
      {rank != null && <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-ink shadow">#{rank}</span>}
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <p className="text-[0.66rem] font-semibold uppercase tracking-[0.24em] text-sun">{item.region}</p>
        <h3 className={cx("mt-1 font-extrabold leading-none tracking-tight text-white", tall ? "text-4xl sm:text-6xl" : "text-[1.7rem]")}>{item.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-white/80">{item.tagline}</p>
        <div className="mt-3 flex items-center gap-4 text-xs text-white/75">
          <span className="inline-flex items-center gap-1"><Compass size={13} aria-hidden /> {t(item.activityCount === 1 ? "dd.activity" : "dd.activities", { n: item.activityCount })}</span>
          <span className="inline-flex items-center gap-1"><BedDouble size={13} aria-hidden /> {t(item.hotelCount === 1 ? "dd.stay" : "dd.staysN", { n: item.hotelCount })}</span>
          <ArrowUpRight size={16} className="ml-auto text-sun transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
        </div>
      </div>
    </Link>
  );
}
