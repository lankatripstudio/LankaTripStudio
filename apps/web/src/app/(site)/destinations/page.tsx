import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDestinations } from "@/lib/travel";
import { ListIntro } from "@/components/travel/ListIntro";
import { DestinationsExplorer } from "@/components/travel/Explorers";
import { Skeleton } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Sri Lanka destinations, ranked by visitors",
  description: "From Sigiriya to the surf towns of the south coast: Sri Lanka's destinations in order of popularity, with things to do and hand-picked stays.",
  alternates: { canonical: "/destinations" },
};

export default function DestinationsPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Destinations />
    </Suspense>
  );
}

async function Destinations() {
  // Always rendered at request time (data comes from the API), then cached for a minute.
  await connection();
  const destinations = await getDestinations();
  const regions = new Set(destinations.map((d) => d.region)).size;
  return (
    <>
      <ListIntro script="Sri Lanka, ranked" title="Where the island’s travellers go — and why"
        stats={[{ value: String(destinations.length), label: "destinations" }, { value: String(regions), label: "regions" },
          { value: String(destinations.reduce((n, d) => n + d.hotelCount, 0)), label: "hand-picked stays" }]}>
        Ordered by how many visitors each place welcomes, from the rock fortress of Sigiriya to quiet tea-country towns. Open any destination for its story, the best things to do and where to stay.
      </ListIntro>
      <section className="container-page pb-24"><DestinationsExplorer destinations={destinations} /></section>
    </>
  );
}

function ListSkeleton() {
  return <div className="container-page pb-24 pt-36"><Skeleton className="h-16 w-2/3" /><div className="mt-10 grid gap-5 lg:grid-cols-3"><Skeleton className="h-96 lg:col-span-2" /><Skeleton className="h-96" /></div></div>;
}
