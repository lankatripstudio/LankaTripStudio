"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock, Info, MapPin, Sparkles, Star, Wallet } from "lucide-react";
import type { ActivityDetail } from "@/lib/travel";
import { PARTNER_LINK_PROPS, compact, goHref, planHref, usd } from "@/lib/travelShared";
import { Body, Figure, PullQuote, SectionHead } from "@/components/travel/Article";
import { DetailHero } from "@/components/travel/DetailHero";
import { ActivityTile } from "@/components/travel/Cards";
import { StayList } from "@/components/travel/StayList";
import { BookingPanel } from "@/components/travel/BookingPanel";
import { MobileBookBar } from "@/components/travel/MobileBookBar";
import { Reveal } from "@/components/site/Reveal";
import { IslandMap } from "@/components/site/IslandMap";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { useT, dateLocale, interestLabel } from "@/lib/i18n";

const firstSentence = (text: string) => text.match(/^(.+?[.!?])(\s|$)/)?.[1] ?? text;

export function ActivityDetailView({ item }: { item: ActivityDetail }) {
  const { t, lang } = useT();
  const primary = item.destinations[0];
  const from = `/activities/${item.slug}`;
  const plan = planHref(item.destinations.map((d) => d.name), item.interest);
  const partner = item.partner ? "getyourguide" as const : null;
  const where = item.destinations.map((d) => d.name).join(" · ");
  const points = item.destinations.map((d) => ({ id: d.slug, lat: d.latitude, lng: d.longitude, title: d.name, subtitle: d.region, kind: "city" as const, href: `/destinations/${d.slug}` }));
  const checked = item.lastCheckedAt ? new Date(item.lastCheckedAt).toLocaleDateString(dateLocale(lang), { day: "numeric", month: "long", year: "numeric" }) : null;
  const paragraphs = item.description.length ? item.description : [item.summary];

  return (
    <article className="bg-mist pb-24 lg:pb-0">
      <DetailHero
        crumbs={[{ href: "/", label: t("nav.home") }, { href: "/activities", label: t("nav.activities") }, ...(primary ? [{ href: `/activities?destination=${primary.slug}`, label: primary.name }] : [])]}
        script={t("hd.tierIn", { tier: item.interest ? interestLabel(t, item.interest) : t("ad.experience"), place: primary?.name ?? "Sri Lanka" })}
        title={item.title}
        intro={item.description[0] ? firstSentence(item.description[0]) : item.summary}
        facts={[
          ...(item.rating != null ? [<><Star size={15} className="fill-sun text-sun" aria-hidden /> {item.rating.toFixed(1)}{item.reviewCount ? <span className="text-ink-faint">({compact(item.reviewCount)})</span> : null}</>] : []),
          ...(item.duration ? [<><Clock size={15} className="text-sun-deep" aria-hidden /> {item.duration}</>] : []),
          ...(item.priceFromUsd != null ? [<><Wallet size={15} className="text-sun-deep" aria-hidden /> {t("ad.from", { price: usd(item.priceFromUsd) })}</>] : []),
          <><MapPin size={15} className="text-sun-deep" aria-hidden /> {where}</>,
        ]}
        actions={<>
          {partner && <a href={goHref("activity", item.slug, partner, from)} {...PARTNER_LINK_PROPS} className={buttonClass("primary", "lg")}>{t("ad.bookGyg")} <ArrowUpRight size={18} aria-hidden /></a>}
          <ButtonLink href={plan} variant={partner ? "sun" : "primary"} size="lg"><Sparkles size={18} aria-hidden /> {t("hd.plan")}</ButtonLink>
        </>}
        photos={item.images} alt={item.title}
      />

      <section className="bg-white py-16 sm:py-24">
        <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <div className="min-w-0 max-w-[44rem]">
            <SectionHead kicker={t("ad.exp")} title={t("ad.do")} />
            <Reveal><Body paragraphs={paragraphs} /></Reveal>
            {item.whySelected && <Reveal><PullQuote label={t("hd.why")}>{item.whySelected}</PullQuote></Reveal>}
            {item.important && (
              <Reveal className="mb-10 flex gap-3 rounded-2xl bg-warn-soft p-5 text-ink">
                <Info size={20} className="mt-0.5 shrink-0 text-warn" aria-hidden />
                <p><b>{t("ad.good")}</b> {item.important.replace(/^Important:\s*/i, "")}</p>
              </Reveal>
            )}

            <Reveal className="mt-10">
              <h3 className="text-xl font-extrabold text-ink">{t("ad.before")}</h3>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <Fact label={t("ad.duration")} value={item.duration || t("ad.onPartner")} />
                <Fact label={t("ad.rating")} value={item.rating != null ? `${item.rating.toFixed(1)} / 5${item.reviewCount ? ` · ${t("hd.nReviews", { n: compact(item.reviewCount) })}` : ""}` : t("ad.new")} />
                <Fact label={t("ad.price")} value={item.priceFromUsd != null ? t("ad.fromPP", { price: usd(item.priceFromUsd) }) : t("ad.onPartner")} />
                <Fact label={t("ad.booking")} value={partner ? t("ad.instant") : t("ad.askUs")} />
              </dl>
              <p className="mt-3 text-xs text-ink-faint">{checked ? t("ad.checkedOn", { date: checked }) : t("ad.checked")}</p>
            </Reveal>

            {primary && (
              <Reveal className="mt-12 overflow-hidden rounded-[1.5rem] border border-line bg-mist">
                <div className="h-56 sm:h-64"><IslandMap points={points} focus="island" className="size-full rounded-none ring-0" /></div>
                <div className="flex flex-wrap items-end justify-between gap-4 p-6">
                  <div>
                    <p className="script text-2xl leading-none">{t("ad.where")}</p>
                    <p className="mt-2 text-xl font-extrabold text-ink">{item.destinations.map((d) => d.name).join(", ")}</p>
                    <p className="mt-1 text-sm text-ink-soft">{primary.tagline}{primary.bestTime ? ` · ${t("hd.bestTime", { time: primary.bestTime })}` : ""}</p>
                  </div>
                  <Link href={`/destinations/${primary.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline">{t("hd.explore", { place: primary.name })} <ArrowRight size={16} /></Link>
                </div>
              </Reveal>
            )}
          </div>

          <div className="hidden lg:block">
            <BookingPanel className="sticky top-28" type="activity" slug={item.slug} partners={partner ? [partner] : []} planHref={plan} from={from}
              title={item.title} priceLine={item.priceFromUsd != null ? <b>{t("ad.fromPP", { price: usd(item.priceFromUsd) })}</b> : undefined} />
          </div>
        </div>
      </section>

      {item.images[3] && <div className="container-page pt-16"><Figure src={item.images[3]} alt={item.title} ratio="aspect-[4/3] sm:aspect-[5/2]" size="lg" /></div>}

      {item.nearbyActivities.length > 0 && (
        <section className="container-page py-16 sm:py-24">
          <SectionHead kicker={t("ad.keep")} title={primary ? t("ad.moreAround", { place: primary.name }) : t("ad.moreHere")} />
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {item.nearbyActivities.map((a, i) => <Reveal key={a.slug} delay={(i % 3) * 80}><ActivityTile item={a} /></Reveal>)}
          </div>
        </section>
      )}

      {item.nearbyHotels.length > 0 && (
        <section className="bg-white py-16 sm:py-24">
          <div className="container-page">
            <SectionHead kicker={t("ad.stayNear")} title={t("ad.whereStay", { place: primary?.name ?? "Sri Lanka" })} />
            <StayList hotels={item.nearbyHotels} destination={primary?.name} limit={6} />
          </div>
        </section>
      )}

      <div className="container-page py-12 lg:hidden">
        <BookingPanel type="activity" slug={item.slug} partners={partner ? [partner] : []} planHref={plan} from={from} title={item.title} />
      </div>
      <MobileBookBar type="activity" slug={item.slug} partner={partner} planHref={plan} from={from}
        note={item.priceFromUsd != null ? t("ad.fromPP", { price: usd(item.priceFromUsd) }) : undefined} />
    </article>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-mist p-4"><dt className="text-xs font-semibold text-ink-faint">{label}</dt><dd className="mt-1 font-semibold text-ink">{value}</dd></div>;
}
