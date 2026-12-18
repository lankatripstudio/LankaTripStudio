import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/site/PageIntro";
import { PlannerWizard } from "@/components/plan/PlannerWizard";
import { Skeleton } from "@/components/ui/Feedback";

export const metadata: Metadata = { title: "Plan your trip" };

export default function PlanPage() {
  return (
    <>
      <PageIntro compact eyebrow="Trip planner" title="Let's shape your Sri Lanka trip">
        Three short steps, then your day-by-day route. Your answers stay on this device until you save them.
      </PageIntro>
      <Suspense fallback={<div className="container-page py-16"><Skeleton className="h-[32rem]" /></div>}>
        <PlannerWizard />
      </Suspense>
    </>
  );
}
