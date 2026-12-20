"use client";

import { Footprints, Heart, Route, Send } from "lucide-react";
import { useT, type TKey } from "@/lib/i18n";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { Reveal } from "@/components/site/Reveal";
import { ButtonLink } from "@/components/ui/Button";

const STEPS: { icon: typeof Heart; title: TKey; text: TKey }[] = [
  { icon: Heart, title: "steps.1.title", text: "steps.1.text" },
  { icon: Footprints, title: "steps.2.title", text: "steps.2.text" },
  { icon: Route, title: "steps.3.title", text: "steps.3.text" },
  { icon: Send, title: "steps.4.title", text: "steps.4.text" },
];

export function Steps() {
  const { t } = useT();
  const { cities } = usePublicCatalog();
  const destinations = cities.filter((city) => city.name !== "Colombo").length;

  return (
    <section className="bg-white pb-20 pt-32 md:pb-24 md:pt-36">
      <div className="container-page">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl md:text-[2.5rem]">{t("steps.title1")} <span className="script text-[1.2em]">{t("steps.title2")}</span></h2>
          <p className="mt-3 text-ink-soft">{t("steps.sub")}</p>
        </Reveal>

        <ol className="relative mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <span aria-hidden className="flight-path absolute left-[12%] right-[12%] top-7 hidden h-2 text-lagoon/25 lg:block" />
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <Reveal as="li" key={title} delay={index * 110} className="relative flex flex-col items-center text-center">
              <div className="relative">
                <span className="grid size-14 rotate-45 place-items-center rounded-2xl bg-lagoon shadow-[0_12px_24px_-12px_rgba(19,89,85,0.9)]">
                  <span className="-rotate-45 text-lg font-bold text-white">{index + 1}</span>
                </span>
                <span className="absolute -right-9 top-1 grid size-10 place-items-center rounded-full border-2 border-dashed border-sun/70 bg-white text-sun-deep"><Icon size={17} /></span>
              </div>
              <h3 className="mt-7 text-lg">{t(title)}</h3>
              <p className="mt-2 max-w-[16rem] text-[0.9rem] text-ink-soft">{t(text)}</p>
            </Reveal>
          ))}
        </ol>

        {/* Golden band, like the reference's "48 travel packages" bar */}
        <Reveal from="zoom" className="relative mt-16 overflow-hidden rounded-[1.75rem] bg-sun px-6 py-6 md:px-10">
          <div aria-hidden className="absolute -right-10 -top-16 size-48 rounded-full bg-white/20" />
          <div aria-hidden className="absolute -bottom-20 left-1/3 size-40 rounded-full bg-white/15" />
          <div className="relative flex flex-col items-center justify-between gap-5 text-center md:flex-row md:text-left">
            <div className="flex flex-col items-center gap-4 md:flex-row">
              {destinations > 0 && <p className="text-6xl font-extrabold leading-none text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.08)]">{destinations}<span className="text-3xl">+</span></p>}
              <p className="script max-w-md text-2xl leading-snug text-ink md:text-[1.7rem]">
                {destinations > 0 ? t("band.text") : t("band.textFallback")}
              </p>
            </div>
            <ButtonLink href="/plan" className="shrink-0">{t("band.cta")}</ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
