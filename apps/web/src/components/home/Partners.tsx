"use client";

import Link from "next/link";
import { useT } from "@/lib/i18n";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { Reveal } from "@/components/site/Reveal";
import { PartnerMark } from "@/components/site/PartnerMark";

/** Booking partners, managed in Admin → Booking partners. */
export function Partners() {
  const { t } = useT();
  const { partners } = usePublicCatalog();
  if (!partners.length) return null;

  return (
    <section className="bg-mist py-16 md:py-20">
      <div className="container-page">
        <Reveal className="mx-auto max-w-xl text-center">
          <h2 className="text-2xl md:text-[2rem]">{t("partners.title1")} <span className="script text-[1.15em]">{t("partners.script")}</span></h2>
          <p className="mt-3 text-ink-soft">{t("partners.sub")}</p>
        </Reveal>
        <ul className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {partners.map((partner, index) => (
            <Reveal as="li" key={partner.id} delay={index * 80}
              className="flex flex-col items-center gap-3 rounded-[1.5rem] bg-white px-6 py-7 text-center shadow-[var(--shadow-soft)] ring-1 ring-line">
              <div className="grid h-12 w-full place-items-center"><PartnerMark name={partner.name} website={partner.website} logoUrl={partner.logoUrl} /></div>
              {partner.role && <span className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-sun-deep">{partner.role}</span>}
            </Reveal>
          ))}
        </ul>
        <p className="mt-6 text-center text-xs text-ink-faint">
          {t("partners.note")} <Link href="/affiliate-disclosure" className="font-semibold text-lagoon underline-offset-2 hover:underline">{t("partners.more")}</Link>
        </p>
      </div>
    </section>
  );
}
