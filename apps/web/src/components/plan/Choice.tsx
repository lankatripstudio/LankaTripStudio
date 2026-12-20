import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { cx } from "@/lib/cx";

/** A compact selectable row (radio or checkbox behaviour): icon, title, one short line. */
export function ChoiceCard({ selected, onClick, title, description, icon, className }: {
  selected: boolean; onClick: () => void; title: string; description?: ReactNode; icon?: ReactNode; className?: string;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={cx("group relative flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition",
        selected ? "border-lagoon bg-lagoon-soft/50 shadow-[inset_0_0_0_1px_var(--color-lagoon)]" : "border-line bg-white hover:border-lagoon/50",
        className)}>
      {icon && <span className={cx("grid size-9 shrink-0 place-items-center rounded-lg transition", selected ? "bg-lagoon text-white" : "bg-mist text-lagoon")}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.92rem] font-semibold leading-snug text-ink">{title}</span>
        {description && <span className="mt-0.5 line-clamp-2 block text-[0.8rem] leading-snug text-ink-soft">{description}</span>}
      </span>
      <Tick on={selected} />
    </button>
  );
}

/** A small square option used for side-by-side choices (stay style, pace, first/last day). */
export function OptionTile({ selected, onClick, title, line, icon }: { selected: boolean; onClick: () => void; title: string; line?: string; icon?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={cx("relative flex h-full w-full flex-row items-center gap-3 rounded-xl border p-3 text-left transition sm:flex-col sm:items-start sm:gap-1 sm:p-3.5",
        selected ? "border-lagoon bg-lagoon-soft/50 shadow-[inset_0_0_0_1px_var(--color-lagoon)]" : "border-line bg-white hover:border-lagoon/50")}>
      <span className="absolute right-3 top-1/2 -translate-y-1/2 sm:right-2.5 sm:top-2.5 sm:translate-y-0"><Tick on={selected} /></span>
      {icon && <span className={cx("grid size-8 shrink-0 place-items-center rounded-lg sm:mb-1", selected ? "bg-lagoon text-white" : "bg-mist text-lagoon")}>{icon}</span>}
      <span className="flex min-w-0 flex-col gap-0.5 pr-6 sm:pr-5">
        <span className="text-[0.9rem] font-semibold leading-tight text-ink">{title}</span>
        {line && <span className="text-[0.76rem] leading-snug text-ink-soft">{line}</span>}
      </span>
    </button>
  );
}

function Tick({ on }: { on: boolean }) {
  return (
    <span className={cx("grid size-[1.15rem] shrink-0 place-items-center rounded-full border transition", on ? "border-lagoon bg-lagoon text-white" : "border-line bg-white")}>
      {on && <Check size={11} strokeWidth={3.5} />}
    </span>
  );
}

export function Chip({ selected, onClick, children, disabled }: { selected: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} disabled={disabled}
      className={cx("inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.84rem] font-semibold transition disabled:opacity-40",
        selected ? "border-lagoon bg-lagoon text-white" : "border-line bg-white text-ink-soft hover:border-lagoon hover:text-lagoon")}>
      {selected && <Check size={13} strokeWidth={3} />}{children}
    </button>
  );
}

export function StepTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="text-[1.45rem] font-bold leading-tight md:text-[1.7rem]">{title}</h2>
      {children && <p className="mt-1.5 text-[0.92rem] text-ink-soft">{children}</p>}
    </div>
  );
}

export function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="mt-7 border-t border-line pt-6 first-of-type:mt-0 first-of-type:border-t-0 first-of-type:pt-0">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className="text-[0.95rem] font-bold text-ink">{title}</span>
        {hint && <span className="text-xs text-ink-faint">{hint}</span>}
      </div>
      {children}
    </fieldset>
  );
}
