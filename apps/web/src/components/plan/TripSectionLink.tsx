"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { loadState, saveState, type PlannerState } from "@/lib/planner";
import { slugify } from "@/lib/site";
import { SavePanel } from "@/components/plan/SavePanel";
import { Button } from "@/components/ui/Button";

/** One explicit selection, one modal. Continuing never re-enters the recommendation. */
export function TripSectionLink({ section, city, state, onSaved, onContinue, children, className }: {
  section: "stays" | "things-to-do"; city?: string; state?: PlannerState; onSaved?: (id: string) => void;
  onContinue?: () => void; children: ReactNode; className?: string;
}) {
  const router = useRouter();
  const [selection, setSelection] = useState<{ phase: "recommend" | "save"; draft: PlannerState | null; version: number } | null>(null);
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const selectionVersion = useRef(0);
  // Builder links open the shared page at its top; only the page's section navigation scrolls.
  const href = `/destinations${city ? `?destination=${encodeURIComponent(slugify(city))}` : ""}`;
  const open = selection !== null;
  const dismiss = () => { selectionVersion.current++; setSelection(null); };

  useLayoutEffect(() => {
    if (!open) return;
    const modal = dialog.current;
    const previous = document.activeElement as HTMLElement | null;
    modal?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      modal?.close();
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!selection) return;
    dialog.current?.querySelector<HTMLElement>(selection.phase === "save" ? "input, [data-modal-focus]" : "[data-modal-focus]")?.focus({ preventScroll: true });
  }, [selection]);

  const continueToSection = () => {
    dismiss();
    if (onContinue) onContinue();
    else router.push(href);
  };
  const saved = (id: string) => {
    // A completed request must not navigate or overwrite a draft after the user closed it.
    if (selection?.version !== selectionVersion.current) return;
    if (selection?.draft) saveState({ ...selection.draft, savedDraftId: id });
    onSaved?.(id);
    continueToSection();
  };

  return <>
    <a href={href} data-trip-section={section} className={className} aria-haspopup="dialog" onClick={(event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      const draft = state ?? loadState();
      if (draft?.savedDraftId) {
        if (onContinue) onContinue();
        else router.push(href);
        return;
      }
      setSelection({ phase: "recommend", draft, version: ++selectionVersion.current });
    }}>{children}</a>
    {selection && createPortal(<dialog ref={dialog} aria-labelledby={title}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const items = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)")].filter((item) => item.getClientRects().length > 0);
        const first = items[0], last = items.at(-1);
        if (!first || !last) return;
        if (event.shiftKey && (document.activeElement === first || !items.includes(document.activeElement as HTMLElement))) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
      className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_1.5rem)] max-w-2xl overflow-y-auto rounded-[1.75rem] bg-white p-0 text-ink shadow-[var(--shadow-lift)] backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]">
      <div className="relative p-5 sm:p-7">
        <button type="button" aria-label="Close" onClick={dismiss} className="absolute right-3 top-3 grid size-11 place-items-center rounded-full hover:bg-mist"><X size={20} /></button>
        <h2 id={title} tabIndex={-1} data-modal-focus className="pr-10 text-xl font-bold">{selection.phase === "recommend" ? "Save your trip is recommended!" : "Save my trip draft"}</h2>
        {selection.phase === "recommend" ? <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button onClick={() => setSelection({ ...selection, phase: "save" })}>Save my trip draft</Button>
          <Button variant="secondary" onClick={continueToSection}>Continue without saving</Button>
        </div> : selection.draft && Array.isArray(selection.draft.itinerary) && selection.draft.itinerary.length ?
          <div className="mt-4"><SavePanel state={selection.draft} days={selection.draft.itinerary} onSaved={saved} onClose={dismiss} /></div>
          : <div className="mt-4 space-y-4"><p>Create a trip in Plan Builder first. Your browsing choices will stay available here.</p>
            <Link href="/plan" className="inline-flex min-h-11 items-center rounded-full bg-lagoon px-5 font-semibold text-white">Plan your trip</Link>
            <Button variant="ghost" onClick={continueToSection}>Continue without saving</Button>
          </div>}
      </div>
    </dialog>, document.body)}
  </>;
}
