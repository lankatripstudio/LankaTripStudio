"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Compass,
  Leaf,
  MapPin,
  Plane,
  Sparkles,
  Sun,
  Waves,
} from "lucide-react";
import { FallbackImage } from "@/components/FallbackImage";
import { FreeCallBookingModal } from "@/components/FreeCallBookingModal";
import { BookingInquiryForm } from "@/components/BookingInquiryForm";
import { packageIdeas } from "@/lib/packageIdeas";
import { editorialArticles } from "@/lib/editorialArticles";
import { helpFaqs } from "@/lib/helpFaqs";

const themes = [
  {
    label: "Wildlife",
    icon: Leaf,
    image: "/images/yala.jpg",
    title: "Let the wild set the pace.",
    text: "Give a safari time to unfold. Explore wildlife experiences with practical notes on responsible viewing, access and what to bring.",
    destination: "Yala · Udawalawe · Wilpattu",
  },
  {
    label: "Culture",
    icon: Compass,
    image: "/images/sigiriya.jpg",
    title: "Stories written in stone.",
    text: "From rock fortresses to living places of worship, discover the island through its heritage. Plan time to explore, pause and understand the places you visit.",
    destination: "Sigiriya · Dambulla · Kandy",
  },
  {
    label: "Coast",
    icon: Waves,
    image: "/images/mirissa.webp",
    title: "Make space for ocean days.",
    text: "Find a coastal base, leave an afternoon open and let the conditions guide your plans. Compare beach stays with responsible marine experiences.",
    destination: "Galle · Mirissa · Trincomalee",
  },
  {
    label: "Highlands",
    icon: Sun,
    image: "/images/nuwara_eliya.jpg",
    title: "Take the scenic way around.",
    text: "Tea landscapes, cool mornings and walking time. Build a hill-country journey with room for changing weather and an unhurried onward connection.",
    destination: "Kandy · Nuwara Eliya · Ella",
  },
];
const routeImages = [
  "/images/sigiriya.jpg",
  "/images/ella.jpg",
  "/images/hero-mirissa.jpg",
  "/images/yala.jpg",
];
const wrap = "mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8";
const eyebrow = "text-[11px] font-extrabold uppercase tracking-[0.18em]";

export function LandingJourneys() {
  const [active, setActive] = useState(0);
  const theme = themes[active];
  return (
    <>
      <section
        className="overflow-hidden bg-[#eaf0ed]"
        aria-labelledby="journey-ideas-title"
      >
        <div className={wrap}>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className={`${eyebrow} text-[#46636c]`}>
                Routes worth making your own
              </p>
              <h2
                id="journey-ideas-title"
                className="font-editorial mt-3 text-3xl font-bold text-[#0d2b2a] sm:text-4xl"
              >
                A little inspiration.
                <br />A journey that’s entirely yours.
              </h2>
            </div>
            <Link
              className="group inline-flex items-center gap-3 rounded-full border border-[#123a4a]/20 px-5 py-3 text-xs font-bold transition hover:bg-[#0d2b2a] hover:text-[#b6fce1]"
              href="/packages"
            >
              All journey ideas{" "}
              <ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#46636c]">
            Start with a sample route, then shape the dates, pace and
            experiences around your group. Request a quotation to confirm the
            details.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {packageIdeas.slice(0, 4).map((route, index) => (
              <article
                key={route.slug}
                className="group overflow-hidden rounded-3xl border border-[#123a4a]/10 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <Link
                  href={`/packages/${route.slug}`}
                  className="relative block h-64 overflow-hidden sm:h-72"
                >
                  <FallbackImage
                    src={routeImages[index]}
                    alt={`${route.name} route inspiration in Sri Lanka`}
                    fill
                    sizes="(min-width:768px) 50vw,100vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071b1b]/85 via-transparent to-transparent" />
                  <span className="absolute left-5 top-5 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-[#0d2b2a]">
                    {route.days} days · {route.style}
                  </span>
                  <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4 text-white">
                    <h3 className="font-editorial text-3xl font-bold">
                      {route.name}
                    </h3>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/60 transition group-hover:rotate-45 group-hover:bg-[#b6fce1] group-hover:text-[#0d2b2a]">
                      <ArrowUpRight className="size-5" />
                    </span>
                  </div>
                </Link>
                <div className="p-5 sm:p-6">
                  <p className="flex items-start gap-2 text-xs leading-6 text-[#46636c]">
                    <MapPin className="mt-1 size-4 shrink-0" />
                    {route.route.join(" → ")}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#123a4a]/10 pt-5">
                    <div>
                      <p className="text-xs font-extrabold text-[#0d2b2a]">
                        Price on request
                      </p>
                      <p className="mt-1 text-[10px] text-[#46636c]">
                        Sample itinerary · subject to confirmation
                      </p>
                    </div>
                    <BookingInquiryForm
                      label="Enquire about this route"
                      notes={`Journey idea: ${route.name}. Preferred route: ${route.route.join(" → ")}.`}
                      className="rounded-full bg-[#b6fce1] px-4 py-2.5 text-xs font-bold text-[#0d2b2a] transition hover:bg-[#0d2b2a] hover:text-[#b6fce1]"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section
        className="overflow-hidden bg-[#0d2b2a] text-white"
        aria-labelledby="island-experiences-title"
      >
        <div className={wrap}>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className={`${eyebrow} text-[#b6fce1]`}>
                More than places on a map
              </p>
              <h2
                id="island-experiences-title"
                className="font-editorial mt-3 text-3xl font-bold sm:text-4xl"
              >
                What kind of day are you dreaming of?
              </h2>
            </div>
            <Link
              href="/activities"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#b6fce1] hover:text-[#f6ff52]"
            >
              Explore all activities <ArrowRight className="size-4" />
            </Link>
          </div>
          <div
            className="mt-8 flex flex-wrap gap-3"
            aria-label="Experience categories"
          >
            {themes.map((item, index) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={active === index}
                onClick={() => setActive(index)}
                className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold transition duration-300 ${active === index ? "border-[#b6fce1] bg-[#b6fce1] text-[#0d2b2a]" : "border-white/25 text-[#d8e3e2] hover:border-[#b6fce1] hover:bg-white/10"}`}
              >
                <item.icon className="size-4" />
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-7 grid overflow-hidden rounded-3xl border border-white/15 bg-white/5 md:grid-cols-2">
            <div className="group relative min-h-72 overflow-hidden sm:min-h-96">
              <FallbackImage
                key={theme.image}
                src={theme.image}
                alt="Sri Lankan landscape and experience inspiration"
                fill
                sizes="(min-width:768px) 50vw,100vw"
                className="landing-image-enter object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071b1b]/70 to-transparent" />
              <p className="absolute bottom-6 left-6 right-6 flex items-center gap-2 text-xs font-bold">
                <MapPin className="size-4" />
                {theme.destination}
              </p>
            </div>
            <div
              className="flex min-w-0 flex-col justify-center p-6 sm:p-10"
              aria-live="polite"
            >
              <p className={`${eyebrow} text-[#b6fce1]`}>Find your Sri Lanka</p>
              <h3 className="font-editorial mt-4 text-3xl font-bold sm:text-4xl">
                {theme.title}
              </h3>
              <p className="mt-5 max-w-lg text-sm leading-8 text-[#d8e3e2]">
                {theme.text}
              </p>
              <div className="mt-7 flex flex-wrap gap-4">
                <Link
                  href={`/activities?category=${encodeURIComponent(active === 2 ? "Adventure" : active === 3 ? "Nature" : theme.label)}`}
                  className="rounded-full bg-[#f6ff52] px-5 py-3 text-xs font-extrabold text-[#0d2b2a] transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  Find an experience →
                </Link>
                <Link
                  href="/help"
                  className="rounded-full border border-white/30 px-5 py-3 text-xs font-bold transition hover:border-[#b6fce1] hover:text-[#b6fce1]"
                >
                  Get free planning help
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function LandingStories() {
  return (
    <>
      <section
        id="our-story"
        className={`${wrap} scroll-mt-24`}
        aria-labelledby="our-story-title"
      >
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <div className="group relative pb-7 pr-7">
            <div className="relative h-80 overflow-hidden rounded-3xl sm:h-[28rem]">
              <FallbackImage
                src="/images/hero-galle.jpg"
                alt="Galle’s coastline and historic streets"
                fill
                sizes="(min-width:1024px) 50vw,100vw"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
            </div>
            <div className="absolute bottom-0 right-0 max-w-[75%] rounded-2xl border border-[#123a4a]/10 bg-[#b6fce1] p-5 text-[#0d2b2a] shadow-lg sm:p-6">
              <Sparkles className="mb-2 size-5" />
              <p className="font-editorial text-xl font-bold sm:text-2xl">
                Your island.
                <br />
                Your way.
              </p>
            </div>
          </div>
          <div>
            <p className={`${eyebrow} text-[#46636c]`}>
              About Lanka Trip Studio
            </p>
            <h2
              id="our-story-title"
              className="font-editorial mt-4 text-3xl font-bold leading-tight text-[#0d2b2a] sm:text-4xl"
            >
              Less piecing it together.
              <br />
              More looking forward to it.
            </h2>
            <p className="mt-5 text-sm leading-8 text-[#46636c]">
              Lanka Trip Studio brings destinations, activities and practical
              travel advice into the planning experience you already use.
              Discover somewhere new, add it to your route and choose how much
              help you need along the way.
            </p>
            <p className="mt-4 text-sm leading-8 text-[#46636c]">
              From an independent adventure to a journey planned with an agency,
              start with what matters to you. Leave time for the details, ask
              the right questions and build a trip that fits your pace.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <Link
                href="/about"
                className="group inline-flex items-center gap-2 rounded-full bg-[#0d2b2a] px-6 py-3 text-xs font-bold text-[#b6fce1] transition hover:bg-[#123a4a]"
              >
                Get to know us{" "}
                <ArrowUpRight className="size-4 transition group-hover:translate-x-1" />
              </Link>
              <Link
                href="/mission-vision"
                className="rounded-full border border-[#123a4a]/25 px-5 py-3 text-xs font-bold transition hover:bg-white"
              >
                Mission & vision
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-[#edf2ef]" aria-labelledby="travel-reading-title">
        <div className={wrap}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`${eyebrow} text-[#46636c]`}>
                A little context goes a long way
              </p>
              <h2
                id="travel-reading-title"
                className="font-editorial mt-3 text-3xl font-bold text-[#0d2b2a] sm:text-4xl"
              >
                Read a little. Discover a lot.
              </h2>
            </div>
            <Link
              href="/travel-guide"
              className="text-xs font-bold text-[#0d2b2a] underline underline-offset-4 hover:text-[#46636c]"
            >
              Browse the travel journal →
            </Link>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              editorialArticles[6],
              editorialArticles[8],
              editorialArticles[13],
            ].map((article, index) => (
              <Link
                href={`/travel-guide/${article.slug}`}
                key={article.slug}
                className="group overflow-hidden rounded-3xl border border-[#123a4a]/10 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative h-52 overflow-hidden">
                  <FallbackImage
                    src={
                      [
                        "/images/hero-ella.jpg",
                        "/images/colombo.jpg",
                        "/images/yala.jpg",
                      ][index]
                    }
                    alt="Sri Lankan travel inspiration"
                    fill
                    sizes="(min-width:768px) 33vw,100vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <p className={`${eyebrow} text-[#46636c]`}>
                    {
                      [
                        "Scenic journeys",
                        "Food & culture",
                        "Responsible travel",
                      ][index]
                    }
                  </p>
                  <h3 className="font-editorial mt-3 text-xl font-bold leading-snug text-[#0d2b2a]">
                    {article.title}
                  </h3>
                  <p className="mt-3 text-xs leading-7 text-[#46636c]">
                    {article.intro}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#0d2b2a]">
                    Read the story{" "}
                    <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-7 grid gap-4 rounded-2xl border border-[#123a4a]/15 bg-[#d8e3e2]/60 p-5 sm:grid-cols-2 sm:p-6">
            <div>
              <p className="text-sm font-bold text-[#0d2b2a]">
                The useful details, in one place.
              </p>
              <p className="mt-2 text-xs leading-6 text-[#46636c]">
                Entry checks, getting around, money and respectful travel.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                ["visa-and-eta", "Visa & ETA"],
                ["best-time-to-visit", "When to visit"],
                ["getting-around", "Transport"],
                ["temple-etiquette", "Local etiquette"],
              ].map(([slug, label]) => (
                <Link
                  key={slug}
                  href={`/travel-guide/${slug}`}
                  className="rounded-full border border-[#123a4a]/20 bg-white px-4 py-2 text-[11px] font-bold transition hover:bg-[#0d2b2a] hover:text-[#b6fce1]"
                >
                  {label} ↗
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className={wrap} aria-labelledby="flight-intro-title">
        <div className="relative isolate overflow-hidden rounded-3xl bg-[#0d2b2a] px-6 py-10 text-white sm:p-12">
          <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-1/2 opacity-35">
            <FallbackImage
              src="/images/hero-mirissa.jpg"
              alt=""
              fill
              sizes="50vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0d2b2a] to-transparent" />
          </div>
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div>
              <p
                className={`${eyebrow} flex items-center gap-2 text-[#b6fce1]`}
              >
                <Plane className="size-4" />
                Make the connection
              </p>
              <h2
                id="flight-intro-title"
                className="font-editorial mt-4 text-3xl font-bold sm:text-4xl"
              >
                The island is only the beginning.
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-[#d8e3e2]">
                Build a one-way, return or multi-city flight enquiry. Tell us
                your preferences — schedules and available options are confirmed
                separately.
              </p>
            </div>
            <Link
              href="/flights"
              className="group inline-flex w-fit items-center gap-3 rounded-full bg-[#f6ff52] px-6 py-3.5 text-xs font-extrabold text-[#0d2b2a] transition hover:-translate-y-1 hover:shadow-xl"
            >
              Plan a flight enquiry{" "}
              <ArrowUpRight className="size-4 transition group-hover:rotate-45" />
            </Link>
          </div>
        </div>
      </section>
      <section className={`${wrap} !pt-0`} aria-labelledby="planning-faq-title">
        <div className="grid gap-8 lg:grid-cols-[.75fr_1.25fr]">
          <div>
            <p className={`${eyebrow} text-[#46636c]`}>Before you set off</p>
            <h2
              id="planning-faq-title"
              className="font-editorial mt-3 text-3xl font-bold text-[#0d2b2a]"
            >
              Good questions.
              <br />
              Clear next steps.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-7 text-[#46636c]">
              Planning should feel exciting. Find a few practical answers, or
              talk through your ideas with us.
            </p>
            <FreeCallBookingModal
              label="Book a free planning call"
              className="mt-6 rounded-full bg-[#b6fce1] px-5 py-3 text-xs font-bold text-[#0d2b2a] transition hover:bg-[#0d2b2a] hover:text-[#b6fce1]"
            />
          </div>
          <div>
            {helpFaqs.slice(0, 5).map(([, question, answer]) => (
              <details
                key={question}
                className="group border-b border-[#123a4a]/15 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#0d2b2a] transition hover:text-[#46636c]">
                  {question}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-lg transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-4 max-w-xl pr-6 text-xs leading-7 text-[#46636c]">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
