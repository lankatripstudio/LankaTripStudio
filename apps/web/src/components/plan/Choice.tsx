import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { cx } from "@/lib/cx";

/** A large selectable card (radio or checkbox behaviour). */
export function ChoiceCard({ selected, onClick, title, description, icon, className }: {
  selected: boolean; onClick: () => void; title: string; description?: ReactNode; icon?: ReactNode; className?: string;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={cx("relative flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition",
        selected ? "border-lagoon bg-lagoon-soft/60 ring-2 ring-lagoon/25" : "border-line bg-white/70 hover:border-lagoon/60 hover:bg-white",
        className)}>
      {icon && <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", selected ? "bg-lagoon text-white" : "bg-mist text-lagoon")}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        {description && <span className="mt-0.5 block text-sm text-ink-soft">{description}</span>}
      </span>
      <span className={cx("grid size-5 shrink-0 place-items-center rounded-full border transition",
        selected ? "border-lagoon bg-lagoon text-white" : "border-line bg-white")}>
        {selected && <Check size={13} strokeWidth={3} />}
      </span>
    </button>
  );
}

export function Chip({ selected, onClick, children, disabled }: { selected: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} disabled={disabled}
      className={cx("inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition disabled:opacity-40",
        selected ? "border-lagoon bg-lagoon text-white" : "border-line bg-white/80 text-ink-soft hover:border-lagoon hover:text-lagoon")}>
      {selected && <Check size={14} strokeWidth={3} />}{children}
    </button>
  );
}

export function StepTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8">
      <h2 className="text-3xl md:text-4xl">{title}</h2>
      {children && <p className="mt-2 text-ink-soft">{children}</p>}
    </div>
  );
}

export function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="mt-10 first:mt-0">
      <legend className="mb-4 flex w-full flex-wrap items-baseline justify-between gap-2">
        <span className="font-sans text-lg font-bold">{title}</span>
        {hint && <span className="text-sm text-ink-faint">{hint}</span>}
      </legend>
      {children}
    </fieldset>
  );
}
