import { Suspense } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CjImpressions } from "@/components/site/CjImpressions";
import { QueryNotice } from "@/components/site/QueryNotice";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="h-[4.5rem]" />}>
        <SiteHeader />
      </Suspense>
      {/* Decorative shapes and slide-in animations may poke out sideways; never let them cause sideways scrolling. */}
      <main id="main" className="overflow-x-clip">{children}</main>
      <SiteFooter />
      <Suspense fallback={null}><CjImpressions /></Suspense>
      <Suspense fallback={null}><QueryNotice /></Suspense>
    </>
  );
}
