import { Suspense } from "react";
import { AgencyDetail } from "@/components/pages/AgencyDetail";
import { Skeleton } from "@/components/ui/Feedback";

export default function AgencyPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="container-page pt-28"><Skeleton className="h-64" /></div>}>
      <AgencyDetail params={params} />
    </Suspense>
  );
}
