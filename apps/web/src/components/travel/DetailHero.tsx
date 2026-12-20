import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cx } from "@/lib/cx";
import { Photo } from "@/components/travel/Media";
import { SubHeroBackdrop } from "@/components/site/SubHeroBackdrop";

/**
 * Opening of every detail page, in the same voice as the home page: a hand-written accent line,
 * a bold Poppins headline, a short intro, quick facts as pills, the main actions — and a photo
 * collage on a golden sun. Stacks cleanly on phones (photo first, then text).
 */
export function DetailHero({ crumbs, script, title, titleNode, intro, facts, actions, photos, alt, aside, credit, placeholder }: {
  crumbs: { href: string; label: ReactNode }[]; script: ReactNode; title: string; intro?: string;
  /** Translated heading to show instead of `title` (which still sets the size). */
  titleNode?: ReactNode;
  facts: ReactNode[]; actions?: ReactNode; photos: string[]; alt: string; aside?: ReactNode; credit?: ReactNode;
  /** Drawn stand-in shown when there are no photos (the aside then sits over its lower edge). */
  placeholder?: ReactNode;
}) {
  const [main, second, third] = photos;
  return (
    <section className="relative isolate overflow-hidden bg-mist pb-14 pt-24 sm:pt-28 lg:pb-20">
      <SubHeroBackdrop />
      <div className="container-page relative">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs font-medium text-ink-faint">
          {crumbs.map((c, i) => (
            <span key={c.href} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={13} aria-hidden />}
              <Link href={c.href} className={cx("hover:text-lagoon", i === crumbs.length - 1 && "text-ink-soft")}>{c.label}</Link>
            </span>
          ))}
        </nav>

        <div className="mt-6 grid items-center gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
          {/* Photos first on phones */}
          <div className="relative order-first lg:order-last">
            <span aria-hidden className="absolute -right-6 -top-6 size-40 rounded-full bg-sun sm:size-56 lg:-right-10 lg:-top-10" />
            {main ? (
              <div className="relative grid grid-cols-[1.6fr_1fr] gap-3 sm:gap-4">
                <div className={cx("doc-rise h-full overflow-hidden rounded-[1.75rem] shadow-[var(--shadow-lift)]", !second && "col-span-2")}>
                  <Photo src={main} alt={alt} size="lg" eager sizes="(min-width: 1024px) 34vw, 70vw" className={second ? "h-full min-h-[20rem] w-full" : "aspect-[4/3] w-full"} />
                </div>
                {second && (
                  <div className="grid gap-3 sm:gap-4">
                    <div className="doc-rise overflow-hidden rounded-[1.5rem] shadow-[var(--shadow-soft)]" style={{ ["--d" as string]: "120ms" }}>
                      <Photo src={second} alt={alt} sizes="(min-width: 1024px) 20vw, 35vw" className="aspect-square w-full" />
                    </div>
                    {third && (
                      <div className="doc-rise overflow-hidden rounded-[1.5rem] shadow-[var(--shadow-soft)]" style={{ ["--d" as string]: "220ms" }}>
                        <Photo src={third} alt={alt} sizes="(min-width: 1024px) 20vw, 35vw" className="aspect-[4/5] w-full" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : placeholder ? (
              <div className="relative">
                <div className="doc-rise overflow-hidden rounded-[1.75rem] shadow-[var(--shadow-lift)]">{placeholder}</div>
                {aside && <div className="doc-rise relative z-10 -mt-20 ml-auto hidden w-[78%] sm:block" style={{ ["--d" as string]: "140ms" }}>{aside}</div>}
              </div>
            ) : aside ? <div className="relative">{aside}</div> : null}
            {credit && <p className="relative mt-3 text-right text-[0.7rem] text-ink-faint">{credit}</p>}
          </div>

          <div>
            <p className="script doc-rise text-[1.7rem] leading-none sm:text-3xl">{script}</p>
            <h1 className={cx("doc-rise mt-3 text-balance font-extrabold leading-[1.06] tracking-tight text-ink",
              title.length > 60 ? "text-[clamp(1.9rem,4.6vw,2.9rem)]" : title.length > 28 ? "text-[clamp(2.1rem,5.4vw,3.5rem)]" : "text-[clamp(2.6rem,7vw,4.6rem)]")} style={{ ["--d" as string]: "80ms" }}>
              {titleNode ?? title}
            </h1>
            {intro && <p className="doc-rise mt-5 max-w-xl text-[1.08rem] leading-relaxed text-ink-soft sm:text-lg" style={{ ["--d" as string]: "160ms" }}>{intro}</p>}
            {facts.length > 0 && (
              <ul className="doc-rise mt-7 flex flex-wrap gap-2" style={{ ["--d" as string]: "220ms" }}>
                {facts.map((fact, i) => (
                  <li key={i} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[0.85rem] font-medium text-ink shadow-[0_1px_2px_rgb(22_58_56/0.05)]">{fact}</li>
                ))}
              </ul>
            )}
            {actions && <div className="doc-rise mt-8 flex flex-wrap gap-3" style={{ ["--d" as string]: "280ms" }}>{actions}</div>}
            {main && aside && <div className="doc-rise mt-8" style={{ ["--d" as string]: "320ms" }}>{aside}</div>}
          </div>
        </div>
      </div>
    </section>
  );
}
