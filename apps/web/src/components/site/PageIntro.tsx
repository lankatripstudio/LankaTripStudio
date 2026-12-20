import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { SubHeroBackdrop } from "@/components/site/SubHeroBackdrop";

/**
 * Opening of inner pages (About, Contact, Plan…): the shared island backdrop with a hand-written
 * eyebrow, the title, a short line of text and optional actions.
 */
export function PageIntro({ eyebrow, title, children, actions, className, compact = false }: {
  eyebrow?: ReactNode; title: ReactNode; children?: ReactNode; actions?: ReactNode; className?: string; compact?: boolean;
}) {
  return (
    <section className={cx("relative isolate overflow-hidden", className)}>
      <SubHeroBackdrop />
      <div className={cx("container-page relative", compact ? "pb-10 pt-28 sm:pt-32 md:pb-12" : "pb-16 pt-28 sm:pt-36 md:pb-24 md:pt-40")}>
        {eyebrow && <p className="script doc-rise text-2xl leading-none md:text-[1.8rem]">{eyebrow}</p>}
        <h1 className="doc-rise mt-2 max-w-3xl text-balance text-[2.1rem] font-extrabold leading-[1.08] tracking-tight md:text-[3.2rem]" style={{ ["--d" as string]: "80ms" }}>{title}</h1>
        {children && <div className="doc-rise mt-4 max-w-2xl text-[1.05rem] text-ink-soft" style={{ ["--d" as string]: "160ms" }}>{children}</div>}
        {actions && <div className="doc-rise mt-7 flex flex-wrap gap-3" style={{ ["--d" as string]: "240ms" }}>{actions}</div>}
      </div>
    </section>
  );
}
