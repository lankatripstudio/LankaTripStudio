"use client";
/* eslint-disable @next/next/no-img-element -- photos are pre-optimised WebP files with responsive sizes */

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { useT, type TKey } from "@/lib/i18n";
import { photo } from "@/lib/site";
import { Reveal } from "@/components/site/Reveal";
import { cx } from "@/lib/cx";

const WAYS = [
  { id: "b", href: "/plan", image: "hero-ella", featured: true },
  { id: "c", href: "/explore", image: "hero-resort", featured: false },
] as const;

/** "Two ways to travel the island": two simple, friendly cards side by side. */
export function Ways() {
  const { t } = useT();
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="container-page">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl md:text-[2.5rem]"><span className="script text-[1.15em]">{t("ways.script")}</span> {t("ways.title")}</h2>
          <p className="mt-3 text-ink-soft">{t("ways.sub")}</p>
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-5xl gap-6 md:mt-14 md:grid-cols-2 md:gap-8">
          {WAYS.map((way, index) => (
            <Reveal key={way.id} delay={index * 120}
              className={cx("group flex flex-col overflow-hidden rounded-[1.75rem] bg-white transition duration-300 hover:-translate-y-1",
                way.featured ? "shadow-[0_30px_60px_-35px_rgb(22_58_56/0.55)] ring-2 ring-sun" : "shadow-[0_30px_60px_-40px_rgb(22_58_56/0.45)] ring-1 ring-line")}>
              <div className="relative overflow-hidden">
                <img src={photo(way.image, 640)} srcSet={`${photo(way.image, 640)} 640w, ${photo(way.image, 1280)} 1280w`} sizes="(min-width: 768px) 32rem, 92vw"
                  alt="" loading="lazy" width={640} height={400}
                  className="aspect-[16/9] w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                {way.featured && <span className="absolute right-4 top-4 rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink shadow-sm">{t("ways.popular")}</span>}
              </div>

              <div className="flex flex-1 flex-col p-6 md:p-7">
                <p className="eyebrow">{t(`ways.${way.id}.tag` as TKey)}</p>
                <h3 className="mt-1.5 text-2xl font-bold">{t(`ways.${way.id}.title` as TKey)}</h3>
                <ul className="mt-4 space-y-2">
                  {(["p1", "p2", "p3"] as const).map((point) => (
                    <li key={point} className="flex items-center gap-2.5 text-[0.95rem] text-ink-soft">
                      <Check size={16} strokeWidth={2.6} className="shrink-0 text-lagoon" />
                      {t(`ways.${way.id}.${point}` as TKey)}
                    </li>
                  ))}
                </ul>
                <Link href={way.href}
                  className={cx("mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold transition",
                    way.featured ? "bg-sun text-ink hover:bg-sun-deep hover:text-white" : "bg-lagoon text-white hover:bg-lagoon-deep")}>
                  {t(`ways.${way.id}.cta` as TKey)} <ArrowRight size={17} className="transition group-hover:translate-x-0.5" />
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
