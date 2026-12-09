import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/site/PageIntro";
import { PlannerWizard } from "@/components/plan/PlannerWizard";
import { Skeleton } from "@/components/ui/Feedback";

export const metadata: Metadata = { title: "Plan your trip" };

export default function PlanPage() {
  return (
    <>
      <PageIntro eyebrow="Trip planner" title="Let's shape your Sri Lanka trip">
        Four short steps. Your answers stay on this device until you choose to save or send them.
      </PageIntro>
      <Suspense fallback={<div className="container-page py-16"><Skeleton className="h-[32rem]" /></div>}>
        <PlannerWizard />
      </Suspense>
    </>
  );
}
