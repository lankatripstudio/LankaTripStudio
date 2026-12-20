import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDestinations, getHotels } from "@/lib/travel";
import { ListIntro } from "@/components/travel/ListIntro";
import { HotelsExplorer } from "@/components/travel/Explorers";
import { Skeleton } from "@/components/ui/Feedback";
import { T } from "@/lib/i18n";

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
  const [hotels, destinations] = await Promise.all([
    getHotels().catch(() => []),
    getDestinations().catch(() => []),
  ]);
  return (
    <>
      <ListIntro script={<T k="ho.script" />} title={<T k="ho.title" />}
        stats={[{ value: String(hotels.length), label: <T k="ho.st.stays" /> }, { value: String(new Set(hotels.flatMap((h) => h.destinations.map((d) => d.slug))).size), label: <T k="ho.st.dest" /> },
          { value: String(hotels.filter((h) => h.partners.length > 1).length), label: <T k="ho.st.both" /> }]}>
        <T k="ho.intro" />
      </ListIntro>
      <section className="container-page pb-24"><HotelsExplorer hotels={hotels} destinations={destinations.map((d) => ({ slug: d.slug, name: d.name }))} /></section>
    </>
  );
}
