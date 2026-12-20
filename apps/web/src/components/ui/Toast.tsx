"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, WifiOff, X } from "lucide-react";
import { cx } from "@/lib/cx";
import { useT } from "@/lib/i18n";

/**
 * Small pop-up messages ("toasts") in the corner (bottom on phones, above the tab bar).
 * Call toast() from anywhere, even outside React; one <Toaster/> in the root layout shows them.
 */
export type ToastTone = "ok" | "bad" | "info" | "warn";
interface ToastItem { id: number; tone: ToastTone; text: string; title?: string; offline?: boolean }
const EVENT = "lts:toast";

export function toast(tone: ToastTone, text: string, title?: string, offline = false) {
  if (typeof window === "undefined" || !text) return;
  window.dispatchEvent(new CustomEvent<Omit<ToastItem, "id">>(EVENT, { detail: { tone, text, title, offline } }));
}

const ICON = { ok: CheckCircle2, bad: AlertTriangle, warn: AlertTriangle, info: Info };
const STYLE = {
  ok: "bg-lagoon-deep text-white", bad: "bg-[#7a2a22] text-white", warn: "bg-ink text-white", info: "bg-ink text-white",
};

export function Toaster() {
  const { t } = useT();
  // Read the latest wording inside the listeners without re-adding them on every language change.
  const words = useRef(t);
  useEffect(() => { words.current = t; }, [t]);
  const [items, setItems] = useState<ToastItem[]>([]);
  const next = useRef(1);
  const remove = useCallback((id: number) => setItems((list) => list.filter((item) => item.id !== id)), []);

  useEffect(() => {
    const add = (event: Event) => {
      const detail = (event as CustomEvent<Omit<ToastItem, "id">>).detail;
      const id = next.current++;
      setItems((list) => [...list.filter((item) => item.text !== detail.text), { ...detail, id }].slice(-3));
      window.setTimeout(() => remove(id), detail.tone === "bad" ? 8000 : 4500);
    };
    const offline = () => toast("warn", words.current("toast.offline"), words.current("toast.noNet"), true);
    const online = () => toast("ok", words.current("toast.online"));
    window.addEventListener(EVENT, add);
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => { window.removeEventListener(EVENT, add); window.removeEventListener("offline", offline); window.removeEventListener("online", online); };
  }, [remove]);

  if (!items.length) return null;
  return createPortal(
    <div aria-live="polite" role="status"
      className="pointer-events-none fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[90] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end lg:bottom-6">
      {items.map((item) => {
        const Icon = item.offline ? WifiOff : ICON[item.tone];
        return (
          <div key={item.id} className={cx("toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl px-4 py-3 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.5)]", STYLE[item.tone])}>
            <Icon size={19} className={cx("mt-0.5 shrink-0", item.tone === "ok" ? "text-sun" : item.tone === "bad" ? "text-[#ffb4a8]" : "text-sun")} aria-hidden />
            <div className="min-w-0 flex-1 text-sm leading-snug">
              {item.title && <p className="font-bold">{item.title}</p>}
              <p className={item.title ? "text-white/80" : ""}>{item.text}</p>
            </div>
            <button type="button" onClick={() => remove(item.id)} aria-label={t("toast.dismiss")} className="-mr-1 grid size-7 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><X size={15} /></button>
          </div>
        );
      })}
    </div>, document.body);
}

/**
 * Drop-in for a page's `notice` state: success messages pop up as a toast,
 * problems stay on the page (returned as `notice`) so they can't be missed.
 */
export function useNotice<T extends { tone: "ok" | "bad"; text: string } | string>() {
  const [notice, setInline] = useState<T | null>(null);
  const setNotice = useCallback((value: T | null) => {
    if (value == null) { setInline(null); return; }
    if (typeof value === "string") { toast("ok", value); setInline(null); return; }
    if (value.tone === "ok") { toast("ok", value.text); setInline(null); return; }
    setInline(value);
  }, []);
  return [notice, setNotice] as const;
}
