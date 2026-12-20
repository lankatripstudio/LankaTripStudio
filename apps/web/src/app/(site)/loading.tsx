import { Skeleton } from "@/components/ui/Feedback";
import { T } from "@/lib/i18n";

/** Shown while a page's data loads: the same shape as the page (title, intro, a grid of cards). */
export default function Loading() {
  return (
    <div className="container-page pb-24 pt-28 sm:pt-36" role="status" aria-label="Loading">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="mt-4 h-12 w-full max-w-2xl" />
      <Skeleton className="mt-4 h-5 w-full max-w-xl" />
      <Skeleton className="mt-2 h-5 w-2/3 max-w-md" />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-line">
            <Skeleton className="aspect-[16/10] rounded-none" />
            <div className="space-y-3 p-5"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-10 w-full rounded-full" /></div>
          </div>
        ))}
      </div>
      <span className="sr-only"><T k="common.loading" /></span>
    </div>
  );
}
