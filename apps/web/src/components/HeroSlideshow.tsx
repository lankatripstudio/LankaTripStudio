"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { handleImageError } from "@/lib/imageFallback";

const SLIDES = [
  {
    image: "/images/hero-sigiriya.jpg",
    alt: "Sigiriya Lion Rock rising above Sri Lanka's Cultural Triangle at sunrise",
    location: "Sigiriya · Cultural Triangle",
    caption: "Sunrise above Lion Rock",
    position: "center 55%",
  },
  {
    image: "/images/hero-ella.jpg",
    alt: "Nine Arch Bridge crossing a misty forest valley in Ella, Sri Lanka",
    location: "Ella · Hill Country",
    caption: "The rail journey into the hills",
    position: "center 55%",
  },
  {
    image: "/images/nuwara_eliya.jpg",
    alt: "Emerald tea plantations across the hills of Nuwara Eliya, Sri Lanka",
    location: "Nuwara Eliya · Tea Country",
    caption: "Slow mornings among the tea hills",
    position: "center 55%",
  },
  {
    image: "/images/hero-mirissa.jpg",
    alt: "Palm-lined Mirissa bay on Sri Lanka's southern coast at sunset",
    location: "Mirissa · Southern Coast",
    caption: "Golden bays and ocean days",
    position: "center 55%",
  },
  {
    image: "/images/yala.jpg",
    alt: "Leopards resting on rocks during a wildlife safari in Yala, Sri Lanka",
    location: "Yala · Wildlife Country",
    caption: "Leopards in Yala, elephants in Udawalawe",
    position: "center 50%",
  },
  {
    image: "/images/hero-galle.jpg",
    alt: "Galle Dutch Fort, lighthouse and coastal heritage architecture seen from above",
    location: "Galle · Heritage Coast",
    caption: "Old-world streets beside the sea",
    position: "center 55%",
  },
  {
    image: "/images/hero-kandy.jpg",
    alt: "Temple of the Sacred Tooth Relic in Kandy, Sri Lanka",
    location: "Kandy · Cultural Heritage",
    caption: "A living heritage in the hills",
    position: "center 55%",
  },
  {
    image: "/images/hero-resort.jpg",
    alt: "Boutique resort villa and palm-framed swimming pool in Hiriketiya, Sri Lanka",
    location: "Hiriketiya · Luxury Stays",
    caption: "Boutique villas and infinity-pool escapes",
    position: "center 50%",
  },
] as const;

const motionQuery = "(prefers-reduced-motion: reduce)";
const subscribeToMotionPreference = (onChange: () => void) => {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const getMotionPreference = () => window.matchMedia(motionQuery).matches;
const getServerMotionPreference = () => false;

export function HeroSlideshow({ children }: { children: ReactNode }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    getMotionPreference,
    getServerMotionPreference
  );

  useEffect(() => {
    if (hovered || focused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [activeIndex, hovered, focused, reducedMotion]);

  const showPrevious = () =>
    setActiveIndex((index) => (index - 1 + SLIDES.length) % SLIDES.length);
  const showNext = () =>
    setActiveIndex((index) => (index + 1) % SLIDES.length);
  const activeSlide = SLIDES[activeIndex];

  return (
    <section
      aria-label="Sri Lanka travel experiences"
      aria-roledescription="carousel"
      className="relative isolate flex min-h-[78vh] flex-col justify-between overflow-hidden bg-[#0d2b2a] text-white md:min-h-[85vh]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
    >
      {SLIDES.map((slide, index) => {
        const active = index === activeIndex;
        return (
          <div
            key={slide.image}
            aria-hidden={!active}
            className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${active ? "opacity-100" : "opacity-0"}`}
          >
            <Image
              src={slide.image}
              alt={slide.alt}
              onError={handleImageError}
              fill
              sizes="100vw"
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              className={`object-cover ${active ? "hero-ken-burns" : ""}`}
              style={{ objectPosition: slide.position }}
            />
          </div>
        );
      })}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071b1b]/95 via-[#0d2b2a]/75 to-[#071b1b]/25" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071b1b]/90 via-transparent to-[#071b1b]/25" />

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        {children}
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 pb-6 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
        <div aria-live="polite" aria-atomic="true" className="max-w-sm">
          <p className="inline-flex rounded-full border border-white/30 bg-[#071b1b]/45 px-3 py-1 text-[10px] font-extrabold tracking-[0.14em] text-[#b6fce1] uppercase backdrop-blur-sm">
            {activeSlide.location}
          </p>
          <p className="font-editorial mt-2 text-lg font-semibold text-white sm:text-xl">
            {activeSlide.caption}
          </p>
        </div>

        <div className="flex items-center gap-3" aria-label="Slideshow controls">
          <button
            type="button"
            onClick={showPrevious}
            aria-label="Previous slide"
            className="grid size-10 place-items-center rounded-full border border-white/45 bg-[#071b1b]/35 text-white transition hover:border-[#b6fce1] hover:bg-[#0d2b2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b6fce1]"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          <div className="flex items-center gap-1.5">
            {SLIDES.map((slide, index) => (
              <button
                key={slide.image}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Show slide ${index + 1}: ${slide.location}`}
                aria-current={index === activeIndex ? "true" : undefined}
                className={`h-2 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#b6fce1] ${index === activeIndex ? "w-7 bg-[#b6fce1]" : "w-2 bg-white/55 hover:bg-white"}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={showNext}
            aria-label="Next slide"
            className="grid size-10 place-items-center rounded-full border border-white/45 bg-[#071b1b]/35 text-white transition hover:border-[#b6fce1] hover:bg-[#0d2b2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b6fce1]"
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
          <span className="ml-1 text-xs font-bold tabular-nums text-white/80">
            {String(activeIndex + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}
          </span>
        </div>
      </div>
    </section>
  );
}
