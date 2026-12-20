/**
 * Runs before admin pages load: no valid admin session cookie → straight to the admin sign-in page,
 * so admin screens are never even sent to signed-out visitors. (The API checks every admin request
 * again, with the live role from the database.)
 *
 * With JWT_SECRET set on the website server, the cookie's signature, expiry and Admin role are checked
 * here directly. Without it, the API is asked (/api/auth/me) — either way a forged cookie never gets in.
 */
import { NextResponse, type NextRequest } from "next/server";

const COOKIE = "lts_session";
const API = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5158").replace(/\/+$/, "");
const ROLE_CLAIM = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

const fromBase64Url = (value: string) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=")), (c) => c.charCodeAt(0));

async function isAdminToken(token: string): Promise<boolean> {
  const parts = token.split(".");
  if (parts.length !== 3 || token.length > 4096) return false;
  let payload: { exp?: number; role?: string | string[]; [ROLE_CLAIM]?: string | string[] };
  try { payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1]))); } catch { return false; }
  if (typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) return false;
  const roles = [payload.role ?? payload[ROLE_CLAIM] ?? []].flat();
  if (!roles.includes("Admin")) return false;
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    try {
      const response = await fetch(`${API}/api/auth/me`, { headers: { cookie: `${COOKIE}=${token}` }, cache: "no-store", signal: AbortSignal.timeout(5000) });
      if (!response.ok) return false;
      const me = await response.json() as { roles?: string[] };
      return Boolean(me.roles?.includes("Admin"));
    } catch { return false; }
  }
  try {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    return await crypto.subtle.verify("HMAC", key, fromBase64Url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  } catch { return false; }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return NextResponse.next();
  const token = request.cookies.get(COOKIE)?.value;
  if (token && await isAdminToken(token)) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  const login = new URL("/admin/login", request.url);
  return NextResponse.redirect(login, { status: 307 });
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
