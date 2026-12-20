"use client";

import Link from "next/link";
import { useT, type TKey } from "@/lib/i18n";
import { INTERESTS } from "@/lib/site";
import { Reveal } from "@/components/site/Reveal";

export function Interests() {
  const { t } = useT();
  return (
    <section className="bg-white py-20 md:py-24">
      <div className="container-page">
        <Reveal className="text-center"><h2 className="text-3xl md:text-[2.4rem]"><span className="script text-[1.15em]">{t("int.script")}</span> {t("int.title")}</h2></Reveal>
        <div className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-3">
          {INTERESTS.map((interest, index) => (
            <Reveal key={interest.id} delay={index * 60} from="zoom">
              <Link href={`/plan?interests=${encodeURIComponent(interest.id)}`}
                className="block rounded-full border-2 border-line bg-white px-5 py-2.5 text-[0.9rem] font-semibold text-ink transition hover:-translate-y-0.5 hover:border-sun hover:bg-sand">
                {t(`int.${interest.id}` as TKey)}
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
