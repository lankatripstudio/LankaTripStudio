/* eslint-disable @next/next/no-img-element -- local, pre-optimised WebP photos */
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight, BedDouble, Compass, HeartHandshake, Leaf, Route, Scale, Sparkles } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { Reveal } from "@/components/site/Reveal";
import { CountUp } from "@/components/site/CountUp";
import { ButtonLink } from "@/components/ui/Button";
import { getActivities, getDestinations, getHotels } from "@/lib/travel";
import { photo } from "@/lib/site";

export const metadata: Metadata = { title: "About us" };

const STEPS = [
  { icon: Sparkles, title: "Tell us what you love", text: "Temples, tea hills, leopards or slow beach days — and how fast you like to travel." },
  { icon: Route, title: "Get a route that makes sense", text: "The planner picks the places, the order and the days for each, using real distances." },
  { icon: BedDouble, title: "Book with trusted partners", text: "Choose from hand-picked stays and experiences, and book them directly with the partner." },
];

const VALUES = [
  { icon: Leaf, title: "Room to breathe", text: "We would rather you see fewer places properly than rush past many. Pace is built into every plan." },
  { icon: Compass, title: "Routes that make sense", text: "Places are chosen and ordered by real distances, so drives stay reasonable and days stay full." },
  { icon: HeartHandshake, title: "Picked by people", text: "Every hotel and activity is chosen for location, guest scores and value — not paid placement." },
  { icon: Scale, title: "Honest by default", text: "No invented reviews or prices. You always book on the partner's own site, at their price." },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro eyebrow="About Lanka Trip Studio" title="A calmer way to plan Sri Lanka"
        actions={<><ButtonLink href="/plan" size="lg">Plan my trip</ButtonLink><ButtonLink href="/destinations" size="lg" variant="secondary">See destinations</ButtonLink></>}>
        Planning a trip here should feel like the island itself: warm, unhurried and full of good surprises.
      </PageIntro>

      {/* Story with a photo collage */}
      <section className="container-page grid items-center gap-12 py-14 md:py-20 lg:grid-cols-2">
        <Reveal className="relative order-last lg:order-first">
          <span aria-hidden className="absolute -left-6 -top-6 size-40 rounded-full bg-sun md:size-56" />
          <div className="relative grid grid-cols-[1.25fr_1fr] gap-3 sm:gap-4">
            <img src={photo("hero-sigiriya", 1280)} alt="Sigiriya rock rising above the forest" loading="lazy" className="row-span-2 h-full min-h-[18rem] w-full rounded-[1.75rem] object-cover shadow-[var(--shadow-lift)] transition duration-500 hover:scale-[1.02] sm:min-h-[26rem]" />
            <img src={photo("hero-ella", 640)} alt="Tea hills around Ella" loading="lazy" className="aspect-square w-full rounded-[1.5rem] object-cover shadow-[var(--shadow-lift)] transition duration-500 hover:scale-[1.03]" />
            <img src={photo("hero-galle", 640)} alt="Galle Fort by the sea" loading="lazy" className="aspect-square w-full rounded-[1.5rem] object-cover shadow-[var(--shadow-lift)] transition duration-500 hover:scale-[1.03]" />
          </div>
        </Reveal>
        <Reveal>
          <p className="script text-3xl">Our story</p>
          <h2 className="mt-2 text-3xl font-extrabold leading-tight md:text-[2.5rem]">Plan around what you love, not a fixed tour</h2>
          <div className="mt-5 space-y-4 text-lg leading-relaxed text-ink-soft">
            <p>Most Sri Lanka trips are squeezed into the same tired loop. We built Lanka Trip Studio so you can start from what you actually care about — and let the island set the pace.</p>
            <p>Our planner chooses which places to visit, in what order and for how many days. Then you pick stays and experiences we have checked ourselves, and book them directly with partners you already trust.</p>
          </div>
        </Reveal>
      </section>

      {/* Numbers */}
      <section className="bg-lagoon-deep text-white">
        <div className="container-page grid grid-cols-2 gap-6 py-12 md:grid-cols-4 md:py-14">
          <Suspense fallback={<Stats destinations={0} activities={0} hotels={0} />}><LiveStats /></Suspense>
          <div><p className="text-4xl font-extrabold text-sun md:text-5xl"><CountUp to={3} /></p><p className="mt-1 text-sm text-white/70">steps to a full route</p></div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-16 md:py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="script text-3xl">How it works</p>
          <h2 className="mt-2 text-3xl font-extrabold md:text-[2.5rem]">From idea to itinerary in minutes</h2>
        </Reveal>
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <Reveal as="li" key={title} delay={index * 120}
              className="group relative overflow-hidden rounded-[1.75rem] bg-white p-7 ring-1 ring-line transition duration-300 hover:-translate-y-1.5 hover:shadow-[var(--shadow-lift)]">
              <span aria-hidden className="absolute -right-4 -top-6 text-[7rem] font-extrabold leading-none text-mist transition group-hover:text-sand">{index + 1}</span>
              <span className="relative grid size-12 place-items-center rounded-2xl bg-lagoon text-white transition group-hover:bg-sun group-hover:text-ink"><Icon size={22} /></span>
              <h3 className="relative mt-5 text-xl font-bold">{title}</h3>
              <p className="relative mt-2 text-ink-soft">{text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Values */}
      <section className="relative overflow-hidden bg-sand-soft py-16 md:py-24">
        <span aria-hidden className="absolute -right-24 top-10 size-72 rounded-full bg-sun/30 blur-2xl" />
        <div className="container-page relative">
          <Reveal className="max-w-2xl">
            <p className="script text-3xl">What we care about</p>
            <h2 className="mt-2 text-3xl font-extrabold md:text-[2.5rem]">Four promises we keep</h2>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, text }, index) => (
              <Reveal key={title} delay={index * 90}
                className="group rounded-[1.5rem] bg-white p-6 ring-1 ring-line transition duration-300 hover:bg-lagoon-deep hover:ring-lagoon-deep">
                <span className="grid size-11 place-items-center rounded-xl bg-lagoon-soft text-lagoon transition group-hover:bg-sun group-hover:text-ink"><Icon size={20} /></span>
                <h3 className="mt-4 text-lg font-bold text-ink transition group-hover:text-white">{title}</h3>
                <p className="mt-2 text-[0.95rem] text-ink-soft transition group-hover:text-white/75">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="container-page py-16 md:py-20">
        <Reveal className="relative overflow-hidden rounded-[2rem] bg-lagoon px-6 py-12 text-center text-white md:px-12 md:py-16">
          <span aria-hidden className="absolute -bottom-24 -left-16 size-56 rounded-full bg-sun/90" />
          <span aria-hidden className="absolute -right-10 -top-20 size-64 rounded-full bg-white/10" />
          <p className="script relative text-3xl text-sun">Ready when you are</p>
          <h2 className="relative mx-auto mt-2 max-w-xl text-3xl font-extrabold text-white md:text-4xl">Your first draft is a few minutes away</h2>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/plan" size="lg" variant="sun">Plan my trip <ArrowRight size={18} /></ButtonLink>
            <ButtonLink href="/contact" size="lg" variant="outlineLight">Contact us</ButtonLink>
          </div>
        </Reveal>
      </section>
    </>
  );
}

async function LiveStats() {
  await connection();
  const [destinations, activities, hotels] = await Promise.all([
    getDestinations().catch(() => []), getActivities().catch(() => []), getHotels().catch(() => []),
  ]);
  return <Stats destinations={destinations.length} activities={activities.length} hotels={hotels.length} />;
}

function Stats({ destinations, activities, hotels }: { destinations: number; activities: number; hotels: number }) {
  const items = [
    { value: destinations, label: "destinations to explore" },
    { value: activities, label: "hand-picked experiences" },
    { value: hotels, label: "checked places to stay" },
  ];
  return <>{items.map((item) => (
    <div key={item.label}><p className="text-4xl font-extrabold text-sun md:text-5xl"><CountUp to={item.value} /></p><p className="mt-1 text-sm text-white/70">{item.label}</p></div>
  ))}</>;
}
