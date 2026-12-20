import { Suspense } from "react";
import { ListingDetail } from "@/components/pages/ListingDetail";
import { Skeleton } from "@/components/ui/Feedback";

export default function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="container-page pt-28"><Skeleton className="h-96" /></div>}>
      <ListingDetail params={params} />
    </Suspense>
  );
}
