import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/site/PageIntro";
import { ExploreBrowser } from "@/components/pages/ExploreBrowser";
import { Skeleton } from "@/components/ui/Feedback";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Explore places" };

export default function ExplorePage() {
  return (
    <>
      <PageIntro eyebrow={<T k="eb.eyebrow" />} title={<T k="eb.title" />}>
        <T k="eb.intro" />
      </PageIntro>
      <Suspense fallback={<div className="container-page py-14"><Skeleton className="h-16" /></div>}>
        <ExploreBrowser />
      </Suspense>
    </>
  );
}
