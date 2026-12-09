"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cx } from "@/lib/cx";
import { photo } from "@/lib/travelShared";
import { TitleCard } from "@/components/travel/Media";

/**
 * Full-height opening scene: photos cross-fade with a slow Ken Burns move, film grain on top,
 * and the title rises in. With no photos it falls back to the title-card style.
 */
export function DocHero({ images, title, kicker, crumbs, children, meta, note }: {
  images: string[]; title: string; kicker: string; crumbs: { href: string; label: string }[];
  children?: ReactNode; meta?: ReactNode; note?: string;
}) {
  const slides = images.map((src) => photo(src, "lg")).filter(Boolean).slice(0, 6);
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const usable = slides.filter((src) => !broken.has(src));

  useEffect(() => {
    if (usable.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % usable.length), 7000);
    return () => window.clearInterval(timer);
  }, [usable.length]);

  return (
    <section className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-[#06201f] text-white">
      <div aria-hidden className="doc-grain absolute inset-0 -z-10">
        {usable.length === 0 && <TitleCard label="" className="absolute inset-0" />}
        {usable.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt="" referrerPolicy="no-referrer" fetchPriority={i === 0 ? "high" : undefined}
            onError={() => setBroken((set) => new Set(set).add(src))}
            className={cx("absolute inset-0 size-full object-cover transition-opacity duration-[1600ms]",
              i === index % Math.max(1, usable.length) ? "doc-kenburns opacity-100" : "opacity-0")} />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#06201f] via-[#06201f]/45 to-[#06201f]/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#06201f]/70 via-transparent to-transparent" />
      </div>

      <div className="container-page w-full pb-14 pt-32 sm:pb-20">
        <nav aria-label="Breadcrumb" className="doc-rise mb-6 flex flex-wrap items-center gap-1 text-xs font-medium text-white/70">
          {crumbs.map((crumb, i) => (
            <span key={crumb.href} className="inline-flex items-center gap-1">
              {i > 0 && <ChevronRight size={13} aria-hidden />}
              <Link href={crumb.href} className="rounded hover:text-white">{crumb.label}</Link>
            </span>
          ))}
        </nav>
        <p className="doc-rise flex items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-sun" style={{ ["--d" as string]: "120ms" }}>
          <span className="doc-line inline-block h-px w-10 bg-sun" style={{ ["--d" as string]: "300ms" }} /> {kicker}
        </p>
        <h1 className="doc-rise mt-4 max-w-4xl text-balance text-white text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl" style={{ ["--d" as string]: "220ms" }}>
          {title}
        </h1>
        {children && <div className="doc-rise mt-5 max-w-2xl text-lg text-white/85 sm:text-xl" style={{ ["--d" as string]: "360ms" }}>{children}</div>}
        {meta && <div className="doc-rise mt-8" style={{ ["--d" as string]: "480ms" }}>{meta}</div>}
        {usable.length > 1 && (
          <div className="mt-10 flex items-center gap-2" role="tablist" aria-label="Photos">
            {usable.map((src, i) => (
              <button key={src} role="tab" aria-selected={i === index % usable.length} aria-label={`Photo ${i + 1} of ${usable.length}`}
                onClick={() => setIndex(i)} className="group py-2">
                <span className={cx("block h-0.5 rounded-full transition-all duration-500", i === index % usable.length ? "w-10 bg-sun" : "w-5 bg-white/40 group-hover:bg-white/70")} />
              </button>
            ))}
          </div>
        )}
        {note && <p className="mt-4 text-[0.7rem] text-white/55">{note}</p>}
      </div>
    </section>
  );
}
