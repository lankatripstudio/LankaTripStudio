"use client";
/* eslint-disable @next/next/no-img-element -- photos are pre-optimised WebP files with responsive sizes */

import { useT } from "@/lib/i18n";
import { photo } from "@/lib/site";
import { Reveal } from "@/components/site/Reveal";

const SHOTS = [
  { src: photo("nuwara_eliya", 480), alt: "Tea fields in Nuwara Eliya" },
  { src: photo("hero-galle", 640), alt: "Galle lighthouse" },
  { src: photo("trincomalee", 480), alt: "Trincomalee coast" },
  { src: photo("hero-ella", 640), alt: "Nine Arches Bridge, Ella" },
  { src: photo("dabulla", 480), alt: "Dambulla cave temple" },
  { src: photo("hero-resort", 640), alt: "Garden villa" },
];

export function Gallery() {
  const { t } = useT();
  return (
    <section className="bg-mist py-20 md:py-24">
      <div className="container-page">
        <Reveal className="text-center"><h2 className="text-3xl md:text-[2.4rem]"><span className="script text-[1.15em]">{t("gallery.script")}</span> {t("gallery.title")}</h2></Reveal>
        <div className="no-scrollbar -mx-5 mt-10 flex snap-x gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
          {SHOTS.map((shot, index) => (
            <Reveal key={shot.src} delay={index * 70} className="w-40 shrink-0 snap-start md:w-auto">
              <img src={shot.src} alt={shot.alt} loading="lazy" width={240} height={300}
                className={`aspect-[4/5] w-full rounded-2xl object-cover shadow-[var(--shadow-soft)] transition duration-500 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] ${index % 2 ? "md:mt-8" : ""}`} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
