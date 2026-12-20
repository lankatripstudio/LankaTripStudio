/**
 * Car rental buttons land here: /go/car?car={slug} (or destination={slug} for every car near a destination).
 * Dates are optional (pickup=2027-01-10T10:00&dropoff=2027-01-13T10:00); without them the API uses a week
 * from today for three days, and the visitor sets their own dates on Booking.com.
 *
 * Only a page address and dates are accepted (never a link), so this cannot be used as an open
 * redirect. The API checks them again, builds the Booking.com car link with our tracking, logs the
 * click without personal data, and we redirect. Tracking values are never part of a page.
 */
import { NextResponse, type NextRequest } from "next/server";

const API = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5158").replace(/\/+$/, "");
const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const PAGE = /^\/[a-z0-9\-/]{0,150}$/i;
const LIMIT = Number(process.env.GO_RATE_LIMIT_PER_MIN) || 40;
const ALLOWED_HOSTS = ["cars.booking.com", "www.anrdoezrs.net", "www.jdoqocy.com", "www.kqzyfj.com", "www.tkqlhce.com", "www.dpbolvw.net"];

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

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const car = (params.get("car") ?? "").toLowerCase();
  const destination = (params.get("destination") ?? "").toLowerCase();
  const pickup = params.get("pickup") ?? "";
  const dropoff = params.get("dropoff") ?? "";
  const fromPage = params.get("from_page") ?? "";
  const back = new URL(SLUG.test(destination) ? `/car-rental?destination=${destination}` : "/car-rental", request.url);
  const datesOk = (!pickup && !dropoff) || (DATE_TIME.test(pickup) && DATE_TIME.test(dropoff));
  if ((!SLUG.test(car) && !SLUG.test(destination)) || !datesOk) return NextResponse.redirect(backTo(back, "check"), { status: 303, headers });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  if (limited(ip)) return NextResponse.redirect(backTo(back, "busy"), { status: 303, headers: { ...headers, "Retry-After": "60" } });

  const query = new URLSearchParams(pickup ? { pickup, dropoff } : {});
  if (SLUG.test(car)) query.set("car", car); else query.set("destination", destination);
  if (PAGE.test(fromPage)) query.set("from_page", fromPage);
  try {
    const response = await fetch(`${API}/api/go/car?${query}`, {
      cache: "no-store",
      headers: { Accept: "application/json", "User-Agent": request.headers.get("user-agent") ?? "" },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return NextResponse.redirect(backTo(back, "unavailable"), { status: 303, headers });
    const { url } = await response.json() as { url?: string };
    const target = url ? new URL(url) : null;
    if (!target || target.protocol !== "https:" || !ALLOWED_HOSTS.includes(target.hostname)) return NextResponse.redirect(backTo(back, "unavailable"), { status: 303, headers });
    return NextResponse.redirect(target, { status: 302, headers });
  } catch {
    return NextResponse.redirect(backTo(back, "unavailable"), { status: 303, headers });
  }
}
