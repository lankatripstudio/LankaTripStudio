import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CalendarCheck, MousePointerClick, PlaneTakeoff, ShieldCheck } from "lucide-react";
import { getFlightRoutes } from "@/lib/flights";
import { SubHeroBackdrop } from "@/components/site/SubHeroBackdrop";
import { FlightSearch } from "@/components/flights/FlightSearch";
import { RouteCard } from "@/components/flights/RouteCard";
import { Reveal } from "@/components/site/Reveal";
import { Skeleton } from "@/components/ui/Feedback";
import { T, type TKey } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Book your flight to Sri Lanka — search flights on Booking.com",
  description: "Search one-way flights to and from Sri Lanka by city, airport or code, then compare live prices and airlines on Booking.com.",
  alternates: { canonical: "/flights" },
};

export default function FlightsPage() {
  return (
    <>
      <header className="relative isolate pb-12 pt-28 sm:pt-36 md:pb-16">
        <SubHeroBackdrop />
        <div className="container-page relative">
          <p className="script doc-rise text-2xl leading-none md:text-[1.8rem]"><T k="fl.script" /></p>
          <h1 className="doc-rise mt-2 max-w-3xl text-balance text-[2.1rem] font-extrabold leading-[1.08] tracking-tight md:text-[3.2rem]" style={{ ["--d" as string]: "80ms" }}><T k="fl.title" /></h1>
          <p className="doc-rise mt-4 max-w-2xl text-[1.05rem] text-ink-soft" style={{ ["--d" as string]: "160ms" }}>
            <T k="fl.intro" />
          </p>
          <div className="doc-rise relative z-20 mt-8" style={{ ["--d" as string]: "240ms" }}>
            <Suspense fallback={<Skeleton className="h-56 rounded-[1.75rem]" />}><Search /></Suspense>
          </div>
        </div>
      </header>

      <Suspense fallback={<div className="container-page pb-24"><Skeleton className="h-96" /></div>}><Routes /></Suspense>

      <section className="container-page pb-24">
        <Reveal className="rounded-[2rem] bg-white p-6 ring-1 ring-line sm:p-10">
          <p className="script text-2xl"><T k="fl.how" /></p>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl"><T k="fl.how.title" /></h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-3">
            {[
              { icon: PlaneTakeoff, title: "fl.s1.t", text: "fl.s1.x" },
              { icon: MousePointerClick, title: "fl.s2.t", text: "fl.s2.x" },
              { icon: CalendarCheck, title: "fl.s3.t", text: "fl.s3.x" },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lagoon-soft text-lagoon"><step.icon size={20} /></span>
                <div><p className="text-xs font-bold text-ink-faint"><T k="common.step" vars={{ n: index + 1 }} /></p><p className="mt-0.5 font-bold"><T k={step.title as TKey} /></p><p className="mt-1 text-sm text-ink-soft"><T k={step.text as TKey} /></p></div>
              </li>
            ))}
          </ol>
          <p className="mt-8 flex items-start gap-2 rounded-2xl bg-mist p-4 text-sm text-ink-soft">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-lagoon" />
            <T k="fl.note" />
          </p>
        </Reveal>
      </section>
    </>
  );
}

async function Search() {
  await connection();
  const { maxDaysAhead } = await getFlightRoutes().catch(() => ({ routes: [], maxDaysAhead: 360 }));
  return <FlightSearch maxDaysAhead={maxDaysAhead} />;
}

async function Routes() {
  await connection();
  const { routes } = await getFlightRoutes().catch(() => ({ routes: [], maxDaysAhead: 360 }));
  if (!routes.length) return null;
  return (
    <section className="container-page pb-20" aria-labelledby="popular-routes">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="script text-2xl"><T k="fl.from" /></p>
          <h2 id="popular-routes" className="mt-1 text-2xl font-bold sm:text-3xl"><T k="fl.popular" /></h2>
          <p className="mt-2 max-w-2xl text-ink-soft"><T k="fl.popular.text" /></p>
        </div>
      </div>
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {routes.map((route) => <li key={route.slug} className="flex"><RouteCard route={route} /></li>)}
      </ul>
    </section>
  );
}
