/**
 * Affiliate (CJ) links.
 *
 * Partner links are stored as the plain partner page (for example a Booking.com hotel page).
 * The commission link is only built on the server, at the moment a visitor clicks a booking
 * button (see routes/go.routes.ts). Pages never contain the PID or AID.
 *
 * Tracking values (PID, AIDs) live in the database (admin → Affiliate settings) or in .env
 * (CJ_PID, CJ_AID_BOOKING, CJ_AID_AGODA, CJ_AID_GETYOURGUIDE, CJ_AID_MYTRIP). They are never in the code.
 */
import { db } from "../db";

export type PartnerKey = "booking" | "agoda" | "getyourguide" | "mytrip";

export interface PartnerInfo { key: PartnerKey; name: string; domain: string; advertiserId: string; kind: "hotel" | "activity" | "flight" }

/** Advertiser IDs come from the CJ programme list. They are public numbers, not secrets. */
export const PARTNERS: Record<PartnerKey, PartnerInfo> = {
  booking: { key: "booking", name: "Booking.com", domain: "booking.com", advertiserId: "7854081", kind: "hotel" },
  agoda: { key: "agoda", name: "Agoda", domain: "agoda.com", advertiserId: "7538034", kind: "hotel" },
  getyourguide: { key: "getyourguide", name: "GetYourGuide", domain: "getyourguide.com", advertiserId: "5566445", kind: "activity" },
  mytrip: { key: "mytrip", name: "Mytrip", domain: "mytrip.com", advertiserId: "7122258", kind: "flight" },
};
export const PARTNER_KEYS = Object.keys(PARTNERS) as PartnerKey[];
export const isPartnerKey = (value: string): value is PartnerKey => (PARTNER_KEYS as string[]).includes(value);

const DEFAULT_CLICK_DOMAIN = "www.anrdoezrs.net";
const CJ_CLICK_DOMAINS = ["www.anrdoezrs.net", "www.jdoqocy.com", "www.tkqlhce.com", "www.dpbolvw.net", "www.kqzyfj.com"];
const NUMBER = /^\d{4,12}$/;

function parseUrl(value: string): URL | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch { return null; }
}

/**
 * A pasted CJ link (https://www.anrdoezrs.net/click-PID-AID?url=…) is unwrapped to the partner page inside it,
 * so admins can paste either a partner page or a link from CJ's link generator.
 */
export function unwrapCjLink(value: string): string {
  const url = parseUrl(value);
  if (!url) return value.trim();
  const host = url.hostname.toLowerCase();
  const isCj = CJ_CLICK_DOMAINS.includes(host) || CJ_CLICK_DOMAINS.includes(`www.${host}`);
  if (!isCj || !/^\/(click|links)-/i.test(url.pathname)) return value.trim();
  const inner = url.searchParams.get("url");
  return inner && parseUrl(inner) ? inner.trim() : value.trim();
}

/** Which partner a link belongs to, or null. Only the partner's own domain (or a subdomain) counts. */
export function detectPartner(value: string): PartnerKey | null {
  const url = parseUrl(unwrapCjLink(value));
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  for (const partner of Object.values(PARTNERS)) {
    if (host === partner.domain || host.endsWith(`.${partner.domain}`)) return partner.key;
  }
  return null;
}

/**
 * The clean partner page: https, no query string, no #fragment.
 * Pasted links often carry someone else's affiliate or session values (aid=, label=, cid=, partner_id=, utm_…);
 * removing every parameter makes sure the only tracking added is ours.
 */
export function cleanPartnerUrl(value: string): string | null {
  const page = unwrapCjLink(value);
  const url = parseUrl(page);
  const partner = detectPartner(page);
  if (!url || !partner) return null;
  url.protocol = "https:";
  // Mobile and secure hosts (m.booking.com, secure.booking.com …) become the main site, so one hotel has one link.
  url.hostname = `www.${PARTNERS[partner].domain}`;
  url.port = "";
  // Booking.com: /hotel/lk/name.en-gb.html → /hotel/lk/name.html (Booking shows each visitor their own language).
  if (partner === "booking") url.pathname = url.pathname.replace(/\.[a-z]{2}(?:-[a-z]{2,4})?\.html$/i, ".html");
  url.search = "";
  url.hash = "";
  url.username = "";
  url.password = "";
  return url.toString();
}

/** Turns a partner page into a short label for the SID: no personal data, only the item. */
export function sidFor(itemType: "hotel" | "activity" | "preview", slug: string): string {
  return `lts-${itemType === "activity" ? "act" : itemType === "hotel" ? "htl" : "prv"}-${slug}`.replace(/[^a-z0-9-]/gi, "").slice(0, 60);
}

export interface TrackingConfig {
  pid: string; clickDomain: string; aids: Partial<Record<PartnerKey, { aid: string; enabled: boolean }>>;
  /** CJ's page-impression tag (am.js) on public pages. On unless an admin switches it off. */
  impressions: boolean;
}

let cache: { at: number; config: TrackingConfig } | null = null;
export function clearTrackingCache() { cache = null; }

export async function trackingConfig(): Promise<TrackingConfig> {
  if (cache && Date.now() - cache.at < 30_000) return cache.config;
  const [settings, programs] = await Promise.all([
    db.appSetting.findMany({ where: { key: { in: ["cj.pid", "cj.clickDomain", "cj.impressions"] } } }),
    db.affiliateProgram.findMany(),
  ]);
  const setting = (key: string) => settings.find((row) => row.key === key)?.value.trim() ?? "";
  const pid = setting("cj.pid") || (process.env.CJ_PID ?? "").trim();
  const domain = setting("cj.clickDomain") || (process.env.CJ_CLICK_DOMAIN ?? "").trim();
  const aids: TrackingConfig["aids"] = {};
  for (const key of PARTNER_KEYS) {
    const row = programs.find((program) => program.partnerKey === key);
    const aid = row?.aid.trim() || (process.env[`CJ_AID_${key.toUpperCase()}`] ?? "").trim();
    aids[key] = { aid, enabled: row ? row.enabled : true };
  }
  const impressions = setting("cj.impressions") !== "off";
  const config = { pid, clickDomain: CJ_CLICK_DOMAINS.includes(domain) ? domain : DEFAULT_CLICK_DOMAIN, aids, impressions };
  cache = { at: Date.now(), config };
  return config;
}

export interface CommissionLink { partner: PartnerKey; cleanUrl: string; url: string; tracked: boolean; missing: string[] }

/** Builds the link a visitor is sent to. Falls back to the plain partner page when tracking is not set up. */
export async function commissionLink(rawUrl: string, sid: string, expected?: PartnerKey): Promise<CommissionLink | null> {
  const partner = detectPartner(rawUrl);
  const cleanUrl = cleanPartnerUrl(rawUrl);
  if (!partner || !cleanUrl || (expected && partner !== expected)) return null;
  const config = await trackingConfig();
  const program = config.aids[partner];
  const missing: string[] = [];
  if (!NUMBER.test(config.pid)) missing.push("PID");
  if (!program?.aid || !NUMBER.test(program.aid)) missing.push(`${PARTNERS[partner].name} AID`);
  if (program && !program.enabled) missing.push(`${PARTNERS[partner].name} tracking is switched off`);
  if (missing.length) return { partner, cleanUrl, url: cleanUrl, tracked: false, missing };
  const url = `https://${config.clickDomain}/click-${config.pid}-${program!.aid}?url=${encodeURIComponent(cleanUrl)}&sid=${encodeURIComponent(sid)}`;
  return { partner, cleanUrl, url, tracked: true, missing };
}

const titleCase = (value: string) => value.replace(/\b([a-z])/g, (letter) => letter.toUpperCase())
  .replace(/\b(And|Of|The|With|To|In|By|At|For|Or)\b/g, (word, _w, index: number) => index === 0 ? word : word.toLowerCase());

/**
 * Reads what a partner link itself says (its address only; nothing is downloaded from the partner).
 * Used to pre-fill the admin form after pasting a link.
 */
export function suggestFromUrl(rawUrl: string): { partner: PartnerKey | null; name: string; place: string; tourId: string } {
  const partner = detectPartner(rawUrl);
  const url = parseUrl(unwrapCjLink(rawUrl));
  const out = { partner, name: "", place: "", tourId: "" };
  if (!partner || !url) return out;
  const parts = url.pathname.split("/").filter(Boolean).map((part) => decodeURIComponent(part));
  if (partner === "booking") {
    const index = parts.indexOf("hotel");
    const slug = index >= 0 ? parts[index + 2] ?? "" : "";
    out.name = titleCase(slug.replace(/\.[a-z-]+\.html$|\.html$/i, "").replace(/[-_]+/g, " ").trim());
  } else if (partner === "agoda") {
    const index = parts.indexOf("hotel");
    const slug = index > 0 ? parts[index - 1] : "";
    out.name = titleCase(slug.replace(/[-_]+/g, " ").replace(/\s+h\d+$/i, "").trim());
    const city = parts[parts.length - 1] ?? "";
    out.place = titleCase(city.replace(/\.html$/i, "").replace(/-[a-z]{2}$/i, "").replace(/-/g, " ").trim());
  } else if (partner === "getyourguide") {
    const tour = parts.find((part) => /-t\d+$/.test(part)) ?? "";
    out.tourId = tour.match(/-t(\d+)$/)?.[1] ?? "";
    const title = tour.replace(/-t\d+$/, "").replace(/-/g, " ").trim();
    out.name = title ? title[0].toUpperCase() + title.slice(1) : "";
    out.place = titleCase((parts[0] ?? "").replace(/-l\d+$/, "").replace(/-sri-lanka$/, "").replace(/-/g, " ").trim());
  }
  return out;
}
