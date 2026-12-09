"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useT } from "@/lib/i18n";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { cityImage, slugify } from "@/lib/site";
import { Reveal } from "@/components/site/Reveal";
import { TornEdge } from "@/components/site/Patterns";
import { SafeImage } from "@/components/ui/SafeImage";
import { Skeleton } from "@/components/ui/Feedback";

export function Destinations() {
  const { t } = useT();
  const { cities, loading } = usePublicCatalog();
  // Destinations marked "Feature on the home page" in admin come first, then the most important ones.
  const items = [...cities].filter((city) => city.name !== "Colombo")
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || (b.stay?.popularity ?? 3) - (a.stay?.popularity ?? 3) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .slice(0, 4)
    .map((city) => ({ name: city.name, region: city.region.replace(" Province", ""), image: cityImage(city.name, city.imageUrl), count: city.places.length }));

  return (
    <section className="relative bg-mist py-20 md:py-28">
      <TornEdge position="top" className="text-white" />
      <Reveal className="container-page flex flex-col items-center justify-between gap-4 text-center md:flex-row md:items-end md:text-left">
        <div>
          <h2 className="text-3xl md:text-[2.6rem]"><span className="script text-[1.15em]">{t("dest.script")}</span> {t("dest.title")}</h2>
          <p className="mt-3 max-w-lg text-ink-soft">{t("dest.text")}</p>
        </div>
        <Link href="/destinations" className="inline-flex shrink-0 items-center gap-2 font-semibold text-lagoon hover:gap-3">{t("dest.all")} <ArrowRight size={17} /></Link>
      </Reveal>

      <div className="container-page mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {loading && !items.length ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[3/4]" />) : items.map((item, index) => (
          <Reveal key={item.name} delay={index * 90}>
            <Link href={`/destinations/${slugify(item.name)}`} className="group relative block overflow-hidden rounded-[1.5rem] bg-lagoon shadow-[var(--shadow-soft)]">
              <SafeImage src={item.image} alt={item.name} className="aspect-[3/4] w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d4441]/90 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-sun">{item.region}</p>
                <h3 className="text-xl text-white">{item.name}</h3>
                {item.count > 0 && <p className="text-xs text-white/75">{item.count === 1 ? t("dest.thing") : t("dest.things", { n: item.count })}</p>}
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
