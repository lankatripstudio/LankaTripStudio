"use client";

import { useEffect, useState } from "react";
import { cx } from "@/lib/cx";

const SLIDES = [
  { src: "/images/hero-mirissa.jpg", caption: "Mirissa, south coast" },
  { src: "/images/hero-ella.jpg", caption: "Nine Arches Bridge, Ella" },
  { src: "/images/hero-sigiriya.jpg", caption: "Sigiriya at first light" },
  { src: "/images/hero-galle.jpg", caption: "Galle lighthouse" },
];

/** Slow cross-fade between island photos. Pauses for people who prefer reduced motion. */
export function HeroSlideshow() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % SLIDES.length), 7000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="absolute inset-0 overflow-hidden bg-dusk" aria-hidden>
      {SLIDES.map((slide, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={slide.src} src={slide.src} alt="" fetchPriority={i === 0 ? "high" : "low"}
          className={cx("absolute inset-0 size-full object-cover transition-opacity duration-[2000ms] ease-in-out",
            i === index ? "animate-slow-zoom opacity-100" : "opacity-0")} />
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-[#17302f]/55 via-[#17302f]/25 to-[#17302f]/70" />
      <p className="absolute bottom-6 right-6 hidden text-xs font-medium tracking-wide text-white/70 md:block">{SLIDES[index].caption}</p>
    </div>
  );
}
