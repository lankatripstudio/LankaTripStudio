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
import { T, type TKey } from "@/lib/i18n";

export const metadata: Metadata = { title: "About us" };

const STEPS: { icon: typeof Sparkles; title: TKey; text: TKey }[] = [
  { icon: Sparkles, title: "about.s1.t", text: "about.s1.x" },
  { icon: Route, title: "about.s2.t", text: "about.s2.x" },
  { icon: BedDouble, title: "about.s3.t", text: "about.s3.x" },
];

const VALUES: { icon: typeof Sparkles; title: TKey; text: TKey }[] = [
  { icon: Leaf, title: "about.v1.t", text: "about.v1.x" },
  { icon: Compass, title: "about.v2.t", text: "about.v2.x" },
  { icon: HeartHandshake, title: "about.v3.t", text: "about.v3.x" },
  { icon: Scale, title: "about.v4.t", text: "about.v4.x" },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro eyebrow={<T k="about.eyebrow" />} title={<T k="about.title" />}
        actions={<><ButtonLink href="/plan" size="lg"><T k="about.plan" /></ButtonLink><ButtonLink href="/destinations" size="lg" variant="secondary"><T k="about.seeDest" /></ButtonLink></>}>
        <T k="about.intro" />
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
          <p className="script text-3xl"><T k="about.story" /></p>
          <h2 className="mt-2 text-3xl font-extrabold leading-tight md:text-[2.5rem]"><T k="about.story.title" /></h2>
          <div className="mt-5 space-y-4 text-lg leading-relaxed text-ink-soft">
            <p><T k="about.story.p1" /></p>
            <p><T k="about.story.p2" /></p>
          </div>
        </Reveal>
      </section>

      {/* Numbers */}
      <section className="bg-lagoon-deep text-white">
        <div className="container-page grid grid-cols-2 gap-6 py-12 md:grid-cols-4 md:py-14">
          <Suspense fallback={<Stats destinations={0} activities={0} hotels={0} />}><LiveStats /></Suspense>
          <div><p className="text-4xl font-extrabold text-sun md:text-5xl"><CountUp to={3} /></p><p className="mt-1 text-sm text-white/70"><T k="about.stat.steps" /></p></div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-16 md:py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="script text-3xl"><T k="about.how" /></p>
          <h2 className="mt-2 text-3xl font-extrabold md:text-[2.5rem]"><T k="about.how.title" /></h2>
        </Reveal>
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <Reveal as="li" key={title} delay={index * 120}
              className="group relative overflow-hidden rounded-[1.75rem] bg-white p-7 ring-1 ring-line transition duration-300 hover:-translate-y-1.5 hover:shadow-[var(--shadow-lift)]">
              <span aria-hidden className="absolute -right-4 -top-6 text-[7rem] font-extrabold leading-none text-mist transition group-hover:text-sand">{index + 1}</span>
              <span className="relative grid size-12 place-items-center rounded-2xl bg-lagoon text-white transition group-hover:bg-sun group-hover:text-ink"><Icon size={22} /></span>
              <h3 className="relative mt-5 text-xl font-bold"><T k={title} /></h3>
              <p className="relative mt-2 text-ink-soft"><T k={text} /></p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Values */}
      <section className="relative overflow-hidden bg-sand-soft py-16 md:py-24">
        <span aria-hidden className="absolute -right-24 top-10 size-72 rounded-full bg-sun/30 blur-2xl" />
        <div className="container-page relative">
          <Reveal className="max-w-2xl">
            <p className="script text-3xl"><T k="about.care" /></p>
            <h2 className="mt-2 text-3xl font-extrabold md:text-[2.5rem]"><T k="about.care.title" /></h2>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, text }, index) => (
              <Reveal key={title} delay={index * 90}
                className="group rounded-[1.5rem] bg-white p-6 ring-1 ring-line transition duration-300 hover:bg-lagoon-deep hover:ring-lagoon-deep">
                <span className="grid size-11 place-items-center rounded-xl bg-lagoon-soft text-lagoon transition group-hover:bg-sun group-hover:text-ink"><Icon size={20} /></span>
                <h3 className="mt-4 text-lg font-bold text-ink transition group-hover:text-white"><T k={title} /></h3>
                <p className="mt-2 text-[0.95rem] text-ink-soft transition group-hover:text-white/75"><T k={text} /></p>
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
          <p className="script relative text-3xl text-sun"><T k="about.ready" /></p>
          <h2 className="relative mx-auto mt-2 max-w-xl text-3xl font-extrabold text-white md:text-4xl"><T k="about.ready.title" /></h2>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/plan" size="lg" variant="sun"><T k="about.plan" /> <ArrowRight size={18} /></ButtonLink>
            <ButtonLink href="/contact" size="lg" variant="outlineLight"><T k="about.contact" /></ButtonLink>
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
  const items: { value: number; label: TKey }[] = [
    { value: destinations, label: "about.stat.dest" },
    { value: activities, label: "about.stat.exp" },
    { value: hotels, label: "about.stat.stay" },
  ];
  return <>{items.map((item) => (
    <div key={item.label}><p className="text-4xl font-extrabold text-sun md:text-5xl"><CountUp to={item.value} /></p><p className="mt-1 text-sm text-white/70"><T k={item.label} /></p></div>
  ))}</>;
}
