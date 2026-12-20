import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/site/PageIntro";
import { PlannerWizard } from "@/components/plan/PlannerWizard";
import { Skeleton } from "@/components/ui/Feedback";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Plan your trip" };

export default function PlanPage() {
  return (
    <>
      <PageIntro compact eyebrow={<T k="plan.eyebrow" />} title={<T k="plan.title" />}>
        <T k="plan.intro" />
      </PageIntro>
      <Suspense fallback={<div className="container-page py-16"><Skeleton className="h-[32rem]" /></div>}>
        <PlannerWizard />
      </Suspense>
    </>
  );
}
