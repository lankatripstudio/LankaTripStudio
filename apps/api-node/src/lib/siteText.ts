/**
 * Website text edited in admin → Website text. Stored as one JSON object (text key → new wording) in
 * app_settings. Keys the website does not know are simply ignored by the website.
 */
import { z } from "zod";
import { db } from "../db";

const KEY = "site.text";
export const TEXT_KEY = /^[A-Za-z0-9 .&_-]{1,80}$/;

export const siteTextInput = z.record(z.string().regex(TEXT_KEY, "Unknown text key."), z.string().max(4000, "Keep each text under 4,000 characters."))
  .refine((value) => Object.keys(value).length <= 600, "Too many texts in one save.");

let cache: { at: number; value: Record<string, string> } | null = null;

export async function readSiteText(): Promise<Record<string, string>> {
  if (cache && Date.now() - cache.at < 30_000) return cache.value;
  const row = await db.appSetting.findUnique({ where: { key: KEY } });
  let value: Record<string, string> = {};
  try {
    const parsed = row?.value ? JSON.parse(row.value) : {};
    const checked = siteTextInput.safeParse(parsed);
    value = checked.success ? checked.data : {};
  } catch { value = {}; }
  cache = { at: Date.now(), value };
  return value;
}

/** Saves the full set of edited texts. Empty values are dropped (the website then uses its default). */
export async function writeSiteText(input: Record<string, string>) {
  const clean = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v !== ""));
  const value = JSON.stringify(clean);
  await db.appSetting.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } });
  cache = null;
  return clean;
}
