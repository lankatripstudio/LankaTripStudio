import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Figure } from "@/components/travel/Figure";

/**
 * The top of every detail page, set like the front of a newspaper feature:
 * a dateline bar between rules, a large centred headline, an italic deck, a byline strip
 * and a full-width lead photograph with caption and credit.
 */
export function NewsHeader({ section, headline, deck, byline, lead, leadAlt, leadCaption, leadCredit, side, updated }: {
  section: { href: string; label: string }[]; headline: string; deck?: string; byline: ReactNode[];
  lead?: string; leadAlt?: string; leadCaption?: string; leadCredit?: ReactNode; side?: ReactNode; updated?: string | null;
}) {
  const date = updated ? new Date(updated) : null;
  return (
    <header className="bg-mist pt-24 sm:pt-28">
      <div className="container-page">
        {/* Dateline bar */}
        <div className="border-b border-t-[3px] border-ink py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-ink">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2">
              {section.map((item, i) => (
                <span key={item.href} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden className="text-sun-deep">◆</span>}
                  <Link href={item.href} className="hover:text-sun-deep">{item.label}</Link>
                </span>
              ))}
            </nav>
            <span className="text-ink-faint">Lanka Trip Studio{date ? ` · Updated ${date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}` : ""}</span>
          </div>
        </div>
        <div aria-hidden className="mt-[3px] border-t border-ink" />

        <div className={cx("grid gap-10 pb-10 pt-12 sm:pt-16", Boolean(side) && "lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14")}>
          <div className={cx(!side && "mx-auto max-w-5xl text-center")}>
            <h1 className="doc-rise text-balance font-serif text-[clamp(2.7rem,6.6vw,6rem)] font-medium leading-[0.98] tracking-[-0.025em] text-ink">
              {headline}
            </h1>
            {deck && (
              <p className={cx("doc-rise mt-7 text-balance font-serif text-[1.45rem] italic leading-snug text-ink-soft sm:text-[1.7rem]", !side && "mx-auto max-w-3xl")} style={{ ["--d" as string]: "100ms" }}>
                {deck}
              </p>
            )}
            <div className={cx("doc-rise mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-3 text-[0.82rem] text-ink-soft", !side && "justify-center")} style={{ ["--d" as string]: "180ms" }}>
              {byline.map((item, i) => (
                <span key={i} className="flex items-center gap-5">
                  {i > 0 && <span aria-hidden className="h-3 w-px bg-line" />}
                  {item}
                </span>
              ))}
            </div>
          </div>
          {side && <div className="doc-rise self-end" style={{ ["--d" as string]: "240ms" }}>{side}</div>}
        </div>
      </div>

      {lead && (
        <div className="container-page pb-4">
          <Figure src={lead} alt={leadAlt ?? headline} priority size="lg" sizes="(min-width: 1216px) 1152px, 100vw" ratio="aspect-[4/3] sm:aspect-[2/1]"
            caption={leadCaption} credit={leadCredit} className="[&>div]:rounded-none" />
        </div>
      )}
    </header>
  );
}
