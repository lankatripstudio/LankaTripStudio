import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getActivities, getDestinations } from "@/lib/travel";
import { ListIntro } from "@/components/travel/ListIntro";
import { ActivitiesExplorer } from "@/components/travel/Explorers";
import { Skeleton } from "@/components/ui/Feedback";

export const metadata: Metadata = {
  title: "Things to do in Sri Lanka — safaris, tours & experiences",
  description: "Hand-picked Sri Lanka activities: wildlife safaris, whale watching, white-water rafting, cooking classes and heritage tours.",
  alternates: { canonical: "/activities" },
};

export default function ActivitiesPage() {
  return <Suspense fallback={<div className="container-page pb-24 pt-36"><Skeleton className="h-16 w-2/3" /><Skeleton className="mt-10 h-96" /></div>}><Activities /></Suspense>;
}

async function Activities() {
  // Always rendered at request time (data comes from the API), then cached for a minute.
  await connection();
  const [activities, destinations] = await Promise.all([getActivities(), getDestinations()]);
  const rated = activities.filter((a) => a.rating != null);
  const avg = rated.length ? rated.reduce((n, a) => n + (a.rating ?? 0), 0) / rated.length : 0;
  return (
    <>
      <ListIntro script="Go do it" title="Experiences worth crossing the island for"
        stats={[{ value: String(activities.length), label: "hand-picked activities" },
          { value: String(new Set(activities.flatMap((a) => a.destinations.map((d) => d.slug))).size), label: "destinations" },
          ...(avg ? [{ value: `${avg.toFixed(1)}★`, label: "average rating" }] : [])]}>
        Safaris, whale watching, rafting, cooking classes and heritage walks — each one checked for reviews and value. Book instantly with our partner, or let us fit it into your plan.
      </ListIntro>
      <section className="container-page pb-24"><ActivitiesExplorer activities={activities} destinations={destinations.map((d) => ({ slug: d.slug, name: d.name }))} /></section>
    </>
  );
}
