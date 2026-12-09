import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Reveal } from "@/components/site/Reveal";

/** A section opening in the documentary style: chapter number, a thin gold rule, the title. */
export function Chapter({ number, kicker, title, children, action, className, id, dark }: {
  number: string; kicker: string; title: string; children?: ReactNode; action?: ReactNode; className?: string; id?: string; dark?: boolean;
}) {
  return (
    <Reveal className={cx("mb-8 flex flex-wrap items-end justify-between gap-4", className)}>
      <div id={id} className="max-w-2xl scroll-mt-28">
        <p className={cx("flex items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.28em]", dark ? "text-sun" : "text-sun-deep")}>
          <span className="tabular-nums">{number}</span><span aria-hidden className="h-px w-8 bg-current" />{kicker}
        </p>
        <h2 className={cx("mt-3 text-3xl font-bold tracking-tight sm:text-4xl", dark ? "text-white" : "text-ink")}>{title}</h2>
        {children && <div className={cx("mt-3 text-base", dark ? "text-white/75" : "text-ink-soft")}>{children}</div>}
      </div>
      {action}
    </Reveal>
  );
}
