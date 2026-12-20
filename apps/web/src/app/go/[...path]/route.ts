/**
 * Booking buttons land here: /go/{hotel|activity}/{slug}/{partner}
 *
 * The API looks up the link stored for that item (never a link from the visitor, so this is not an
 * open redirect), adds our commission tracking, logs the click without personal data, and we send
 * the visitor on with a redirect. The tracking values are never part of any page.
 */
import { NextResponse, type NextRequest } from "next/server";

const API = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5158").replace(/\/+$/, "");
const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;
const LIMIT = Number(process.env.GO_RATE_LIMIT_PER_MIN) || 40;
const ALLOWED: Record<string, string[]> = { hotel: ["booking", "agoda", "website"], activity: ["getyourguide"] };

// Per-visitor limit, in memory only.
const hits = new Map<string, { count: number; reset: number }>();
function limited(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) for (const [key, value] of hits) if (value.reset < now) hits.delete(key);
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) { hits.set(ip, { count: 1, reset: now + 60_000 }); return false; }
  return ++entry.count > LIMIT;
}

/** Sends the visitor back to the page with a short code, shown there as a pop-up message. */
function backTo(url: URL, notice: "unavailable" | "busy" | "check") {
  url.searchParams.set("notice", notice);
  return url;
}
const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "strict-origin-when-cross-origin" };

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const [type, slug, partner] = path ?? [];
  const back = new URL(type === "activity" ? "/activities" : type === "hotel" ? "/hotels" : "/", request.url);
  if (path?.length !== 3 || !ALLOWED[type]?.includes(partner) || !SLUG.test(slug)) return NextResponse.redirect(backTo(back, "unavailable"), { status: 303, headers });

  const itemPage = new URL(`/${type === "activity" ? "activities" : "hotels"}/${slug}`, request.url);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  if (limited(ip)) return NextResponse.redirect(backTo(itemPage, "busy"), { status: 303, headers: { ...headers, "Retry-After": "60" } });

  const from = request.nextUrl.searchParams.get("from") ?? "";
  const query = /^\/[a-z0-9\-/]{0,150}$/i.test(from) ? `?from=${encodeURIComponent(from)}` : "";
  try {
    const response = await fetch(`${API}/api/go/${type}/${slug}/${partner}${query}`, {
      cache: "no-store",
      headers: { Accept: "application/json", "User-Agent": request.headers.get("user-agent") ?? "" },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return NextResponse.redirect(backTo(itemPage, "unavailable"), { status: 303, headers });
    const { url } = await response.json() as { url?: string };
    const target = url ? new URL(url) : null;
    if (!target || target.protocol !== "https:") return NextResponse.redirect(backTo(itemPage, "unavailable"), { status: 303, headers });
    return NextResponse.redirect(target, { status: 302, headers });
  } catch {
    return NextResponse.redirect(backTo(itemPage, "unavailable"), { status: 303, headers });
  }
}
