import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, BedDouble, CalendarDays, Compass, Moon, Sparkles, Trophy } from "lucide-react";
import { getDestination, isSlug, type DestinationDetail } from "@/lib/travel";
import { photo, planHref, plural } from "@/lib/travelShared";
import { Body, Figure, SectionHead } from "@/components/travel/Article";
import { DetailHero } from "@/components/travel/DetailHero";
import { ActivityStory, DestinationTile } from "@/components/travel/Cards";
import { StayList } from "@/components/travel/StayList";
import { Reveal } from "@/components/site/Reveal";
import { IslandMap } from "@/components/site/IslandMap";
import { ButtonLink } from "@/components/ui/Button";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return {};
  const place = await getDestination(slug).catch(() => null);
  if (!place) return { title: "Destination not found" };
  const description = `${place.tagline}. ${place.story[0] ?? ""}`.slice(0, 158);
  return {
    title: `${place.name}, Sri Lanka — things to do & where to stay`, description,
    alternates: { canonical: `/destinations/${place.slug}` },
    openGraph: { title: `${place.name}, Sri Lanka`, description, images: place.gallery[0] ? [photo(place.gallery[0], "lg")] : undefined },
  };
}

export default function DestinationPage({ params }: Props) {
  return <Suspense fallback={<div className="min-h-screen bg-mist" />}><DestinationView params={params} /></Suspense>;
}

async function DestinationView({ params }: Props) {
  // Always rendered at request time (data comes from the API), then cached for a minute.
  await connection();
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const place = await getDestination(slug);
  if (!place) notFound();
  return <Destination place={place} />;
}

function Destination({ place }: { place: DestinationDetail }) {
  const [h1, h2, h3, pairA, pairB, wide] = place.gallery;
  const [lead, ...rest] = place.story;
  const plan = planHref([place.name], place.interests[0]);
  const points = [
    { id: place.slug, lat: place.latitude, lng: place.longitude, title: place.name, subtitle: place.region, kind: "city" as const },
    ...place.highlights.filter((h) => h.latitude != null && h.longitude != null)
      .map((h, i) => ({ id: `h-${i}`, lat: h.latitude!, lng: h.longitude!, title: h.name, subtitle: h.interest, kind: "activity" as const })),
  ];

  return (
    <article className="bg-mist">
      <DetailHero
        crumbs={[{ href: "/", label: "Home" }, { href: "/destinations", label: "Destinations" }, { href: `/destinations/${place.slug}`, label: place.name }]}
        script={place.region || "Sri Lanka"}
        title={place.name}
        intro={`${place.tagline}. ${place.story[0]?.split(/(?<=\.)\s/)[0] ?? ""}`}
        facts={[
          <><Trophy size={15} className="text-sun-deep" aria-hidden /> No. {place.rankPosition} most visited</>,
          <><CalendarDays size={15} className="text-sun-deep" aria-hidden /> {place.bestTime.split(/[;(]/)[0].trim() || "Year-round"}</>,
          <><Moon size={15} className="text-sun-deep" aria-hidden /> {plural(place.nights.ideal, "night")} ideal</>,
          ...(place.activities.length ? [<><Compass size={15} className="text-sun-deep" aria-hidden /> {plural(place.activities.length, "activity", "activities")}</>] : []),
          ...(place.hotels.length ? [<><BedDouble size={15} className="text-sun-deep" aria-hidden /> {plural(place.hotels.length, "stay")}</>] : []),
        ]}
        actions={<>
          <ButtonLink href={plan} variant="sun" size="lg"><Sparkles size={18} aria-hidden /> Plan a trip here</ButtonLink>
          {place.hotels.length > 0 && <ButtonLink href="#stays" variant="secondary" size="lg">See stays</ButtonLink>}
        </>}
        photos={[h1, h2, h3].filter(Boolean)} alt={`${place.name}, Sri Lanka`}
      />

      {/* The story */}
      <section className="bg-white py-16 sm:py-24">
        <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <div className="min-w-0 max-w-[44rem]">
            <SectionHead kicker="The story" title={`Why travellers love ${place.name}`} />
            {lead && <Reveal><Body paragraphs={[lead]} /></Reveal>}
            {(pairA || pairB) && (
              <Reveal className="my-10 grid grid-cols-2 gap-3 sm:gap-4">
                {pairA && <Figure src={pairA} alt={place.name} ratio="aspect-[4/5]" sizes="(min-width: 640px) 30vw, 50vw" />}
                {pairB && <Figure src={pairB} alt={place.name} ratio="aspect-[4/5]" className="mt-8 sm:mt-14" sizes="(min-width: 640px) 30vw, 50vw" />}
              </Reveal>
            )}
            {rest.length > 0 && <Reveal><Body paragraphs={rest} dropCap={false} /></Reveal>}
            {place.interests.length > 0 && (
              <Reveal className="mt-8 flex flex-wrap gap-2">
                {place.interests.map((interest) => (
                  <Link key={interest} href={`/activities?interest=${encodeURIComponent(interest)}`}
                    className="rounded-full bg-lagoon-soft px-4 py-2 text-sm font-semibold text-lagoon-deep transition hover:bg-lagoon hover:text-white">{interest}</Link>
                ))}
              </Reveal>
            )}
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="overflow-hidden rounded-[1.5rem] border border-line bg-mist">
              <div className="h-60"><IslandMap points={points} focus="island" className="size-full rounded-none ring-0" /></div>
              <div className="p-6">
                <p className="script text-2xl leading-none">At a glance</p>
                <dl className="mt-4 space-y-3 text-sm">
                  <Row label="Province" value={place.province} />
                  <Row label="Best time" value={place.bestTime || "Year-round"} />
                  <Row label="Ideal stay" value={plural(place.nights.ideal, "night")} />
                  <Row label="Stays" value={String(place.hotels.length)} />
                </dl>
                <ButtonLink href={plan} className="mt-6 w-full"><Sparkles size={17} aria-hidden /> Plan a trip here</ButtonLink>
                <p className="mt-2 text-center text-xs text-ink-faint">Free · no obligation to book</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Highlights */}
      {place.highlights.length > 0 && (
        <section className="relative overflow-hidden bg-lagoon py-16 text-white sm:py-24">
          <span aria-hidden className="absolute -left-24 bottom-0 size-80 rounded-full bg-lagoon-deep" />
          <span aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full bg-sun/90" />
          <div className="container-page relative">
            <SectionHead light kicker="What to see" title={`The highlights of ${place.name}`} />
            <ol className="grid gap-4 sm:grid-cols-2">
              {place.highlights.map((h, i) => (
                <Reveal as="li" key={h.name} delay={(i % 4) * 70} className="rounded-[1.25rem] bg-white/8 p-6 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/12">
                  <div className="flex items-start gap-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sun text-lg font-extrabold text-ink">{i + 1}</span>
                    <div>
                      <h3 className="text-lg font-bold text-white">{h.name}</h3>
                      <p className="mt-0.5 text-xs font-semibold text-sun">{h.interest}{h.hours ? ` · about ${h.hours} h` : ""}</p>
                      {h.description && <p className="mt-2 text-[0.95rem] leading-relaxed text-white/80">{h.description}</p>}
                    </div>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Things to do */}
      {place.activities.length > 0 && (
        <section className="container-page py-16 sm:py-24">
          <SectionHead kicker="Things to do" title={`Experiences in ${place.name}`}
            action={<Link href={`/activities?destination=${place.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline">All activities <ArrowRight size={16} /></Link>}>
            Hand-picked tours with strong reviews — book instantly, or let us fit them into your plan.
          </SectionHead>
          <div className="grid gap-x-10 gap-y-12 md:grid-cols-2">
            {place.activities.map((item, i) => <Reveal key={item.slug} delay={(i % 2) * 90}><ActivityStory item={item} /></Reveal>)}
          </div>
        </section>
      )}

      {wide && <div className="container-page"><Reveal><Figure src={wide} alt={place.name} ratio="aspect-[4/3] sm:aspect-[5/2]" size="lg" sizes="(min-width: 1216px) 1152px, 100vw" /></Reveal></div>}

      {/* Where to stay */}
      {place.hotels.length > 0 && (
        <section id="stays" className="container-page scroll-mt-24 py-16 sm:py-24">
          <SectionHead kicker="Where to stay" title={`Stays in ${place.name}`}>
            Chosen for location, guest scores and value — compare prices on Booking.com and Agoda.
          </SectionHead>
          <StayList hotels={place.hotels} destination={place.name} slug={place.slug} />
        </section>
      )}

      {/* Nearby (within ~80 km) */}
      {place.nearby.length > 0 && (
        <section className="bg-white py-16 sm:py-24">
          <div className="container-page">
            <SectionHead kicker="Close by" title="Easy to combine" >Places within an easy drive of {place.name}.</SectionHead>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {place.nearby.map((other, i) => (
                <Reveal key={other.slug} delay={i * 80}>
                  <DestinationTile item={{ ...other, tagline: `${other.distanceKm} km away` }} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="relative overflow-hidden bg-lagoon py-16 text-white sm:py-20">
        <span aria-hidden className="absolute -right-20 -top-24 size-72 rounded-full bg-sun/90" />
        <div className="container-page relative flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-end">
          <div>
            <p className="script text-3xl">Your trip, your way</p>
            <h2 className="mt-2 max-w-2xl text-3xl font-extrabold text-white sm:text-4xl">Turn {place.name} into a full Sri Lanka route</h2>
          </div>
          <ButtonLink href={plan} variant="sun" size="lg">Start planning <ArrowRight size={18} /></ButtonLink>
        </div>
      </section>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 border-b border-line/70 pb-3 last:border-0"><dt className="text-ink-faint">{label}</dt><dd className="text-right font-medium text-ink">{value}</dd></div>;
}
