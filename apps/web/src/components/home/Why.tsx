"use client";
/* eslint-disable @next/next/no-img-element -- photos are pre-optimised WebP files with responsive sizes */

import { Leaf, Route, ShieldCheck } from "lucide-react";
import { useT, type TKey } from "@/lib/i18n";
import { photo } from "@/lib/site";
import { Reveal } from "@/components/site/Reveal";
import { ButtonLink } from "@/components/ui/Button";

const POINTS: { icon: typeof Route; title: TKey; text: TKey }[] = [
  { icon: Route, title: "why.p1.title", text: "why.p1.text" },
  { icon: Leaf, title: "why.p2.title", text: "why.p2.text" },
  { icon: ShieldCheck, title: "why.p3.title", text: "why.p3.text" },
];

export function Why() {
  const { t } = useT();
  return (
    <section className="bg-white py-20 md:py-28">
      <div className="container-page grid items-center gap-16 lg:grid-cols-2">
        <Reveal from="left" className="relative mx-auto h-[23rem] w-full max-w-lg sm:h-[26rem]">
          <img src={photo("galle", 480)} alt="" loading="lazy" className="absolute left-0 top-6 h-56 w-40 rounded-[1.5rem] object-cover shadow-[var(--shadow-soft)] sm:h-64 sm:w-48" />
          <img src={photo("yala", 480)} alt="" loading="lazy" className="absolute bottom-0 right-0 h-56 w-40 rounded-[1.5rem] object-cover shadow-[var(--shadow-soft)] sm:h-64 sm:w-48" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sun p-2.5 shadow-[var(--shadow-lift)]">
            <img src={photo("kandy", 480)} alt="Kandy" loading="lazy" className="size-44 rounded-full border-4 border-white object-cover sm:size-52" />
          </div>
        </Reveal>
        <Reveal from="right">
          <h2 className="text-3xl md:text-[2.4rem]">{t("why.title1")} <span className="script text-[1.15em]">{t("why.script")}</span> {t("why.title2")}</h2>
          <p className="mt-4 text-ink-soft">{t("why.text")}</p>
          <ul className="mt-8 space-y-6">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sand text-sun-deep"><Icon size={21} /></span>
                <div><h3 className="text-base">{t(title)}</h3><p className="text-[0.9rem] text-ink-soft">{t(text)}</p></div>
              </li>
            ))}
          </ul>
          <ButtonLink href="/plan" size="lg" className="mt-9">{t("why.cta")}</ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
