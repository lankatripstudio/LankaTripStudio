"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Globe } from "lucide-react";
import { LANGUAGES, setLanguage, useT } from "@/lib/i18n";
import { cx } from "@/lib/cx";

export function LanguageSwitcher({ light = false, block = false }: { light?: boolean; block?: boolean }) {
  const { lang, t } = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const esc = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const current = LANGUAGES.find((item) => item.code === lang)!;

  return (
    <div ref={box} className={cx("relative", block && "w-full")}>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-haspopup="listbox" aria-expanded={open} aria-label={t("lang.label")}
        className={cx("flex h-10 items-center gap-1.5 rounded-full px-3 text-[0.84rem] font-semibold transition",
          block && "h-auto w-full justify-between border border-line bg-shell px-4 py-3 text-sm",
          !block && (light ? "text-white hover:bg-white/10" : "text-ink-soft hover:bg-lagoon-soft hover:text-lagoon"))}>
        <span className="flex items-center gap-1.5"><Globe size={16} /> {block ? current.native : current.code.toUpperCase()}</span>
        {block && <span className="text-xs text-ink-faint">{t("lang.label")}</span>}
      </button>
      {open && (
        <ul role="listbox" aria-label={t("lang.label")}
          className={cx("card absolute z-50 mt-2 max-h-80 w-56 overflow-y-auto p-1.5 shadow-[var(--shadow-lift)]", block ? "left-0 right-0 w-auto" : "right-0")}>
          {LANGUAGES.map((item) => (
            <li key={item.code}>
              <button type="button" role="option" aria-selected={item.code === lang} disabled={!item.ready}
                onClick={() => { setLanguage(item.code); setOpen(false); }}
                className={cx("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition",
                  item.ready ? "text-ink hover:bg-lagoon-soft" : "cursor-not-allowed text-ink-faint",
                  item.code === lang && "bg-lagoon-soft font-semibold text-lagoon-deep")}>
                <span><span dir={item.rtl ? "rtl" : undefined}>{item.native}</span> <span className="text-xs text-ink-faint">· {item.english}</span></span>
                {item.code === lang ? <Check size={15} /> : !item.ready && <span className="rounded-full bg-mist px-2 py-0.5 text-[0.65rem] font-semibold">{t("lang.soon")}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
