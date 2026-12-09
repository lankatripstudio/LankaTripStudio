import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/site/PageIntro";
import { ExploreBrowser } from "@/components/pages/ExploreBrowser";
import { Skeleton } from "@/components/ui/Feedback";

export const metadata: Metadata = { title: "Explore places" };

export default function ExplorePage() {
  return (
    <>
      <PageIntro eyebrow="Specific places" title="Stays, experiences and food, city by city">
        Already know where you are going? Pick the places that make the trip yours.
      </PageIntro>
      <Suspense fallback={<div className="container-page py-14"><Skeleton className="h-16" /></div>}>
        <ExploreBrowser />
      </Suspense>
    </>
  );
}
