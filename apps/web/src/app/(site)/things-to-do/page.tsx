import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/site/PageIntro";
import { ThingsToDo } from "@/components/pages/ThingsToDo";
import { Skeleton } from "@/components/ui/Feedback";

export const metadata: Metadata = { title: "Things to do" };

export default function ThingsToDoPage() {
  return (
    <>
      <PageIntro eyebrow="Things to do" title="Find what you love, anywhere on the island">
        Temples and forts, safaris, waterfalls, surf and markets. Filter by interest or place, then add the places you like to your trip.
      </PageIntro>
      <Suspense fallback={<div className="container-page"><Skeleton className="h-96" /></div>}>
        <ThingsToDo />
      </Suspense>
    </>
  );
}
