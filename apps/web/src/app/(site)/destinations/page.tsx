import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getActivities, getDestinations, getHotels } from "@/lib/travel";
import { getCars } from "@/lib/cars";
import { ListIntro } from "@/components/travel/ListIntro";
import { DestinationsExperience } from "@/components/travel/DestinationsExperience";
import { Skeleton } from "@/components/ui/Feedback";
import { T } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Sri Lanka destinations, ranked by visitors",
  description: "From Sigiriya to the surf towns of the south coast: Sri Lanka's destinations in order of popularity, with things to do and hand-picked stays.",
  alternates: { canonical: "/destinations" },
};

export default function DestinationsPage() {
  return (
    <div id="destinations-top" className="min-h-screen">
      <Suspense fallback={<ListSkeleton />}>
        <Destinations />
      </Suspense>
    </div>
  );
}

async function Destinations() {
  // Always rendered at request time (data comes from the API), then cached for a minute.
  await connection();
  const [places, stays, things, vehicles] = await Promise.allSettled([getDestinations(), getHotels(), getActivities(), getCars()]);
  const destinations = places.status === "fulfilled" ? places.value : [];
  const errors: Partial<Record<"destinations" | "stays" | "activities" | "vehicles", string>> = {};
  for (const [key, result] of [["destinations", places], ["stays", stays], ["activities", things], ["vehicles", vehicles]] as const) {
    if (result.status === "rejected") {
      console.error(`Destinations page: could not load ${key}`, result.reason);
      errors[key] = `We couldn't load ${key}. Please try again.`;
    }
  }
  const regions = new Set(destinations.map((d) => d.region)).size;
  return (
    <>
      <ListIntro script={<T k="de.script" />} title={<T k="de.title" />}
        stats={[{ value: String(destinations.length), label: <T k="ho.st.dest" /> }, { value: String(regions), label: <T k="de.st.regions" /> },
          { value: String(destinations.reduce((n, d) => n + d.hotelCount, 0)), label: <T k="de.st.stays" /> }]}>
        <T k="de.intro" />
      </ListIntro>
      <DestinationsExperience destinations={destinations} hotels={stays.status === "fulfilled" ? stays.value : []}
        activities={things.status === "fulfilled" ? things.value : []} cars={vehicles.status === "fulfilled" ? vehicles.value.cars : []} errors={errors} />
    </>
  );
}

function ListSkeleton() {
  return <div className="container-page pb-24 pt-36"><Skeleton className="h-16 w-2/3" /><div className="mt-10 grid gap-5 lg:grid-cols-3"><Skeleton className="h-96 lg:col-span-2" /><Skeleton className="h-96" /></div></div>;
}
