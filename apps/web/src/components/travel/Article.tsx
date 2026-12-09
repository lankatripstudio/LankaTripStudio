import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
export { Figure } from "@/components/travel/Figure";

/** Section heading in the home-page voice: hand-written accent + bold title. */
export function SectionHead({ kicker, title, children, action, id, light, center }: {
  kicker: string; title: string; children?: ReactNode; action?: ReactNode; id?: string; light?: boolean; center?: boolean;
}) {
  return (
    <div id={id} className={cx("mb-9 flex scroll-mt-32 flex-wrap items-end justify-between gap-4", center && "justify-center text-center")}>
      <div className={cx("max-w-2xl", center && "mx-auto")}>
        <p className="script text-2xl leading-none sm:text-[1.7rem]">{kicker}</p>
        <h2 className={cx("mt-2 text-[1.9rem] font-extrabold leading-tight tracking-tight sm:text-[2.4rem]", light ? "text-white" : "text-ink")}>{title}</h2>
        {children && <div className={cx("mt-3 text-[1.02rem] leading-relaxed", light ? "text-white/75" : "text-ink-soft")}>{children}</div>}
      </div>
      {action}
    </div>
  );
}

/** Article paragraphs with a lagoon drop cap on the first one. */
export function Body({ paragraphs, dropCap = true, className }: { paragraphs: string[]; dropCap?: boolean; className?: string }) {
  return (
    <div className={cx("space-y-5 text-[1.06rem] leading-[1.85] text-ink/85 sm:text-[1.1rem]", className)}>
      {paragraphs.map((p, i) => (
        <p key={p.slice(0, 48)} className={cx(i === 0 && dropCap && "first-letter:float-left first-letter:mr-3 first-letter:mt-1.5 first-letter:text-[3.9rem] first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-lagoon")}>{p}</p>
      ))}
    </div>
  );
}

export function PullQuote({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <blockquote className="relative my-10 overflow-hidden rounded-[1.5rem] bg-lagoon px-6 py-7 text-white sm:px-8">
      <span aria-hidden className="absolute -right-10 -top-10 size-32 rounded-full bg-sun/90" />
      {label && <p className="script relative text-2xl leading-none">{label}</p>}
      <p className="relative mt-3 max-w-[34rem] text-[1.15rem] font-medium leading-relaxed sm:text-xl">{children}</p>
    </blockquote>
  );
}

export const readingMinutes = (texts: string[]) => Math.max(2, Math.round(texts.join(" ").split(/\s+/).length / 200) + 1);
