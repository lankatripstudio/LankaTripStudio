import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, ArrowUpRight, MapPin, Sparkles, Star } from "lucide-react";
import { getHotel, isSlug, type HotelDetail } from "@/lib/travel";
import { PARTNER_LINK_PROPS, compact, goHref, photo, photoCredit, pickedBecause, planHref, scoreWord, type PartnerKey } from "@/lib/travelShared";
import { Body, Figure, PullQuote, SectionHead } from "@/components/travel/Article";
import { DetailHero } from "@/components/travel/DetailHero";
import { HotelPlaceholder } from "@/components/travel/Media";
import { ActivityTile, Stars } from "@/components/travel/Cards";
import { StayList } from "@/components/travel/StayList";
import { BookingPanel } from "@/components/travel/BookingPanel";
import { MobileBookBar } from "@/components/travel/MobileBookBar";
import { Reveal } from "@/components/site/Reveal";
import { ButtonLink, buttonClass } from "@/components/ui/Button";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return {};
  const hotel = await getHotel(slug).catch(() => null);
  if (!hotel) return { title: "Stay not found" };
  const where = hotel.destinations.map((d) => d.name).join(", ");
  const description = (pickedBecause(hotel.whySelected) || hotel.description[0] || `${hotel.name} in ${where}, Sri Lanka.`).slice(0, 158);
  return { title: `${hotel.name}, ${where} — compare prices`, description, alternates: { canonical: `/hotels/${hotel.slug}` },
    openGraph: { title: hotel.name, description, images: hotel.images[0] ? [photo(hotel.images[0], "lg")] : undefined } };
}

export default function HotelPage({ params }: Props) {
  return <Suspense fallback={<div className="min-h-screen bg-mist" />}><HotelView params={params} /></Suspense>;
}

async function HotelView({ params }: Props) {
  // Always rendered at request time (data comes from the API), then cached for a minute.
  await connection();
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const hotel = await getHotel(slug);
  if (!hotel) notFound();
  return <Hotel hotel={hotel} />;
}

function Hotel({ hotel }: { hotel: HotelDetail }) {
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
    : [`${hotel.name} is a ${hotel.tier ? `${hotel.tier.toLowerCase()} ` : ""}stay in ${where || "Sri Lanka"}. Rooms, photos and live prices are on the booking sites.`];
  const checked = hotel.lastCheckedAt ? new Date(hotel.lastCheckedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;
  const own = hotel.images;
  const google = own.length ? [] : hotel.googlePhotos;
  const photos = own.length ? own : google.map((g) => g.src);
  const credits = [...new Set(google.slice(0, 3).map((g) => g.credit))];
  const ownCredits = [...new Set(own.slice(0, 3).map(photoCredit).filter(Boolean))];

  const verdict = best != null ? (
    <div className="relative overflow-hidden rounded-[1.75rem] bg-lagoon p-7 text-white shadow-[var(--shadow-lift)]">
      <span aria-hidden className="absolute -right-10 -top-10 size-36 rounded-full bg-sun/90" />
      <p className="script relative text-2xl leading-none">Guests say</p>
      <p className="relative mt-3 flex items-baseline gap-3"><span className="text-6xl font-extrabold leading-none">{best.toFixed(1)}</span><span className="text-xl font-semibold text-white/85">{scoreWord(best)}</span></p>
      <ul className="relative mt-5 space-y-2 text-sm">
        {scores.map((s) => (
          <li key={s.key}>
            <a href={goHref("hotel", hotel.slug, s.key, from)} {...PARTNER_LINK_PROPS} className="group flex items-center justify-between gap-3 rounded-xl bg-white/10 px-4 py-3 transition hover:bg-white/20">
              <span>{s.source}<span className="text-white/60"> · {s.reviews ? `${compact(s.reviews)} reviews` : "reviews"}</span></span>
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
        crumbs={[{ href: "/", label: "Home" }, { href: "/hotels", label: "Hotels" }, ...(primary ? [{ href: `/hotels?destination=${primary.slug}`, label: primary.name }] : [])]}
        script={`${hotel.tier || "Stay"} in ${primary?.name ?? "Sri Lanka"}`}
        title={hotel.name}
        intro={why || undefined}
        facts={[
          <><MapPin size={15} className="text-sun-deep" aria-hidden /> {where || "Sri Lanka"}</>,
          ...(hotel.stars ? [<><Stars count={hotel.stars} /> {hotel.stars}-star</>] : []),
          ...(best != null ? [<><Star size={15} className="fill-sun text-sun" aria-hidden /> {best.toFixed(1)} {scoreWord(best)}</>] : []),
        ]}
        actions={<>
          {hotel.partners[0] && <a href={goHref("hotel", hotel.slug, hotel.partners[0] as PartnerKey, from)} {...PARTNER_LINK_PROPS} className={buttonClass("primary", "lg")}>
            Book on {hotel.partners[0] === "booking" ? "Booking.com" : "Agoda"} <ArrowUpRight size={18} aria-hidden /></a>}
          <ButtonLink href={plan} variant="sun" size="lg"><Sparkles size={18} aria-hidden /> Plan with us</ButtonLink>
        </>}
        photos={photos} alt={hotel.name}
        aside={verdict}
        placeholder={<HotelPlaceholder name={hotel.name} where={where || "Sri Lanka"} large className="aspect-[4/3] w-full" />}
        credit={google.length ? <>Photos: {credits.join(", ")} · Google Maps</>
          : ownCredits.length ? <>Photos: {ownCredits.join("; ")} · via Wikimedia Commons</> : undefined}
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
            <SectionHead kicker="The stay" title={`About ${hotel.name}`} />
            <Reveal><Body paragraphs={about} /></Reveal>
            {why && hotel.description.length > 0 && <Reveal><PullQuote label="Why we picked it">{why}</PullQuote></Reveal>}

            <Reveal className="mt-10">
              <h3 className="text-xl font-extrabold text-ink">The details</h3>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <Fact label="Style" value={[hotel.tier || "Hotel", hotel.stars ? `${hotel.stars}-star` : ""].filter(Boolean).join(" · ")} />
                <Fact label="Location" value={where || "Sri Lanka"} />
                {scores.map((s) => <Fact key={s.key} label={`${s.source} guests`} value={`${s.score.toFixed(1)} / 10${s.reviews ? ` · ${s.reviews.toLocaleString("en")} reviews` : ""}`} />)}
              </dl>
              <p className="mt-3 text-xs text-ink-faint">Scores last checked{checked ? ` on ${checked}` : ""}. Live prices, rooms and availability are on the booking sites.</p>
            </Reveal>

            {hotel.partners.length > 1 && (
              <Reveal className="mt-10 rounded-[1.5rem] bg-sand p-6 sm:p-7">
                <p className="script text-2xl leading-none">Save a little</p>
                <p className="mt-2 text-lg font-extrabold text-ink">Compare before you book</p>
                <p className="mt-1 text-ink-soft">The same room is often cheaper on one site. Check both — it takes a minute.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  {hotel.partners.map((p) => (
                    <a key={p} href={goHref("hotel", hotel.slug, p as PartnerKey, from)} {...PARTNER_LINK_PROPS} className={buttonClass("secondary", "md")}>
                      Prices on {p === "booking" ? "Booking.com" : "Agoda"} <ArrowUpRight size={16} />
                    </a>
                  ))}
                </div>
              </Reveal>
            )}

            {primary && (
              <Reveal className="mt-10 rounded-[1.5rem] border border-line p-6">
                <p className="script text-2xl leading-none">The destination</p>
                <p className="mt-2 text-xl font-extrabold text-ink">{primary.name}</p>
                <p className="mt-1 text-ink-soft">{primary.tagline}{primary.bestTime ? `. Best time: ${primary.bestTime}.` : "."}</p>
                <Link href={`/destinations/${primary.slug}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline">Explore {primary.name} <ArrowRight size={16} /></Link>
              </Reveal>
            )}
          </div>

          <div className="hidden lg:block">
            <BookingPanel className="sticky top-28" type="hotel" slug={hotel.slug} partners={partners} planHref={plan} from={from} title={hotel.name}
              priceLine={best != null ? <><b>{best.toFixed(1)}</b> guest score</> : undefined} />
          </div>
        </div>
      </section>

      {hotel.nearbyActivities.length > 0 && (
        <section className="container-page py-16 sm:py-24">
          <SectionHead kicker="Things to do nearby" title={`Make the most of ${primary?.name ?? "your stay"}`} />
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {hotel.nearbyActivities.map((a, i) => <Reveal key={a.slug} delay={(i % 3) * 80}><ActivityTile item={a} /></Reveal>)}
          </div>
        </section>
      )}

      {hotel.nearbyHotels.length > 0 && (
        <section className="bg-white py-16 sm:py-24">
          <div className="container-page">
            <SectionHead kicker="Other stays nearby" title="You might also like" />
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
