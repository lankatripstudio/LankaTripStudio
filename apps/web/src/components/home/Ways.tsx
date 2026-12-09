"use client";
/* eslint-disable @next/next/no-img-element -- photos are pre-optimised WebP files with responsive sizes */

import { useT, type TKey } from "@/lib/i18n";
import { photo } from "@/lib/site";
import { Reveal } from "@/components/site/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { cx } from "@/lib/cx";

const WAYS: { id: "b" | "a" | "c"; href: string; image: string; featured?: boolean }[] = [
  { id: "a", href: "/agencies", image: photo("hero-kandy", 640) },
  { id: "b", href: "/plan", image: photo("hero-ella", 640), featured: true },
  { id: "c", href: "/explore", image: photo("hero-resort", 640) },
];

export function Ways() {
  const { t } = useT();
  return (
    <section className="relative overflow-hidden bg-white pb-0 pt-20 md:pt-28">
      <div className="container-page relative z-10">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl md:text-[2.5rem]"><span className="script text-[1.15em]">{t("ways.script")}</span> {t("ways.title")}</h2>
          <p className="mt-3 text-ink-soft">{t("ways.sub")}</p>
        </Reveal>
        <div className="mt-14 grid items-end gap-6 md:grid-cols-3">
          {WAYS.map((way, index) => (
            <Reveal key={way.id} delay={index * 120}
              className={cx("relative flex flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-[var(--shadow-lift)] ring-1 ring-line", way.featured && "md:-translate-y-6 ring-2 ring-sun")}>
              {way.featured && <span className="absolute right-4 top-4 z-10 rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink">{t("ways.popular")}</span>}
              <img src={way.image} alt="" loading="lazy" width={640} height={400} className="aspect-[16/10] w-full object-cover" />
              <div className="flex flex-1 flex-col p-6">
                <p className="eyebrow">{t(`ways.${way.id}.tag` as TKey)}</p>
                <h3 className="mt-1.5 text-xl">{t(`ways.${way.id}.title` as TKey)}</h3>
                <p className="mt-2 text-[0.92rem] text-ink-soft">{t(`ways.${way.id}.p1` as TKey)}</p>
                <ButtonLink href={way.href} variant={way.featured ? "sun" : "primary"} className="mt-6 w-full">{t(`ways.${way.id}.cta` as TKey)}</ButtonLink>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
      {/* Mountain landscape behind the cards, as in the reference */}
      <div className="relative -mt-40 h-72 md:h-80">
        <img src={photo("hero-ella", 1920)} srcSet={`${photo("hero-ella", 640)} 640w, ${photo("hero-ella", 1280)} 1280w, ${photo("hero-ella", 1920)} 1920w`} sizes="100vw"
          alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[50%_70%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-white via-white/30 to-[#0d4441]/30" />
      </div>
    </section>
  );
}
