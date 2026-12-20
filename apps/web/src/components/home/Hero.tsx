"use client";
/* eslint-disable @next/next/no-img-element -- photos are pre-optimised WebP files with responsive sizes */

import { useState } from "react";
import { useT } from "@/lib/i18n";
import { HERO_CUTOUT, HERO_CUTOUT_SRCSET, heroSrcSet, photo } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";
import { QuickPlanner } from "@/components/site/QuickPlanner";

const HERO_BG_SRCSET = "/images/opt/hero-bg-640.webp 640w, /images/opt/hero-bg-1280.webp 1280w, /images/opt/hero-bg-1920.webp 1920w";

/** Calm teal hero: one headline, one sentence, two buttons, and a traveller in front of a golden sun. */
export function Hero() {
  const { t } = useT();

  return (
    // No overflow clipping on the section itself, so the quick planner can overlap the next section.
    <section className="relative z-10 bg-[#095f5c] pt-[4.5rem] text-white">
      {/* Still background: plain teal with layered mountains along the bottom (no animation). */}
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        <img src="/images/opt/hero-bg-1280.webp" srcSet={HERO_BG_SRCSET} sizes="100vw" alt="" decoding="async" fetchPriority="high"
          className="absolute inset-x-0 bottom-0 h-[55%] w-full object-cover object-bottom sm:h-[75%] lg:h-full" />
      </div>

      <div className="container-page relative grid items-center gap-8 pb-32 pt-8 md:pb-36 lg:min-h-[min(44rem,88svh)] lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pb-40 lg:pt-4">
        <div className="text-center lg:text-left">
          <p className="script text-5xl leading-none md:text-6xl">{t("hero.script")}</p>
          <h1 className="mt-1 text-[3.4rem] font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-7xl md:text-[5.4rem]">{t("hero.title")}</h1>
          <p className="mx-auto mt-6 max-w-md text-[1.02rem] leading-relaxed text-white/80 lg:mx-0">{t("hero.text")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <ButtonLink href="/plan" variant="sun" size="lg">{t("hero.cta")}</ButtonLink>
            <ButtonLink href="/explore" variant="outlineLight" size="lg">{t("hero.cta2")}</ButtonLink>
          </div>
        </div>

        <HeroVisual />
      </div>

      {/* Search-style quick planner overlapping into the next section */}
      <div className="container-page relative z-20 -mb-16 -mt-24 md:-mt-28 lg:-mt-32">
        <QuickPlanner />
      </div>
    </section>
  );
}

/**
 * The traveller cut-out (transparent image) stands in front of a golden sun and rises above it,
 * while the bottom is clipped to the circle. Until that image exists, a round coastal photo is shown.
 */
function HeroVisual() {
  const [cutout, setCutout] = useState(true);

  return (
    <div className="relative mx-auto mt-6 w-full max-w-[19rem] sm:max-w-[24rem] lg:mr-0 lg:mt-14 lg:max-w-[27rem]">
      <div className="relative aspect-square">
        {/* sun */}
        <div aria-hidden className="absolute inset-0 rounded-full bg-sun shadow-[0_40px_80px_-40px_rgba(0,0,0,0.6)]" />
        <div aria-hidden className="absolute inset-[9%] rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.45),transparent_60%)]" />
        <div aria-hidden className="absolute -inset-3 rounded-full border-2 border-dashed border-white/25" />
        <span aria-hidden className="absolute -right-1 top-[12%] size-6 rounded-full bg-leaf ring-4 ring-[#095f5c]" />

        {cutout ? (
          <div className="absolute inset-0 [clip-path:inset(-20%_0_0_0_round_0_0_50%_50%)]">
            <img src={HERO_CUTOUT} srcSet={HERO_CUTOUT_SRCSET} sizes="(min-width: 1024px) 28rem, 70vw" alt="A smiling traveller with a backpack and a map" fetchPriority="high" decoding="async"
              onError={() => setCutout(false)}
              // The file may fail before React is ready to hear the error, so check once it is attached.
              ref={(img) => { if (img?.complete && img.naturalWidth === 0) setCutout(false); }}
              className="absolute bottom-0 left-1/2 h-[114%] w-auto max-w-none -translate-x-1/2 object-contain object-bottom drop-shadow-[0_20px_30px_rgba(0,0,0,0.25)]" />
          </div>
        ) : (
          <img src={photo("hero-mirissa", 1280)} srcSet={heroSrcSet("hero-mirissa")} sizes="(min-width: 1024px) 30rem, 80vw"
            alt="Mirissa bay on Sri Lanka's south coast" fetchPriority="high" decoding="async" width={480} height={480}
            className="absolute inset-[6%] size-[88%] rounded-full border-[6px] border-white object-cover" />
        )}
      </div>
    </div>
  );
}
