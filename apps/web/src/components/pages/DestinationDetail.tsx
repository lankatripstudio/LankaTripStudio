"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Compass, MapPin } from "lucide-react";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { interestLabel, useT } from "@/lib/i18n";
import { PageIntro } from "@/components/site/PageIntro";
import { PlaceCard } from "@/components/site/Cards";
import { ActivityCard, mapsLink } from "@/components/site/ActivityCard";
import { IslandMap } from "@/components/site/IslandMap";
import { ButtonLink } from "@/components/ui/Button";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { SafeImage } from "@/components/ui/SafeImage";
import { cityImage, slugify } from "@/lib/site";
import { stayProfile } from "@/lib/expertEngine";
import { cx } from "@/lib/cx";

export function DestinationDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { cities, listings, loading, error } = usePublicCatalog();
  const { t } = useT();
  const [interest, setInterest] = useState("All");
  const city = cities.find((item) => slugify(item.name) === slug);

  if (loading) {
    return <div className="container-page pt-28"><Skeleton className="h-72" /><Skeleton className="mt-6 h-40" /></div>;
  }
  if (!city) {
    return (
      <div className="container-page pb-10 pt-32">
        {error ? <Alert>{error}</Alert> : (
          <EmptyState title="We couldn't find that destination" action={<ButtonLink href="/destinations">See all destinations</ButtonLink>}>
            It may have been renamed or is not available right now.
          </EmptyState>
        )}
      </div>
    );
  }

  const profile = stayProfile(city);
  const stays = listings.filter((item) => item.city.toLowerCase() === city.name.toLowerCase());
  const placeInterests = [...new Set(city.places.map((place) => place.category))];
  const places = city.places.filter((place) => interest === "All" || place.category === interest);
  const mapped = city.places.filter((place) => place.lat != null && place.lng != null);
  const planHref = `/plan?mode=destination&cities=${encodeURIComponent(city.name)}`;
  const nights = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

  return (
    <>
      <PageIntro eyebrow={city.region.replace(" Province", "")} title={city.name}>{city.description}</PageIntro>

      <div className="container-page pb-16">
        <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-start">
          <SafeImage src={cityImage(city.name, city.imageUrl)} alt={city.name} className="aspect-[16/10] w-full rounded-[1.75rem] object-cover shadow-[var(--shadow-soft)]" />
          <div className="card p-6 md:p-7">
            <dl className="grid gap-5">
              <Fact icon={<CalendarDays size={18} />} label="Usual stay"
                value={profile.minNights === profile.maxNights ? nights(profile.idealNights) : `${nights(profile.idealNights)} (${profile.minNights}–${profile.maxNights})`} />
              <Fact icon={<Compass size={18} />} label="Good for" value={
                <span className="flex flex-wrap gap-1.5">{city.primaryInterests.map((name) => (
                  <Link key={name} href={`/things-to-do?interest=${encodeURIComponent(name)}`} className="rounded-full bg-lagoon-soft px-2.5 py-0.5 text-sm font-semibold text-lagoon-deep hover:bg-lagoon hover:text-white">{interestLabel(t, name)}</Link>
                ))}</span>} />
              <Fact icon={<MapPin size={18} />} label="Map" value={
                <a href={`https://maps.google.com/?q=${city.lat},${city.lng}`} target="_blank" rel="noreferrer" className="font-semibold text-lagoon hover:underline">Open in Google Maps</a>} />
            </dl>
            <ButtonLink href={planHref} size="lg" className="mt-7 w-full">Plan a trip with {city.name} <ArrowRight size={18} /></ButtonLink>
          </div>
        </div>

        <section className="mt-16">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-3xl">Things to do in {city.name}</h2>
              <p className="mt-1 text-ink-soft">{city.places.length} {city.places.length === 1 ? "place" : "places"} picked for this destination.</p>
            </div>
            {placeInterests.length > 1 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto">
                {["All", ...placeInterests].map((item) => (
                  <button key={item} onClick={() => setInterest(item)} aria-pressed={interest === item}
                    className={cx("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition", interest === item ? "bg-lagoon text-white" : "bg-shell text-ink-soft ring-1 ring-line hover:text-lagoon")}>
                    {item === "All" ? "All" : interestLabel(t, item)}
                  </button>
                ))}
              </div>
            )}
          </div>
          {places.length ? (
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {places.map((place) => <li key={place.id}><ActivityCard place={place} city={city.name} interestLabel={interestLabel(t, place.category)} showCity={false} /></li>)}
            </ul>
          ) : <div className="mt-8"><EmptyState title="No activities yet">We are still adding experiences for {city.name}.</EmptyState></div>}
        </section>

        {mapped.length > 0 && (
          <section className="mt-16">
            <h2 className="text-3xl">On the map</h2>
            <p className="mt-1 text-ink-soft">White markers are approximate positions.</p>
            <IslandMap className="mt-6 h-[26rem]"
              points={[{ id: city.id, lat: city.lat, lng: city.lng, title: city.name, kind: "city" as const },
                ...mapped.map((place) => ({ id: place.id, lat: place.lat!, lng: place.lng!, title: place.name, kind: "activity" as const,
                  subtitle: interestLabel(t, place.category), approximate: place.locationVerified === false, external: mapsLink(place, city.name) }))]} />
          </section>
        )}

        <section className="mt-16">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-3xl">Stays and places to book</h2>
            <Link href={`/explore?city=${encodeURIComponent(city.name)}`} className="hidden text-sm font-semibold text-lagoon sm:block">See all in Explore</Link>
          </div>
          {stays.length ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {stays.slice(0, 6).map((item) => (
                <PlaceCard key={item.id} href={`/explore/${item.id}`} title={item.name} city={item.city} category={item.category}
                  description={item.description} image={item.image} price={item.basePrice} unit={item.pricingUnit} rating={item.rating} />
              ))}
            </div>
          ) : <div className="mt-8"><EmptyState title="Nothing listed yet" icon={<MapPin size={20} />}>No stays or bookable places are listed for {city.name} yet.</EmptyState></div>}
        </section>

        <Link href="/destinations" className="mt-12 inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-lagoon">
          <ArrowLeft size={16} /> All destinations
        </Link>
      </div>
    </>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-3.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sand text-sun-deep">{icon}</span>
      <div>
        <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">{label}</dt>
        <dd className="mt-1 text-[1.02rem] font-semibold">{value}</dd>
      </div>
    </div>
  );
}
