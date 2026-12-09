import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDestinations, getHotels } from "@/lib/travel";
import { ListIntro } from "@/components/travel/ListIntro";
import { HotelsExplorer } from "@/components/travel/Explorers";
import { Skeleton } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Hotels in Sri Lanka — hand-picked stays in every destination",
  description: "Compare hand-picked Sri Lanka hotels, villas and guesthouses on Booking.com and Agoda, chosen for location, guest scores and value.",
  alternates: { canonical: "/hotels" },
};

export default function HotelsPage() {
  return <Suspense fallback={<div className="container-page pb-24 pt-36"><Skeleton className="h-16 w-2/3" /><Skeleton className="mt-10 h-96" /></div>}><Hotels /></Suspense>;
}

async function Hotels() {
  // Always rendered at request time (data comes from the API), then cached for a minute.
  await connection();
  const [hotels, destinations] = await Promise.all([getHotels(), getDestinations()]);
  return (
    <>
      <ListIntro script="Sleep well" title="Hand-picked stays across Sri Lanka"
        stats={[{ value: String(hotels.length), label: "stays" }, { value: String(new Set(hotels.flatMap((h) => h.destinations.map((d) => d.slug))).size), label: "destinations" },
          { value: String(hotels.filter((h) => h.partners.length > 1).length), label: "on both Booking.com & Agoda" }]}>
        From jungle lodges to surf hostels, every stay is chosen for its location, guest scores and value. Compare prices on Booking.com and Agoda in one click.
      </ListIntro>
      <section className="container-page pb-24"><HotelsExplorer hotels={hotels} destinations={destinations.map((d) => ({ slug: d.slug, name: d.name }))} /></section>
    </>
  );
}
