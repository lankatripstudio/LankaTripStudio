"use client";
/* eslint-disable @next/next/no-img-element -- photos are pre-optimised WebP files with responsive sizes */

import Link from "next/link";
import { useT, type TKey } from "@/lib/i18n";
import { photo } from "@/lib/site";
import { Reveal } from "@/components/site/Reveal";

const PACES: { id: string; title: TKey; text: TKey }[] = [
  { id: "Relaxed", title: "pace.relaxed", text: "pace.relaxed.text" },
  { id: "Moderate", title: "pace.moderate", text: "pace.moderate.text" },
  { id: "Fast", title: "pace.packed", text: "pace.packed.text" },
];

export function Pace() {
  const { t } = useT();
  return (
    <section className="relative overflow-hidden bg-sand-soft py-20 md:py-28">
      <div aria-hidden className="absolute -left-24 top-10 size-72 rounded-full bg-sun/10" />
      <div className="container-page relative grid items-center gap-14 lg:grid-cols-[1fr_1.05fr]">
        <Reveal from="left">
          <h2 className="text-3xl md:text-[2.4rem]"><span className="script text-[1.15em]">{t("pace.script")}</span> {t("pace.title")}</h2>
          <p className="mt-3 max-w-md text-ink-soft">{t("pace.sub")}</p>
          <ol className="mt-9 space-y-4">
            {PACES.map((pace, index) => (
              <li key={pace.id}>
                <Link href={`/plan?pace=${pace.id}`} className="group flex items-center gap-4 rounded-2xl bg-white p-4 shadow-[var(--shadow-soft)] ring-1 ring-line transition hover:ring-sun">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-lagoon text-lg font-bold text-white transition group-hover:bg-sun group-hover:text-ink">{index + 1}</span>
                  <span><span className="block font-semibold">{t(pace.title)}</span><span className="block text-[0.88rem] text-ink-soft">{t(pace.text)}</span></span>
                </Link>
              </li>
            ))}
          </ol>
        </Reveal>
        <Reveal from="right" className="relative">
          <div className="absolute -right-4 -top-4 bottom-10 left-10 rounded-[2rem] bg-sun" aria-hidden />
          <img src={photo("hero-galle", 1280)} alt="Galle lighthouse and bay" loading="lazy" width={640} height={520}
            className="relative aspect-[5/4] w-full rounded-[2rem] object-cover shadow-[var(--shadow-lift)]" />
          <div className="absolute -bottom-6 left-6 right-16 rounded-2xl bg-white p-4 shadow-[var(--shadow-lift)] md:left-auto md:right-10 md:w-72">
            <p className="script text-xl">{t("pace.relaxed")}</p>
            <p className="text-sm text-ink-soft">{t("pace.card")}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
