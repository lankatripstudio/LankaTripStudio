import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, ArrowUpRight, Clock, Info, MapPin, Sparkles, Star, Wallet } from "lucide-react";
import { getActivity, isSlug, type ActivityDetail } from "@/lib/travel";
import { PARTNER_LINK_PROPS, compact, goHref, photo, planHref, usd } from "@/lib/travelShared";
import { Body, Figure, PullQuote, SectionHead } from "@/components/travel/Article";
import { DetailHero } from "@/components/travel/DetailHero";
import { ActivityTile } from "@/components/travel/Cards";
import { StayList } from "@/components/travel/StayList";
import { BookingPanel } from "@/components/travel/BookingPanel";
import { MobileBookBar } from "@/components/travel/MobileBookBar";
import { Reveal } from "@/components/site/Reveal";
import { IslandMap } from "@/components/site/IslandMap";
import { ButtonLink, buttonClass } from "@/components/ui/Button";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return {};
  const item = await getActivity(slug).catch(() => null);
  if (!item) return { title: "Activity not found" };
  const description = (item.description[0] ?? item.summary).slice(0, 158);
  return { title: `${item.title} — ${item.destinations.map((d) => d.name).join(", ")}`, description,
    alternates: { canonical: `/activities/${item.slug}` },
    openGraph: { title: item.title, description, images: item.images[0] ? [photo(item.images[0], "lg")] : undefined } };
}

export default function ActivityPage({ params }: Props) {
  return <Suspense fallback={<div className="min-h-screen bg-mist" />}><ActivityView params={params} /></Suspense>;
}

async function ActivityView({ params }: Props) {
  // Always rendered at request time (data comes from the API), then cached for a minute.
  await connection();
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const item = await getActivity(slug);
  if (!item) notFound();
  return <Activity item={item} />;
}

const firstSentence = (text: string) => text.match(/^(.+?[.!?])(\s|$)/)?.[1] ?? text;

function Activity({ item }: { item: ActivityDetail }) {
  const primary = item.destinations[0];
  const from = `/activities/${item.slug}`;
  const plan = planHref(item.destinations.map((d) => d.name), item.interest);
  const partner = item.partner ? "getyourguide" as const : null;
  const where = item.destinations.map((d) => d.name).join(" · ");
  const points = item.destinations.map((d) => ({ id: d.slug, lat: d.latitude, lng: d.longitude, title: d.name, subtitle: d.region, kind: "city" as const, href: `/destinations/${d.slug}` }));
  const checked = item.lastCheckedAt ? new Date(item.lastCheckedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;
  const paragraphs = item.description.length ? item.description : [item.summary];

  return (
    <article className="bg-mist pb-24 lg:pb-0">
      <DetailHero
        crumbs={[{ href: "/", label: "Home" }, { href: "/activities", label: "Activities" }, ...(primary ? [{ href: `/activities?destination=${primary.slug}`, label: primary.name }] : [])]}
        script={`${item.interest || "Experience"} in ${primary?.name ?? "Sri Lanka"}`}
        title={item.title}
        intro={item.description[0] ? firstSentence(item.description[0]) : item.summary}
        facts={[
          ...(item.rating != null ? [<><Star size={15} className="fill-sun text-sun" aria-hidden /> {item.rating.toFixed(1)}{item.reviewCount ? <span className="text-ink-faint">({compact(item.reviewCount)})</span> : null}</>] : []),
          ...(item.duration ? [<><Clock size={15} className="text-sun-deep" aria-hidden /> {item.duration}</>] : []),
          ...(item.priceFromUsd != null ? [<><Wallet size={15} className="text-sun-deep" aria-hidden /> from {usd(item.priceFromUsd)}</>] : []),
          <><MapPin size={15} className="text-sun-deep" aria-hidden /> {where}</>,
        ]}
        actions={<>
          {partner && <a href={goHref("activity", item.slug, partner, from)} {...PARTNER_LINK_PROPS} className={buttonClass("primary", "lg")}>Book on GetYourGuide <ArrowUpRight size={18} aria-hidden /></a>}
          <ButtonLink href={plan} variant={partner ? "sun" : "primary"} size="lg"><Sparkles size={18} aria-hidden /> Plan with us</ButtonLink>
        </>}
        photos={item.images} alt={item.title}
      />

      <section className="bg-white py-16 sm:py-24">
        <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <div className="min-w-0 max-w-[44rem]">
            <SectionHead kicker="The experience" title="What you’ll do" />
            <Reveal><Body paragraphs={paragraphs} /></Reveal>
            {item.whySelected && <Reveal><PullQuote label="Why we picked it">{item.whySelected}</PullQuote></Reveal>}
            {item.important && (
              <Reveal className="mb-10 flex gap-3 rounded-2xl bg-warn-soft p-5 text-ink">
                <Info size={20} className="mt-0.5 shrink-0 text-warn" aria-hidden />
                <p><b>Good to know:</b> {item.important.replace(/^Important:\s*/i, "")}</p>
              </Reveal>
            )}

            <Reveal className="mt-10">
              <h3 className="text-xl font-extrabold text-ink">Before you book</h3>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <Fact label="Duration" value={item.duration || "On the partner page"} />
                <Fact label="Traveller rating" value={item.rating != null ? `${item.rating.toFixed(1)} / 5${item.reviewCount ? ` · ${compact(item.reviewCount)} reviews` : ""}` : "New — not rated yet"} />
                <Fact label="Price" value={item.priceFromUsd != null ? `From ${usd(item.priceFromUsd)} per person` : "On the partner page"} />
                <Fact label="Booking" value={partner ? "Instant confirmation on GetYourGuide" : "Ask us to arrange it"} />
              </dl>
              <p className="mt-3 text-xs text-ink-faint">Ratings and prices last checked{checked ? ` on ${checked}` : ""}. The live price is always on GetYourGuide.</p>
            </Reveal>

            {primary && (
              <Reveal className="mt-12 overflow-hidden rounded-[1.5rem] border border-line bg-mist">
                <div className="h-56 sm:h-64"><IslandMap points={points} focus="island" className="size-full rounded-none ring-0" /></div>
                <div className="flex flex-wrap items-end justify-between gap-4 p-6">
                  <div>
                    <p className="script text-2xl leading-none">Where it happens</p>
                    <p className="mt-2 text-xl font-extrabold text-ink">{item.destinations.map((d) => d.name).join(", ")}</p>
                    <p className="mt-1 text-sm text-ink-soft">{primary.tagline}{primary.bestTime ? ` · Best time: ${primary.bestTime}` : ""}</p>
                  </div>
                  <Link href={`/destinations/${primary.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline">Explore {primary.name} <ArrowRight size={16} /></Link>
                </div>
              </Reveal>
            )}
          </div>

          <div className="hidden lg:block">
            <BookingPanel className="sticky top-28" type="activity" slug={item.slug} partners={partner ? [partner] : []} planHref={plan} from={from}
              title={item.title} priceLine={item.priceFromUsd != null ? <>From <b>{usd(item.priceFromUsd)}</b> per person</> : undefined} />
          </div>
        </div>
      </section>

      {item.images[3] && <div className="container-page pt-16"><Figure src={item.images[3]} alt={item.title} ratio="aspect-[4/3] sm:aspect-[5/2]" size="lg" /></div>}

      {item.nearbyActivities.length > 0 && (
        <section className="container-page py-16 sm:py-24">
          <SectionHead kicker="Keep exploring" title={`More to do around ${primary?.name ?? "here"}`} />
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {item.nearbyActivities.map((a, i) => <Reveal key={a.slug} delay={(i % 3) * 80}><ActivityTile item={a} /></Reveal>)}
          </div>
        </section>
      )}

      {item.nearbyHotels.length > 0 && (
        <section className="bg-white py-16 sm:py-24">
          <div className="container-page">
            <SectionHead kicker="Stay nearby" title={`Where to stay in ${primary?.name}`} />
            <StayList hotels={item.nearbyHotels} destination={primary?.name} limit={6} />
          </div>
        </section>
      )}

      <div className="container-page py-12 lg:hidden">
        <BookingPanel type="activity" slug={item.slug} partners={partner ? [partner] : []} planHref={plan} from={from} title={item.title} />
      </div>
      <MobileBookBar type="activity" slug={item.slug} partner={partner} planHref={plan} from={from}
        note={item.priceFromUsd != null ? `From ${usd(item.priceFromUsd)} per person` : undefined} />
    </article>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-mist p-4"><dt className="text-xs font-semibold text-ink-faint">{label}</dt><dd className="mt-1 font-semibold text-ink">{value}</dd></div>;
}
