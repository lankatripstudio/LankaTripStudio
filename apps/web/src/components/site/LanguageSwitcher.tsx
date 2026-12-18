"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Globe, X } from "lucide-react";
import { LANGUAGES, setLanguage, useT } from "@/lib/i18n";
import { cx } from "@/lib/cx";

/** Language button for the menu bar: the current language code, opening a list of every language. */
export function LanguageSwitcher({ light = false }: { light?: boolean }) {
  const { lang, t } = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!box.current?.contains(target) && !target.closest?.("[data-sheet=language]")) setOpen(false);
    };
    const esc = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const choose = (code: (typeof LANGUAGES)[number]["code"]) => { setLanguage(code); setOpen(false); };

  const list = (
    <>
      <div className="flex items-center justify-between px-2 pb-2 pt-1">
        <p className="flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-ink-faint"><Globe size={13} /> {t("lang.label")}</p>
        <button type="button" onClick={() => setOpen(false)} aria-label={t("nav.closeMenu")} className="grid size-8 place-items-center rounded-full bg-mist sm:hidden"><X size={16} /></button>
      </div>
      <ul role="listbox" aria-label={t("lang.label")} className="grid grid-cols-2 gap-1">
        {LANGUAGES.map((item) => (
          <li key={item.code}>
            <button type="button" role="option" aria-selected={item.code === lang} onClick={() => choose(item.code)}
              className={cx("flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition",
                item.code === lang ? "bg-lagoon-soft text-lagoon-deep" : "text-ink hover:bg-mist")}>
              <span className="min-w-0">
                <span dir={item.rtl ? "rtl" : undefined} className="block truncate text-sm font-semibold">{item.native}</span>
                <span className="block text-[0.7rem] text-ink-faint">{item.english}</span>
              </span>
              {item.code === lang && <Check size={15} className="shrink-0" />}
            </button>
          </li>
        ))}
      </ul>
      <p className="px-2 pb-1 pt-3 text-[0.7rem] leading-snug text-ink-faint">Menus and the home page are translated; place descriptions are in English.</p>
    </>
  );

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-haspopup="listbox" aria-expanded={open} aria-label={t("lang.label")}
        className={cx("flex h-10 items-center gap-1.5 rounded-full px-2.5 text-[0.8rem] font-bold uppercase transition",
          light ? "text-white hover:bg-white/15" : "text-ink hover:bg-lagoon-soft hover:text-lagoon")}>
        <Globe size={18} strokeWidth={2.2} /> <span className="hidden sm:inline">{lang}</span>
      </button>
      {open && (
        <>
          {/* Computers: a dropdown under the button */}
          <div className="absolute right-0 top-full z-50 mt-3 hidden w-[22rem] rounded-2xl bg-white p-2.5 shadow-[var(--shadow-lift)] ring-1 ring-line sm:block">{list}</div>
          {/* Phones: a sheet from the bottom (in a portal, so the bar's blur can't trap it) */}
          {createPortal(
            <div className="sm:hidden">
              <div aria-hidden className="fixed inset-0 z-[70] bg-ink/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
              <div data-sheet="language" className="fixed inset-x-0 bottom-0 z-[71] max-h-[80dvh] overflow-y-auto rounded-t-[1.75rem] bg-white p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-20px_50px_-20px_rgb(0_0_0/0.4)]">{list}</div>
            </div>, document.body)}
        </>
      )}
    </div>
  );
}
