/** Helpers shared by the travel pages (safe for client and server). */
const API_PUBLIC = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5158").replace(/\/+$/, "");

export type PartnerKey = "booking" | "agoda" | "getyourguide" | "website";
export const PARTNER_LABEL: Record<PartnerKey, string> = {
  booking: "Booking.com", agoda: "Agoda", getyourguide: "GetYourGuide", website: "Official website",
};

/** Booking buttons point here. The server adds our commission link only when the visitor clicks. */
export function goHref(type: "hotel" | "activity", slug: string, partner: PartnerKey, from?: string) {
  const query = from ? `?from=${encodeURIComponent(from)}` : "";
  return `/go/${type}/${slug}/${partner}${query}`;
}
/** Every outgoing partner link: new tab, no referrer leaks of window.opener, marked as sponsored for search engines. */
export const PARTNER_LINK_PROPS = { target: "_blank", rel: "sponsored nofollow noopener" } as const;

const OPT: Record<string, { sm: string; lg: string }> = {
  coast: { sm: "coast-480", lg: "coast-480" }, colombo: { sm: "colombo-480", lg: "colombo-960" }, dabulla: { sm: "dabulla-480", lg: "dabulla-480" },
  ella: { sm: "ella-480", lg: "ella-960" }, galle: { sm: "galle-480", lg: "galle-960" }, kandy: { sm: "kandy-480", lg: "kandy-480" },
  mirissa: { sm: "mirissa-480", lg: "mirissa-480" }, negombo: { sm: "negombo-480", lg: "negombo-960" },
  nuwara_eliya: { sm: "nuwara_eliya-480", lg: "nuwara_eliya-960" }, sigiriya: { sm: "sigiriya-480", lg: "sigiriya-480" },
  trincomalee: { sm: "trincomalee-480", lg: "trincomalee-480" }, yala: { sm: "yala-480", lg: "yala-960" },
};
const HERO = new Set(["hero-ella", "hero-galle", "hero-kandy", "hero-mirissa", "hero-resort", "hero-sigiriya"]);

/** A photo link ready for <img>: uploads come from the API, built-in photos use their optimised copies. */
const UNSPLASH = /^https:\/\/images\.unsplash\.com\/photo-[\w-]+$/;
const WIDTH = { sm: 900, md: 1400, lg: 2200 } as const;

export function photo(src: string | null | undefined, size: "sm" | "md" | "lg" = "sm"): string {
  if (!src) return "";
  // Unsplash serves any size from the same photo: ask for just what the layout needs, in a modern format.
  const hash = src.indexOf("#");
  if (hash >= 0) src = src.slice(0, hash);
  if (UNSPLASH.test(src)) return `${src}?auto=format&fit=crop&w=${WIDTH[size]}&q=80`;
  // Hotel photos from Google Maps, served through our API (which keeps the Google key private).
  if (src.startsWith("/api/travel/hotel-photo/")) return `${API_PUBLIC}${src}?w=${WIDTH[size]}`;
  if (src.startsWith("/uploads/")) return `${API_PUBLIC}${src}`;
  const local = src.match(/^\/images\/([\w-]+)\.(?:jpe?g|png|webp)$/i)?.[1];
  if (local && HERO.has(local)) return `/images/opt/${local}-${size === "sm" ? 640 : 1920}.webp`;
  if (local && OPT[local]) return `/images/opt/${OPT[local][size === "sm" ? "sm" : "lg"]}.webp`;
  return src;
}

/**
 * Who took a free-licence photo. Commons links carry it in the URL fragment
 * (`#credit=Author · CC BY 2.0`), which browsers never send with the image request.
 */
export function photoCredit(src: string | null | undefined): string {
  if (!src) return "";
  const hash = src.indexOf("#credit=");
  if (hash >= 0) {
    try { return decodeURIComponent(src.slice(hash + 8)); } catch { return ""; }
  }
  if (src.includes("commons.wikimedia.org")) return "Wikimedia Commons";
  return "";
}

export function scoreWord(score: number) {
  return score >= 9 ? "Superb" : score >= 8.5 ? "Excellent" : score >= 8 ? "Very good" : score >= 7 ? "Good" : "Reviewed";
}
export const compact = (value: number) => new Intl.NumberFormat("en", { notation: value >= 10_000 ? "compact" : "standard" }).format(value);
export const usd = (value: number) => `US$${value % 1 === 0 ? value : value.toFixed(2)}`;
export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The planner page, opened with this place (and interest) already chosen. */
export function planHref(places: string[], interest?: string) {
  const query = new URLSearchParams();
  if (places.length) query.set("cities", places.join(","));
  if (interest) query.set("interests", interest);
  return `/plan?${query.toString()}`;
}

/** "Why we picked it" without sentences that only repeat the guest score (that is shown separately). */
export function pickedBecause(text: string | null | undefined): string {
  return (text ?? "").split(/(?<=\.)\s+/).filter((s) => s.trim() && !/^(Rated [\d.]+\/10 by [\d,]+ guests|(Booking\.com|Agoda) (guest )?score [\d.]+(\/10)?( from [\d,]+( reviews?)?)?)\.?$/i.test(s.trim())).join(" ").trim();
}

/** Responsive candidates for an <img srcset> (Unsplash photos only; other links return ""). */
export function photoSrcSet(src: string | null | undefined): string {
  if (!src || !UNSPLASH.test(src)) return "";
  return [640, 960, 1400, 2000, 2800].map((w) => `${src}?auto=format&fit=crop&w=${w}&q=80 ${w}w`).join(", ");
}
export const isUnsplash = (src: string | null | undefined) => Boolean(src && UNSPLASH.test(src));
