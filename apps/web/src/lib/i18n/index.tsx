"use client";

/**
 * Lightweight built-in translations (no outside service, no lag).
 * English is the source. Every other language covers the menus, home page, preloader and footer;
 * anything not yet translated falls back to English.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { en, type Dict } from "@/lib/i18n/en";
import { hi } from "@/lib/i18n/hi";
import { ko } from "@/lib/i18n/ko";
import { zh } from "@/lib/i18n/zh";
import { ru } from "@/lib/i18n/ru";
import { de } from "@/lib/i18n/de";
import { fr } from "@/lib/i18n/fr";
import { es } from "@/lib/i18n/es";
import { it } from "@/lib/i18n/it";
import { pl } from "@/lib/i18n/pl";
import { sv } from "@/lib/i18n/sv";
import { ja } from "@/lib/i18n/ja";
import { ar } from "@/lib/i18n/ar";
import { si } from "@/lib/i18n/si";
import { ta } from "@/lib/i18n/ta";

export type LangCode = "en" | "zh" | "hi" | "ru" | "de" | "fr" | "es" | "it" | "pl" | "sv" | "ja" | "ko" | "ar" | "si" | "ta";

export const LANGUAGES: { code: LangCode; native: string; english: string; ready: boolean; rtl?: boolean }[] = [
  { code: "en", native: "English", english: "English", ready: true },
  { code: "si", native: "සිංහල", english: "Sinhala", ready: true },
  { code: "ta", native: "தமிழ்", english: "Tamil", ready: true },
  { code: "hi", native: "हिन्दी", english: "Hindi", ready: true },
  { code: "zh", native: "中文", english: "Chinese", ready: true },
  { code: "ru", native: "Русский", english: "Russian", ready: true },
  { code: "de", native: "Deutsch", english: "German", ready: true },
  { code: "fr", native: "Français", english: "French", ready: true },
  { code: "es", native: "Español", english: "Spanish", ready: true },
  { code: "it", native: "Italiano", english: "Italian", ready: true },
  { code: "pl", native: "Polski", english: "Polish", ready: true },
  { code: "sv", native: "Svenska", english: "Swedish", ready: true },
  { code: "ja", native: "日本語", english: "Japanese", ready: true },
  { code: "ko", native: "한국어", english: "Korean", ready: true },
  { code: "ar", native: "العربية", english: "Arabic", ready: true, rtl: true },
];

const DICTS: Partial<Record<LangCode, Partial<Dict>>> = { en, hi, ko, zh, ru, de, fr, es, it, pl, sv, ja, ar, si, ta };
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

/**
 * `overrides` is the English wording the admin changed in admin → Website text. It replaces the built-in
 * English; other languages keep their own translation and fall back to it.
 */
export function LanguageProvider({ children, overrides }: { children: ReactNode; overrides?: Record<string, string> }) {
  // Server and first paint use English; the saved language applies right after hydration.
  const lang = useSyncExternalStore(subscribe, readLang, () => "en" as LangCode);

  useEffect(() => {
    const meta = LANGUAGES.find((item) => item.code === lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = meta?.rtl ? "rtl" : "ltr";
  }, [lang]);

  const t = useCallback<Translate>((key, vars) => {
    const edited = overrides?.[key];
    let text = (lang === "en" ? edited : DICTS[lang]?.[key]) ?? edited ?? en[key];
    if (vars) for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
    return text;
  }, [lang, overrides]);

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
