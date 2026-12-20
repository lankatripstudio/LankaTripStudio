"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Info } from "lucide-react";
import { cx } from "@/lib/cx";

/**
 * A centred pop-up that asks before something important happens. Escape or the backdrop cancels;
 * focus moves into the dialog and returns to where it was when it closes.
 */
export function ConfirmDialog({ open, title, children, confirmLabel = "Confirm", cancelLabel = "Cancel", tone = "info", busy, onConfirm, onCancel }: {
  open: boolean; title: string; children?: ReactNode; confirmLabel?: string; cancelLabel?: string; tone?: "info" | "danger";
  busy?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
      if (event.key === "Tab" && box.current) {
        const items = [...box.current.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea")].filter((el) => !el.hasAttribute("disabled"));
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = overflow; previous?.focus?.(); };
  }, [open, onCancel]);

  if (!open || typeof document === "undefined") return null;
  const Icon = tone === "danger" ? AlertTriangle : Info;
  return createPortal(
    <div className="fixed inset-0 z-[95] grid place-items-end p-3 sm:place-items-center sm:p-6">
      <button type="button" aria-label={cancelLabel} onClick={onCancel} className="absolute inset-0 cursor-default bg-ink/40 backdrop-blur-[2px]" />
      <div ref={box} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"
        className="toast-in relative w-full max-w-md rounded-[1.75rem] bg-white p-6 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] sm:p-7">
        <span className={cx("grid size-12 place-items-center rounded-full", tone === "danger" ? "bg-bad-soft text-bad" : "bg-lagoon-soft text-lagoon")}><Icon size={22} /></span>
        <h2 id="confirm-title" className="mt-4 text-xl font-bold">{title}</h2>
        {children && <div className="mt-2 text-sm leading-relaxed text-ink-soft">{children}</div>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" data-autofocus onClick={onCancel} className="min-h-11 rounded-full border border-line px-5 font-semibold text-ink hover:bg-mist">{cancelLabel}</button>
          <button type="button" onClick={onConfirm} disabled={busy}
            className={cx("min-h-11 rounded-full px-5 font-bold text-white transition disabled:opacity-60", tone === "danger" ? "bg-bad hover:brightness-110" : "bg-lagoon hover:bg-lagoon-deep")}>
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>, document.body);
}
