import type { PaceType } from "@/types/travel";
import { SRI_LANKA_PLACES } from "@/lib/sriLankaLocations";

/** Same-origin: browser calls go through the website's /api proxy (and /uploads), so the sign-in cookie is sent. */
export const API_BASE = "";

export const PACES: { id: PaceType; label: string; line: string; detail: string }[] = [
  { id: "Relaxed", label: "Relaxed", line: "Fewer places, longer stays",
    detail: "Each place gets its full recommended days (two in Galle, for example) and two sights a day." },
  { id: "Moderate", label: "Moderate", line: "A balanced rhythm",
    detail: "Recommended days per place, three sights a day and scenic transfers." },
  { id: "Fast", label: "Packed", line: "More places, early starts",
    detail: "The shortest worthwhile stays so more of the island fits, up to four sights a day." },
];

export const TIERS = [
  { id: "Budget", label: "Budget", line: "Guesthouses and simple stays" },
  { id: "Medium", label: "Comfort", line: "3–4 star hotels with character" },
  { id: "Luxury", label: "Luxury", line: "5-star resorts and villas" },
] as const;

export const INTERESTS = [
  { id: "History & Culture" },
  { id: "Nature & Scenery" },
  { id: "Beach & Relaxation" },
  { id: "Wildlife" },
  { id: "Adventure" },
  { id: "Food" },
] as const;

/** Optimised local photo (WebP). Hero photos have 640/1280/1920 widths, others 480/960. */
export function photo(name: string, width: 480 | 640 | 960 | 1280 | 1920 = 960): string {
  return `/images/opt/${name}-${width}.webp`;
}

/** srcSet for a local hero photo so phones download the small version. */
/** Transparent traveller cut-out for the home hero. If it fails to load, the hero falls back to a round photo. */
export const HERO_CUTOUT = "/images/opt/hero-traveller-1000.webp";
export const HERO_CUTOUT_SRCSET = "/images/opt/hero-traveller-560.webp 560w, /images/opt/hero-traveller-1000.webp 1000w";

export function heroSrcSet(name: string): string {
  return `${photo(name, 640)} 640w, ${photo(name, 1280)} 1280w, ${photo(name, 1920)} 1920w`;
}


/** Built-in photos that have optimised WebP copies (largest width available). */
const OPTIMISED: Record<string, 480 | 960> = {
  coast: 480, colombo: 960, dabulla: 480, ella: 960, galle: 960, kandy: 480, mirissa: 480, negombo: 960,
  nuwara_eliya: 960, sigiriya: 480, trincomalee: 480, yala: 960,
};
const HERO_PHOTOS = new Set(["hero-ella", "hero-galle", "hero-kandy", "hero-mirissa", "hero-resort", "hero-sigiriya"]);

/**
 * The photo saved for a destination in the admin console. Uploads and links are used as they are;
 * built-in /images/ photos are swapped for their optimised versions. No photo → "" (the page shows a placeholder).
 */
export function cityImage(_name: string, apiImage?: string | null): string {
  if (!apiImage) return "";
  const local = apiImage.match(/^\/images\/([\w-]+)\.(?:jpe?g|png|webp)$/i)?.[1];
  if (local && OPTIMISED[local]) return photo(local, OPTIMISED[local]);
  if (local && HERO_PHOTOS.has(local)) return photo(local, 1280);
  return apiImage;
}

export const FEATURED_FALLBACK = ["ella", "mirissa", "sigiriya", "kandy", "galle", "yala"].map((key) => {
  const place = SRI_LANKA_PLACES[key];
  return { name: place.name, region: place.region, image: cityImage(place.name, place.imageUrl), line: place.tagline };
});

export function slugify(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function money(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return "";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

export const CONTACT = {
  email: "Info@lankatripstudio.com",
  phone: "+94721980060",
  whatsappNote: "WhatsApp number coming soon",
  address: "Colombo, Sri Lanka",
};
