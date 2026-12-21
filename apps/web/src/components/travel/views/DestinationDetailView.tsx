"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, BedDouble, CalendarDays, Compass, Moon, Sparkles, Trophy } from "lucide-react";
import type { DestinationDetail } from "@/lib/travel";
import type { CarCatalog } from "@/lib/cars";
import { planHref } from "@/lib/travelShared";
import { Body, Figure, SectionHead } from "@/components/travel/Article";
import { DetailHero } from "@/components/travel/DetailHero";
import { ActivityStory, DestinationTile } from "@/components/travel/Cards";
import { StayList } from "@/components/travel/StayList";
import { CarExplorer } from "@/components/cars/CarExplorer";
import { Reveal } from "@/components/site/Reveal";
import { IslandMap } from "@/components/site/IslandMap";
import { ButtonLink } from "@/components/ui/Button";
import { useT, interestLabel, type TKey } from "@/lib/i18n";

export function DestinationDetailView({ place, cars }: { place: DestinationDetail; cars: CarCatalog | null }) {
  const { t } = useT();
  const plural = (n: number, one: TKey, many: TKey) => t(n === 1 ? one : many, { n });
  const localCars = cars?.cars.filter((car) => car.destination.slug === place.slug) ?? [];
  const [h1, h2, h3, pairA, pairB, wide] = place.gallery;
  const [lead, ...rest] = place.story;
  const plan = planHref([place.name], place.interests[0]);
  const points = [
    { id: place.slug, lat: place.latitude, lng: place.longitude, title: place.name, subtitle: place.region, kind: "city" as const },
    ...place.highlights.filter((h) => h.latitude != null && h.longitude != null)
      .map((h, i) => ({ id: `h-${i}`, lat: h.latitude!, lng: h.longitude!, title: h.name, subtitle: h.interest, kind: "activity" as const })),
  ];

  useEffect(() => {
    if (window.location.hash !== "#stays") return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("stays")?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [place.slug]);

  return (
    <article className="bg-mist">
      <DetailHero
        crumbs={[{ href: "/", label: t("nav.home") }, { href: "/destinations", label: t("nav.destinations") }, { href: `/destinations/${place.slug}`, label: place.name }]}
        script={place.region || "Sri Lanka"}
        title={place.name}
        intro={`${place.tagline}. ${place.story[0]?.split(/(?<=\.)\s/)[0] ?? ""}`}
        facts={[
          <><Trophy size={15} className="text-sun-deep" aria-hidden /> {t("dd.rank", { n: place.rankPosition })}</>,
          <><CalendarDays size={15} className="text-sun-deep" aria-hidden /> {place.bestTime.split(/[;(]/)[0].trim() || t("dd.yearRound")}</>,
          <><Moon size={15} className="text-sun-deep" aria-hidden /> {t("dd.idealN", { nights: plural(place.nights.ideal, "dd.night", "dd.nights") })}</>,
          ...(place.activities.length ? [<><Compass size={15} className="text-sun-deep" aria-hidden /> {plural(place.activities.length, "dd.activity", "dd.activities")}</>] : []),
          ...(place.hotels.length ? [<><BedDouble size={15} className="text-sun-deep" aria-hidden /> {plural(place.hotels.length, "dd.stay", "dd.staysN")}</>] : []),
        ]}
        actions={<>
          <ButtonLink href={plan} variant="sun" size="lg"><Sparkles size={18} aria-hidden /> {t("dd.planHere")}</ButtonLink>
          {place.hotels.length > 0 && (
            <ButtonLink
              href="#stays"
              variant="secondary"
              size="lg"
              onClick={(event) => {
                if (window.location.hash !== "#stays") return;
                event.preventDefault();
                document.getElementById("stays")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              {t("dd.seeStays")}
            </ButtonLink>
          )}
        </>}
        photos={[h1, h2, h3].filter(Boolean)} alt={`${place.name}, Sri Lanka`}
      />

      {/* The story */}
      <section className="bg-white py-16 sm:py-24">
        <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <div className="min-w-0 max-w-[44rem]">
            <SectionHead kicker={t("dd.story")} title={t("dd.love", { place: place.name })} />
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
                    className="rounded-full bg-lagoon-soft px-4 py-2 text-sm font-semibold text-lagoon-deep transition hover:bg-lagoon hover:text-white">{interestLabel(t, interest)}</Link>
                ))}
              </Reveal>
            )}
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="overflow-hidden rounded-[1.5rem] border border-line bg-mist">
              <div className="h-60"><IslandMap points={points} focus="island" className="size-full rounded-none ring-0" /></div>
              <div className="p-6">
                <p className="script text-2xl leading-none">{t("dd.glance")}</p>
                <dl className="mt-4 space-y-3 text-sm">
                  <Row label={t("dd.province")} value={place.province} />
                  <Row label={t("dd.bestTime")} value={place.bestTime || t("dd.yearRound")} />
                  <Row label={t("dd.ideal")} value={plural(place.nights.ideal, "dd.night", "dd.nights")} />
                  <Row label={t("dd.stays")} value={String(place.hotels.length)} />
                </dl>
                <ButtonLink href={plan} className="mt-6 w-full"><Sparkles size={17} aria-hidden /> {t("dd.planHere")}</ButtonLink>
                <p className="mt-2 text-center text-xs text-ink-faint">{t("dd.free")}</p>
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
            <SectionHead light kicker={t("dd.see")} title={t("dd.highlights", { place: place.name })} />
            <ol className="grid gap-4 sm:grid-cols-2">
              {place.highlights.map((h, i) => (
                <Reveal as="li" key={h.name} delay={(i % 4) * 70} className="rounded-[1.25rem] bg-white/8 p-6 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/12">
                  <div className="flex items-start gap-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sun text-lg font-extrabold text-ink">{i + 1}</span>
                    <div>
                      <h3 className="text-lg font-bold text-white">{h.name}</h3>
                      <p className="mt-0.5 text-xs font-semibold text-sun">{h.interest ? interestLabel(t, h.interest) : ""}{h.hours ? ` · ${t("dd.hours", { n: h.hours })}` : ""}</p>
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
          <SectionHead kicker={t("nav.things")} title={t("dd.exps", { place: place.name })}
            action={<Link href={`/activities?destination=${place.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline">{t("dd.allActs")} <ArrowRight size={16} /></Link>}>
            {t("dd.acts.x")}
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
          <SectionHead kicker={t("dd.whereStay")} title={t("dd.staysIn", { place: place.name })}>
            {t("dd.stays.x")}
          </SectionHead>
          <StayList hotels={place.hotels} destination={place.name} slug={place.slug} />
        </section>
      )}

      {/* Car rental near this destination */}
      {cars && localCars.length > 0 && (
        <section id="cars" className="scroll-mt-24 py-16 sm:py-24">
          <div className="container-page">
            <SectionHead kicker={t("dd.getAround")} title={t("dd.carsIn", { place: place.name })}
              action={<Link href={`/car-rental?destination=${place.slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-lagoon hover:underline">{t("dd.allCars")} <ArrowRight size={15} /></Link>}>
              {t("dd.cars.x", { place: place.name })}
            </SectionHead>
            <CarExplorer cars={localCars} destination={place.slug} lockDestination fromPage={`/destinations/${place.slug}`} />
          </div>
        </section>
      )}

      {/* Nearby (within ~80 km) */}
      {place.nearby.length > 0 && (
        <section className="bg-white py-16 sm:py-24">
          <div className="container-page">
            <SectionHead kicker={t("dd.close")} title={t("dd.combine")} >{t("dd.drive", { place: place.name })}</SectionHead>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {place.nearby.map((other, i) => (
                <Reveal key={other.slug} delay={i * 80}>
                  <DestinationTile item={{ ...other, tagline: other.distanceKm != null ? t("dd.kmAway", { n: other.distanceKm }) : other.tagline }} />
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
            <p className="script text-3xl">{t("dd.yourWay")}</p>
            <h2 className="mt-2 max-w-2xl text-3xl font-extrabold text-white sm:text-4xl">{t("dd.turn", { place: place.name })}</h2>
          </div>
          <ButtonLink href={plan} variant="sun" size="lg">{t("dd.start")} <ArrowRight size={18} /></ButtonLink>
        </div>
      </section>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 border-b border-line/70 pb-3 last:border-0"><dt className="text-ink-faint">{label}</dt><dd className="text-right font-medium text-ink">{value}</dd></div>;
}
