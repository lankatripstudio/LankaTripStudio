"use client";

import { Check, PhoneCall } from "lucide-react";
import { useT, type TKey } from "@/lib/i18n";
import { Reveal } from "@/components/site/Reveal";
import { CloudShape } from "@/components/site/Patterns";
import { ButtonLink } from "@/components/ui/Button";

export function HelpCloud() {
  const { t } = useT();
  return (
    <section className="bg-white pb-20 pt-16 md:pb-28">
      <div className="container-page">
        <Reveal from="zoom" className="relative mt-6 rounded-[2rem] bg-lagoon px-7 py-10 text-white md:px-14 md:py-12">
          <CloudShape className="text-lagoon" />
          <div aria-hidden className="absolute bottom-0 right-0 size-56 rounded-tl-full bg-white/5" />
          <div className="relative grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="text-3xl text-white md:text-4xl">{t("cta.title")} <span className="script text-[1.1em]">{t("cta.script")}</span></h2>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                {(["cta.p1", "cta.p2", "cta.p4"] as TKey[]).map((key) => (
                  <li key={key} className="flex items-center gap-2.5 text-white/85">
                    <span className="grid size-5 place-items-center rounded-full bg-leaf text-lagoon-deep"><Check size={13} strokeWidth={3} /></span>{t(key)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col items-start gap-4 md:items-end">
              <span className="grid size-16 place-items-center rounded-full bg-white/10 text-sun ring-1 ring-white/20"><PhoneCall size={28} /></span>
              <ButtonLink href="/contact" variant="sun" size="lg">{t("cta.button")}</ButtonLink>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
