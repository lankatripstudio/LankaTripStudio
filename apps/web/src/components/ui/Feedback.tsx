import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type Tone = "neutral" | "lagoon" | "palm" | "clay" | "ok" | "warn" | "bad";
const tones: Record<Tone, string> = {
  neutral: "bg-sand-soft text-ink-soft border-line",
  lagoon: "bg-lagoon-soft text-lagoon-deep border-transparent",
  palm: "bg-palm-soft text-palm border-transparent",
  clay: "bg-clay-soft text-[#8c5732] border-transparent",
  ok: "bg-ok-soft text-ok border-transparent",
  warn: "bg-warn-soft text-warn border-transparent",
  bad: "bg-bad-soft text-bad border-transparent",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>{children}</span>;
}

export function Alert({ tone = "bad", children, className }: { tone?: "bad" | "ok" | "warn" | "lagoon"; children: ReactNode; className?: string }) {
  return <div role={tone === "bad" ? "alert" : "status"} className={cx("rounded-2xl px-4 py-3 text-sm", tones[tone], className)}>{children}</div>;
}

export function EmptyState({ title, children, action, icon }: { title: string; children?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line bg-shell/60 px-6 py-14 text-center">
      {icon && <div className="mb-4 grid size-12 place-items-center rounded-full bg-lagoon-soft text-lagoon">{icon}</div>}
      <h3 className="text-xl">{title}</h3>
      {children && <p className="mt-2 max-w-md text-ink-soft">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-2xl bg-line/60", className)} />;
}

export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden className={cx("inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)} />;
}

export function SectionHeading({ eyebrow, title, children, align = "left", className }: { eyebrow?: string; title: ReactNode; children?: ReactNode; align?: "left" | "center"; className?: string }) {
  return (
    <div className={cx(align === "center" && "mx-auto text-center", "max-w-2xl", className)}>
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className="text-3xl md:text-[2.6rem]">{title}</h2>
      {children && <p className="mt-4 text-lg text-ink-soft">{children}</p>}
    </div>
  );
}
