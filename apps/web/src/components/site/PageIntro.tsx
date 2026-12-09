import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/**
 * Simple page heading for inner pages. It sits on the page background (no band or photo):
 * a hand-written eyebrow, the title, a short line of text and a small golden divider.
 */
export function PageIntro({ eyebrow, title, children, actions, className }: {
  eyebrow?: string; title: ReactNode; children?: ReactNode; actions?: ReactNode; className?: string;
}) {
  return (
    <section className={cx("relative overflow-hidden pt-[4.5rem]", className)}>
      <div aria-hidden className="pointer-events-none absolute -right-32 -top-40 size-[28rem] rounded-full bg-[radial-gradient(circle,rgba(245,174,34,0.16),transparent_68%)]" />
      <div className="container-page relative pb-6 pt-12 md:pb-8 md:pt-16">
        {eyebrow && <p className="script text-2xl leading-none md:text-[1.7rem]">{eyebrow}</p>}
        <h1 className="mt-2 max-w-3xl text-[2.2rem] leading-tight md:text-[3rem]">{title}</h1>
        {children && <div className="mt-3 max-w-2xl text-[1.05rem] text-ink-soft">{children}</div>}
        {actions && <div className="mt-7 flex flex-wrap gap-3">{actions}</div>}
        <div aria-hidden className="mt-8 flex items-center gap-1.5">
          <span className="h-1 w-12 rounded-full bg-sun" />
          <span className="size-1 rounded-full bg-sun" />
          <span className="size-1 rounded-full bg-leaf" />
        </div>
      </div>
    </section>
  );
}
