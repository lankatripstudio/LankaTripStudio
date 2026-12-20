import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CalendarCheck, CarFront, MousePointerClick, ShieldCheck } from "lucide-react";
import { getCars } from "@/lib/cars";
import { isSlug } from "@/lib/travel";
import { SubHeroBackdrop } from "@/components/site/SubHeroBackdrop";
import { CarExplorer } from "@/components/cars/CarExplorer";
import { Reveal } from "@/components/site/Reveal";
import { Skeleton } from "@/components/ui/Feedback";
import { T, type TKey } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Car rental in Sri Lanka — cars, vans and 4x4s by destination",
  description: "Rent a car, van or 4x4 near Colombo, Negombo, Bentota and more. Pick your dates and compare live prices on Booking.com.",
  alternates: { canonical: "/car-rental" },
};

type Props = { searchParams: Promise<{ destination?: string }> };

export default function CarRentalPage({ searchParams }: Props) {
  return (
    <>
      <header className="relative isolate pb-10 pt-28 sm:pt-36 md:pb-14">
        <SubHeroBackdrop />
        <div className="container-page relative">
          <p className="script doc-rise text-2xl leading-none md:text-[1.8rem]"><T k="car.script" /></p>
          <h1 className="doc-rise mt-2 max-w-3xl text-balance text-[2.1rem] font-extrabold leading-[1.08] tracking-tight md:text-[3.2rem]" style={{ ["--d" as string]: "80ms" }}><T k="car.title" /></h1>
          <p className="doc-rise mt-4 max-w-2xl text-[1.05rem] text-ink-soft" style={{ ["--d" as string]: "160ms" }}>
            <T k="car.intro" />
          </p>
        </div>
      </header>
      <section className="container-page pb-20">
        <Suspense fallback={<Skeleton className="h-96 rounded-[1.75rem]" />}><Cars searchParams={searchParams} /></Suspense>
      </section>
      <section className="container-page pb-24">
        <Reveal className="rounded-[2rem] bg-white p-6 ring-1 ring-line sm:p-10">
          <p className="script text-2xl"><T k="car.how" /></p>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl"><T k="car.how.title" /></h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-3">
            {[
              { icon: CarFront, title: "car.s1.t", text: "car.s1.x" },
              { icon: MousePointerClick, title: "car.s2.t", text: "car.s2.x" },
              { icon: CalendarCheck, title: "car.s3.t", text: "car.s3.x" },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lagoon-soft text-lagoon"><step.icon size={20} /></span>
                <div><p className="text-xs font-bold text-ink-faint"><T k="common.step" vars={{ n: index + 1 }} /></p><p className="mt-0.5 font-bold"><T k={step.title as TKey} /></p><p className="mt-1 text-sm text-ink-soft"><T k={step.text as TKey} /></p></div>
              </li>
            ))}
          </ol>
          <p className="mt-8 flex items-start gap-2 rounded-2xl bg-mist p-4 text-sm text-ink-soft">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-lagoon" />
            <T k="car.note" />
          </p>
        </Reveal>
      </section>
    </>
  );
}

async function Cars({ searchParams }: Props) {
  await connection();
  const [{ cars }, { destination }] = await Promise.all([
    getCars().catch(() => ({ cars: [], maxDaysAhead: 330, maxRentalDays: 90, categories: [] })),
    searchParams,
  ]);
  const start = destination && isSlug(destination) && cars.some((c) => c.destination.slug === destination) ? destination : undefined;
  return <CarExplorer cars={cars} destination={start} />;
}
