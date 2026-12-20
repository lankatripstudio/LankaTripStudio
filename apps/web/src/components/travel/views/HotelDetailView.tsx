"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin, Sparkles, Star } from "lucide-react";
import type { HotelDetail } from "@/lib/travel";
import { PARTNER_LINK_PROPS, compact, goHref, photoCredit, pickedBecause, planHref, type PartnerKey } from "@/lib/travelShared";
import { Body, Figure, PullQuote, SectionHead } from "@/components/travel/Article";
import { DetailHero } from "@/components/travel/DetailHero";
import { HotelPlaceholder } from "@/components/travel/Media";
import { ActivityTile, Stars } from "@/components/travel/Cards";
import { StayList } from "@/components/travel/StayList";
import { BookingPanel } from "@/components/travel/BookingPanel";
import { MobileBookBar } from "@/components/travel/MobileBookBar";
import { Reveal } from "@/components/site/Reveal";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { useT, scoreLabel, dateLocale, tierLabel } from "@/lib/i18n";

/** The hotel page body (client side so every fixed label follows the chosen language). */
export function HotelDetailView({ hotel }: { hotel: HotelDetail }) {
  const { t, lang } = useT();
  const scoreWord = (score: number) => scoreLabel(t, score);
  const primary = hotel.destinations[0];
  const from = `/hotels/${hotel.slug}`;
  const plan = planHref(hotel.destinations.map((d) => d.name));
  const partners = [...hotel.partners, ...(hotel.hasWebsite ? ["website"] : [])] as PartnerKey[];
  const where = [hotel.area, primary?.name].filter((v, i, a) => v && a.indexOf(v) === i).join(", ");
  const why = pickedBecause(hotel.whySelected);
  const scores = [
    hotel.bookingScore != null && { key: "booking" as const, score: hotel.bookingScore, reviews: hotel.bookingReviews, source: "Booking.com" },
    hotel.agodaScore != null && { key: "agoda" as const, score: hotel.agodaScore, reviews: hotel.agodaReviews, source: "Agoda" },
  ].filter(Boolean) as { key: PartnerKey; score: number; reviews: number | null; source: string }[];
  const best = scores.length ? Math.max(...scores.map((s) => s.score)) : null;
  const about = hotel.description.length ? hotel.description
    : [t("hd.fallback", { name: hotel.name, where: where || "Sri Lanka" })];
  const checked = hotel.lastCheckedAt ? new Date(hotel.lastCheckedAt).toLocaleDateString(dateLocale(lang), { day: "numeric", month: "long", year: "numeric" }) : null;
  const own = hotel.images;
  const google = own.length ? [] : hotel.googlePhotos;
  const photos = own.length ? own : google.map((g) => g.src);
  const credits = [...new Set(google.slice(0, 3).map((g) => g.credit))];
  const ownCredits = [...new Set(own.slice(0, 3).map(photoCredit).filter(Boolean))];

  const verdict = best != null ? (
    <div className="relative overflow-hidden rounded-[1.75rem] bg-lagoon p-7 text-white shadow-[var(--shadow-lift)]">
      <span aria-hidden className="absolute -right-10 -top-10 size-36 rounded-full bg-sun/90" />
      <p className="script relative text-2xl leading-none">{t("hd.guests")}</p>
      <p className="relative mt-3 flex items-baseline gap-3"><span className="text-6xl font-extrabold leading-none">{best.toFixed(1)}</span><span className="text-xl font-semibold text-white/85">{scoreWord(best)}</span></p>
      <ul className="relative mt-5 space-y-2 text-sm">
        {scores.map((s) => (
          <li key={s.key}>
            <a href={goHref("hotel", hotel.slug, s.key, from)} {...PARTNER_LINK_PROPS} className="group flex items-center justify-between gap-3 rounded-xl bg-white/10 px-4 py-3 transition hover:bg-white/20">
              <span>{s.source}<span className="text-white/60"> · {s.reviews ? t("hd.nReviews", { n: compact(s.reviews) }) : t("hd.reviews")}</span></span>
              <span className="flex items-center gap-1 font-bold">{s.score.toFixed(1)} <ArrowUpRight size={14} /></span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  ) : undefined;

  return (
    <article className="bg-mist pb-24 lg:pb-0">
      <DetailHero
        crumbs={[{ href: "/", label: t("nav.home") }, { href: "/hotels", label: t("nav.hotels") }, ...(primary ? [{ href: `/hotels?destination=${primary.slug}`, label: primary.name }] : [])]}
        script={hotel.tier ? t("hd.tierIn", { tier: tierLabel(t, hotel.tier), place: primary?.name ?? "Sri Lanka" }) : t("hd.stayIn", { place: primary?.name ?? "Sri Lanka" })}
        title={hotel.name}
        intro={why || undefined}
        facts={[
          <><MapPin size={15} className="text-sun-deep" aria-hidden /> {where || "Sri Lanka"}</>,
          ...(hotel.stars ? [<><Stars count={hotel.stars} /> {t("hd.stars", { n: hotel.stars })}</>] : []),
          ...(best != null ? [<><Star size={15} className="fill-sun text-sun" aria-hidden /> {best.toFixed(1)} {scoreWord(best)}</>] : []),
        ]}
        actions={<>
          {hotel.partners[0] && <a href={goHref("hotel", hotel.slug, hotel.partners[0] as PartnerKey, from)} {...PARTNER_LINK_PROPS} className={buttonClass("primary", "lg")}>
            {t("hd.bookOn", { partner: hotel.partners[0] === "booking" ? "Booking.com" : "Agoda" })} <ArrowUpRight size={18} aria-hidden /></a>}
          <ButtonLink href={plan} variant="sun" size="lg"><Sparkles size={18} aria-hidden /> {t("hd.plan")}</ButtonLink>
        </>}
        photos={photos} alt={hotel.name}
        aside={verdict}
        placeholder={<HotelPlaceholder name={hotel.name} where={where || "Sri Lanka"} large className="aspect-[4/3] w-full" />}
        credit={google.length ? <>{t("hd.photos", { credit: credits.join(", ") })} · Google Maps</>
          : ownCredits.length ? <>{t("hd.photos", { credit: ownCredits.join("; ") })} · Wikimedia Commons</> : undefined}
      />

      {photos.length > 3 && (
        <section className="container-page pb-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(own.length ? own.slice(3, 7).map((src) => ({ src, credit: "" })) : google.slice(3, 7)).map((p) => (
              <Figure key={p.src} src={p.src} alt={hotel.name} ratio="aspect-square" size="sm" sizes="(min-width: 640px) 25vw, 50vw"
                credit={p.credit ? <>{p.credit} · Google Maps</> : undefined} />
            ))}
          </div>
        </section>
      )}

      <section className="bg-white py-16 sm:py-24">
        <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <div className="min-w-0 max-w-[44rem]">
            <SectionHead kicker={t("hd.theStay")} title={t("hd.about", { name: hotel.name })} />
            <Reveal><Body paragraphs={about} /></Reveal>
            {why && hotel.description.length > 0 && <Reveal><PullQuote label={t("hd.why")}>{why}</PullQuote></Reveal>}

            <Reveal className="mt-10">
              <h3 className="text-xl font-extrabold text-ink">{t("hd.details")}</h3>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <Fact label={t("hd.style")} value={[hotel.tier ? tierLabel(t, hotel.tier) : t("hd.hotel"), hotel.stars ? t("hd.stars", { n: hotel.stars }) : ""].filter(Boolean).join(" · ")} />
                <Fact label={t("hd.location")} value={where || "Sri Lanka"} />
                {scores.map((s) => <Fact key={s.key} label={t("hd.sourceGuests", { source: s.source })} value={`${s.score.toFixed(1)} / 10${s.reviews ? ` · ${t("hd.nReviews", { n: s.reviews.toLocaleString(dateLocale(lang)) })}` : ""}`} />)}
              </dl>
              <p className="mt-3 text-xs text-ink-faint">{checked ? t("hd.checkedOn", { date: checked }) : t("hd.checked")}</p>
            </Reveal>

            {hotel.partners.length > 1 && (
              <Reveal className="mt-10 rounded-[1.5rem] bg-sand p-6 sm:p-7">
                <p className="script text-2xl leading-none">{t("hd.save")}</p>
                <p className="mt-2 text-lg font-extrabold text-ink">{t("hd.compare")}</p>
                <p className="mt-1 text-ink-soft">{t("hd.compare.x")}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  {hotel.partners.map((p) => (
                    <a key={p} href={goHref("hotel", hotel.slug, p as PartnerKey, from)} {...PARTNER_LINK_PROPS} className={buttonClass("secondary", "md")}>
                      {t("hd.pricesOn", { partner: p === "booking" ? "Booking.com" : "Agoda" })} <ArrowUpRight size={16} />
                    </a>
                  ))}
                </div>
              </Reveal>
            )}

            {primary && (
              <Reveal className="mt-10 rounded-[1.5rem] border border-line p-6">
                <p className="script text-2xl leading-none">{t("hd.theDest")}</p>
                <p className="mt-2 text-xl font-extrabold text-ink">{primary.name}</p>
                <p className="mt-1 text-ink-soft">{primary.tagline}{primary.bestTime ? `. ${t("hd.bestTime", { time: primary.bestTime })}` : "."}</p>
                <Link href={`/destinations/${primary.slug}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline">{t("hd.explore", { place: primary.name })} <ArrowRight size={16} /></Link>
              </Reveal>
            )}
          </div>

          <div className="hidden lg:block">
            <BookingPanel className="sticky top-28" type="hotel" slug={hotel.slug} partners={partners} planHref={plan} from={from} title={hotel.name}
              priceLine={best != null ? <><b>{best.toFixed(1)}</b> {t("hd.guestScore")}</> : undefined} />
          </div>
        </div>
      </section>

      {hotel.nearbyActivities.length > 0 && (
        <section className="container-page py-16 sm:py-24">
          <SectionHead kicker={t("hd.nearby")} title={primary ? t("hd.makeMost", { place: primary.name }) : t("hd.makeMostStay")} />
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {hotel.nearbyActivities.map((a, i) => <Reveal key={a.slug} delay={(i % 3) * 80}><ActivityTile item={a} /></Reveal>)}
          </div>
        </section>
      )}

      {hotel.nearbyHotels.length > 0 && (
        <section className="bg-white py-16 sm:py-24">
          <div className="container-page">
            <SectionHead kicker={t("hd.otherStays")} title={t("hd.alsoLike")} />
            <StayList hotels={hotel.nearbyHotels} destination={primary?.name} slug={primary?.slug} limit={6} />
          </div>
        </section>
      )}

      <div className="container-page py-12 lg:hidden">
        <BookingPanel type="hotel" slug={hotel.slug} partners={partners} planHref={plan} from={from} title={hotel.name} />
      </div>
      <MobileBookBar type="hotel" slug={hotel.slug} partner={partners[0] ?? null} planHref={plan} from={from} />
    </article>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-mist p-4"><dt className="text-xs font-semibold text-ink-faint">{label}</dt><dd className="mt-1 font-semibold text-ink">{value}</dd></div>;
}
