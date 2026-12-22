"use client";

import { useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import type { ActivityCard, DestinationCard, HotelCard } from "@/lib/travel";
import type { CarCard } from "@/lib/carsShared";
import { loadState } from "@/lib/planner";
import { generatedLocations, groupByDestination } from "@/lib/destinationOrder";
import { ActivitiesExplorer, DestinationsExplorer, HotelsExplorer } from "@/components/travel/Explorers";
import { CarExplorer } from "@/components/cars/CarExplorer";
import { Alert } from "@/components/ui/Feedback";
import { TripSectionLink } from "@/components/plan/TripSectionLink";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;
const SECTIONS = [["stays", "Book your stays"], ["things-to-do", "Activities"], ["vehicles", "Vehicles"], ["plan-your-trip", "Guides"]] as const;

export function DestinationsExperience({ destinations, hotels, activities, cars, errors }: {
  destinations: DestinationCard[]; hotels: HotelCard[]; activities: ActivityCard[]; cars: CarCard[];
  errors: Partial<Record<"destinations" | "stays" | "activities" | "vehicles", string>>;
}) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const locations = useMemo(() => generatedLocations(ready ? loadState()?.itinerary : null, destinations), [ready, destinations]);
  const carLocations = locations.length ? locations : [...new Map(cars.filter((car) => car?.destination?.slug).map((car) => [car.destination.slug, car.destination])).values()];
  const carGroups = groupByDestination(cars, carLocations, (car) => car.destination ? [car.destination] : []);

  // The fragment may arrive after streamed data. Scroll when its actual target mounts.
  useLayoutEffect(() => {
    if (!ready) return;
    const id = window.location.hash.slice(1);
    if (SECTIONS.some(([section]) => section === id)) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [ready, locations]);

  const navigate = (id: string) => {
    window.history.pushState(null, "", `#${id}`);
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  };

  return (
    <div className="container-page space-y-16 pb-36 sm:pb-24">
      <nav aria-label="Destination sections" className="flex flex-wrap gap-2 rounded-2xl bg-white p-3 ring-1 ring-line">
        {SECTIONS.map(([id, label]) => id === "stays" || id === "things-to-do" ?
          <TripSectionLink key={id} section={id} onContinue={() => navigate(id)} className="destination-nav-link inline-flex min-h-12 items-center rounded-full bg-mist px-5 py-2 text-base font-bold text-lagoon-deep hover:bg-lagoon-soft">{label}</TripSectionLink>
          : <a key={id} href={`#${id}`} onClick={(event) => { event.preventDefault(); navigate(id); }}
            className="destination-nav-link inline-flex min-h-12 items-center rounded-full bg-mist px-5 py-2 text-base font-bold text-lagoon-deep hover:bg-lagoon-soft">{label}</a>)}
      </nav>
      {locations.length > 0 && <p className="text-sm text-ink-soft">Your trip, in order: {locations.map((place) => place.name).join(" → ")}</p>}
      <section id="plan-your-trip" aria-labelledby="plan-section-title" className="scroll-mt-36 md:scroll-mt-28">
        <h2 id="plan-section-title" className="mb-6 text-3xl">Plan your trip</h2>
        {errors.destinations ? <CatalogError message={errors.destinations} /> : <DestinationsExplorer destinations={destinations} />}
      </section>
      <section id="stays" aria-labelledby="stays-section-title" className="scroll-mt-36 md:scroll-mt-28">
        <h2 id="stays-section-title" className="mb-6 text-3xl">Stays</h2>
        {errors.stays ? <CatalogError message={errors.stays} /> : <HotelsExplorer hotels={hotels} destinations={destinations} destinationOrder={locations.length ? locations : undefined} />}
      </section>
      <section id="vehicles" aria-labelledby="vehicles-section-title" className="scroll-mt-36 md:scroll-mt-28">
        <h2 id="vehicles-section-title" className="mb-6 text-3xl">Vehicles / Cars</h2>
        {errors.vehicles ? <CatalogError message={errors.vehicles} /> : carGroups.length ? <div className="space-y-10">
          {carGroups.map(({ location, items }) => <div key={location.slug} data-vehicle-destination={location.slug}>
            <h3 className="mb-4 text-2xl">{location.name}</h3>
            {items.length ? <CarExplorer cars={items} destination={location.slug} lockDestination fromPage="/destinations" /> : <p className="rounded-2xl bg-white p-5 text-ink-soft">No vehicles available in {location.name}.</p>}
          </div>)}
        </div> : <p>No vehicles available yet.</p>}
      </section>
      <section id="things-to-do" aria-labelledby="activities-section-title" className="scroll-mt-36 md:scroll-mt-28">
        <h2 id="activities-section-title" className="mb-6 text-3xl">Activities / Things to Do</h2>
        {errors.activities ? <CatalogError message={errors.activities} /> : <ActivitiesExplorer activities={activities} destinations={destinations} destinationOrder={locations.length ? locations : undefined} />}
      </section>
    </div>
  );
}

function CatalogError({ message }: { message: string }) {
  return <Alert>{message} <button type="button" onClick={() => window.location.reload()} className="font-semibold underline">Try again</button></Alert>;
}
