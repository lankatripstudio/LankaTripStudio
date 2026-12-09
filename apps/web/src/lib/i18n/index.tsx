"use client";

/**
 * Lightweight built-in translations (no outside service, no lag).
 * English is the source. Hindi and Korean are complete for the header, menus, home page,
 * preloader and footer; the other languages are listed and switched on as their dictionaries are added.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { en, type Dict } from "@/lib/i18n/en";
import { hi } from "@/lib/i18n/hi";
import { ko } from "@/lib/i18n/ko";

export type LangCode = "en" | "hi" | "ko" | "zh" | "ru" | "de" | "sv" | "fr" | "pl" | "es" | "ar";

export const LANGUAGES: { code: LangCode; native: string; english: string; ready: boolean; rtl?: boolean }[] = [
  { code: "en", native: "English", english: "English", ready: true },
  { code: "hi", native: "हिन्दी", english: "Hindi", ready: true },
  { code: "ko", native: "한국어", english: "Korean", ready: true },
  { code: "zh", native: "中文", english: "Chinese", ready: false },
  { code: "ru", native: "Русский", english: "Russian", ready: false },
  { code: "de", native: "Deutsch", english: "German", ready: false },
  { code: "sv", native: "Svenska", english: "Swedish", ready: false },
  { code: "fr", native: "Français", english: "French", ready: false },
  { code: "pl", native: "Polski", english: "Polish", ready: false },
  { code: "es", native: "Español", english: "Spanish", ready: false },
  { code: "ar", native: "العربية", english: "Arabic", ready: false, rtl: true },
];

const DICTS: Partial<Record<LangCode, Partial<Dict>>> = { en, hi, ko };
const STORAGE_KEY = "lts_lang";
const listeners = new Set<() => void>();

function readLang(): LangCode {
  try {
    const value = localStorage.getItem(STORAGE_KEY) as LangCode | null;
    return value && DICTS[value] ? value : "en";
  } catch { return "en"; }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY) listener(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}

export function setLanguage(code: LangCode) {
  if (!DICTS[code]) return;
  try { localStorage.setItem(STORAGE_KEY, code); } catch { /* private mode */ }
  listeners.forEach((listener) => listener());
}

export type TKey = keyof Dict;
type Translate = (key: TKey, vars?: Record<string, string | number>) => string;

const I18nContext = createContext<{ lang: LangCode; t: Translate }>({ lang: "en", t: (key) => en[key] });

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Server and first paint use English; the saved language applies right after hydration.
  const lang = useSyncExternalStore(subscribe, readLang, () => "en" as LangCode);

  useEffect(() => {
    const meta = LANGUAGES.find((item) => item.code === lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = meta?.rtl ? "rtl" : "ltr";
  }, [lang]);

  const t = useCallback<Translate>((key, vars) => {
    let text = DICTS[lang]?.[key] ?? en[key];
    if (vars) for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
    return text;
  }, [lang]);

  const value = useMemo(() => ({ lang, t }), [lang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT() {
  return useContext(I18nContext);
}

/** Label for an interest name from the catalog: the translation when one exists, else the name itself. */
export function interestLabel(t: Translate, name: string): string {
  return t(`int.${name}` as TKey) ?? name;
}

/** Inline translated text for server components. */
export function T({ k, vars }: { k: TKey; vars?: Record<string, string | number> }) {
  const { t } = useT();
  return <>{t(k, vars)}</>;
}
