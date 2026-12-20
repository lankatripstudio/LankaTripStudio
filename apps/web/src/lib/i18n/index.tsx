"use client";

/**
 * Lightweight built-in translations (no outside service, no lag).
 * English is the source. Every other language covers the menus, home page, preloader and footer;
 * anything not yet translated falls back to English.
 */
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { en, type Dict } from "@/lib/i18n/en";
import { enPages, type PagesDict } from "@/lib/i18n/pages/en";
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

/** English for every key: the shared menus/home text plus the page text. */
const EN_ALL = { ...en, ...enPages };
export type TKey = keyof Dict | keyof PagesDict;

/**
 * Page text for the other languages is larger, so each language's file is only downloaded when it is chosen.
 * Until it arrives (a moment), pages show English.
 */
type PagesModule = { default: Partial<PagesDict> };
const PAGE_LOADERS: Partial<Record<LangCode, () => Promise<PagesModule>>> = {
  si: () => import("@/lib/i18n/pages/si"), ta: () => import("@/lib/i18n/pages/ta"), hi: () => import("@/lib/i18n/pages/hi"),
  zh: () => import("@/lib/i18n/pages/zh"), ru: () => import("@/lib/i18n/pages/ru"), de: () => import("@/lib/i18n/pages/de"),
  fr: () => import("@/lib/i18n/pages/fr"), es: () => import("@/lib/i18n/pages/es"), it: () => import("@/lib/i18n/pages/it"),
  pl: () => import("@/lib/i18n/pages/pl"), sv: () => import("@/lib/i18n/pages/sv"), ja: () => import("@/lib/i18n/pages/ja"),
  ko: () => import("@/lib/i18n/pages/ko"), ar: () => import("@/lib/i18n/pages/ar"),
};
const loadedPages: Partial<Record<LangCode, Partial<PagesDict>>> = {};
type Translate = (key: TKey, vars?: Record<string, string | number>) => string;

type I18nValue = { lang: LangCode; t: Translate; ready: boolean };
const englishT: Translate = (key, vars) => fill(EN_ALL[key], vars);
const I18nContext = createContext<I18nValue & { english: I18nValue }>({ lang: "en", t: englishT, ready: true, english: { lang: "en", t: englishT, ready: true } });
function fill(text: string, vars?: Record<string, string | number>) {
  let out = text;
  if (vars) for (const [name, value] of Object.entries(vars)) out = out.replaceAll(`{${name}}`, String(value));
  return out;
}

/**
 * `overrides` is the English wording the admin changed in admin → Website text. It replaces the built-in
 * English; other languages keep their own translation and fall back to it.
 */
export function LanguageProvider({ children, overrides }: { children: ReactNode; overrides?: Record<string, string> }) {
  // Server and first paint use English; the saved language applies right after hydration.
  const lang = useSyncExternalStore(subscribe, readLang, () => "en" as LangCode);

  const [pages, setPages] = useState<{ lang: LangCode; dict: Partial<PagesDict> } | null>(null);
  useEffect(() => {
    const cached = loadedPages[lang];
    const loader = PAGE_LOADERS[lang];
    if (cached || !loader) return;
    let live = true;
    loader().then((module) => { loadedPages[lang] = module.default; if (live) setPages({ lang, dict: module.default }); }).catch(() => { /* stays English */ });
    return () => { live = false; };
  }, [lang]);
  const pageDict = loadedPages[lang] ?? (pages?.lang === lang ? pages.dict : undefined);

  useEffect(() => {
    const meta = LANGUAGES.find((item) => item.code === lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = meta?.rtl ? "rtl" : "ltr";
  }, [lang]);

  const t = useCallback<Translate>((key, vars) => {
    const edited = overrides?.[key];
    const own = lang === "en" ? undefined : (DICTS[lang] as Record<string, string> | undefined)?.[key] ?? (pageDict as Record<string, string> | undefined)?.[key];
    // About page text the admin wrote applies to every language (like hotel or destination details).
    const everywhere = edited !== undefined && key.startsWith("about.");
    let text: string = everywhere ? edited : (lang === "en" ? edited : own) ?? edited ?? EN_ALL[key];
    if (vars) for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
    return text;
  }, [lang, overrides, pageDict]);

  // The English the server rendered (with the admin's wording), used while a component hydrates.
  const english = useMemo<I18nValue>(() => ({ lang: "en", ready: true, t: (key, vars) => fill(overrides?.[key] ?? EN_ALL[key], vars) }), [overrides]);
  // Ready once this language's page text has arrived (English is always ready).
  const ready = lang === "en" || !PAGE_LOADERS[lang] || Boolean(pageDict);
  const value = useMemo(() => ({ lang, t, ready, english }), [lang, t, ready, english]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

const noSubscribe = () => () => {};

/**
 * Translation for a component. While a component is hydrating it renders English, exactly like the
 * server HTML, then switches to the visitor's language straight after. This keeps parts of the page that
 * stream in later (inside Suspense) from mismatching the server HTML.
 */
export function useT(): I18nValue {
  const value = useContext(I18nContext);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  return hydrated ? value : value.english;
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

/**
 * Translated text with light markup: **bold** becomes <strong>, and {name} is replaced by the matching
 * node (for example a link or the contact email), so each language can put them where its grammar needs.
 */
export function TRich({ k, nodes }: { k: TKey; nodes?: Record<string, ReactNode> }) {
  const { t } = useT();
  const parts = t(k).split(/(\*\*[^*]+\*\*|\{\w+\})/g);
  return <>{parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    if (name && nodes && name in nodes) return <Fragment key={index}>{nodes[name]}</Fragment>;
    return part ? <Fragment key={index}>{part}</Fragment> : null;
  })}</>;
}

/** Guest-score word (Superb, Excellent…) in the chosen language. */
export function scoreLabel(t: Translate, score: number): string {
  return t(score >= 9 ? "score.superb" : score >= 8.5 ? "score.excellent" : score >= 8 ? "score.veryGood" : score >= 7 ? "score.good" : "score.reviewed");
}

/** Locale used to write dates and numbers for each language. */
export function dateLocale(lang: LangCode): string {
  return lang === "en" ? "en-GB" : lang === "zh" ? "zh-CN" : lang === "si" ? "si-LK" : lang === "ta" ? "ta-LK" : lang;
}

const HOTEL_TIERS: Record<string, TKey> = { Luxury: "tierh.luxury", Boutique: "tierh.boutique", "Mid-range": "tierh.mid", Budget: "tierh.budget" };
/** Hotel style (Luxury, Boutique…) in the chosen language; any other wording shows as entered. */
export function tierLabel(t: Translate, tier: string): string {
  return HOTEL_TIERS[tier] ? t(HOTEL_TIERS[tier]) : tier;
}

const PACE_KEYS: Record<string, TKey> = { Relaxed: "pace.relaxed", Moderate: "pace.moderate", Fast: "pace.packed" };
/** Pace name (Relaxed, Moderate, Packed) in the chosen language. */
export function paceLabel(t: Translate, pace: string): string {
  return PACE_KEYS[pace] ? t(PACE_KEYS[pace]) : pace;
}
