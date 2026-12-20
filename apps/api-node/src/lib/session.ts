/**
 * Sign-in sessions live in an httpOnly cookie, so page scripts can never read the token.
 *
 *   lts_session = signed JWT (2 hours), HttpOnly, SameSite=Lax, Path=/, Secure in production
 *
 * The website reaches the API through its own /api proxy, so the cookie is first-party.
 * Cookie-authenticated changes (POST/PUT/PATCH/DELETE) must come from an allowed origin (CSRF check).
 */
import { timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

export const SESSION_COOKIE = "lts_session";
export const SESSION_SECONDS = 2 * 60 * 60;
const secureCookies = () => process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production";

export function setSessionCookie(res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, { httpOnly: true, secure: secureCookies(), sameSite: "lax", path: "/", maxAge: SESSION_SECONDS * 1000 });
}
export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: secureCookies(), sameSite: "lax", path: "/" });
}

/** Reads one cookie from the Cookie header (no extra dependency). */
export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header || header.length > 8192) return undefined;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) {
      try { return decodeURIComponent(part.slice(index + 1).trim()); } catch { return undefined; }
    }
  }
  return undefined;
}

/** Origins allowed to make cookie-authenticated changes: WEB_ORIGIN (comma-separated). */
const allowedOrigins = () => (process.env.WEB_ORIGIN ?? "http://localhost:3000").split(",").map((value) => value.trim().replace(/\/+$/, "")).filter(Boolean);

function originOf(req: Request): string | null {
  const origin = req.get("origin");
  if (origin) return origin.replace(/\/+$/, "");
  const referer = req.get("referer");
  if (!referer) return null;
  try { return new URL(referer).origin; } catch { return null; }
}

/** CSRF protection for requests signed in with the cookie (bearer tokens can't be sent by other sites). */
export function csrfGuard(req: Request, res: Response, next: NextFunction) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || req.authVia !== "cookie") { next(); return; }
  const origin = originOf(req);
  if (origin && allowedOrigins().includes(origin)) { next(); return; }
  res.status(403).json({ message: "This request was blocked for your security. Reload the page and try again." });
}

/**
 * The visitor's IP, for rate limits only. Our website proxy sends the real visitor IP in X-Client-IP
 * together with a shared secret (PROXY_SECRET); without the secret the header is ignored.
 */
export function clientIp(req: Request): string {
  const secret = process.env.PROXY_SECRET ?? "";
  const sent = req.get("x-proxy-secret") ?? "";
  if (secret.length >= 16 && sent.length === secret.length && timingSafeEqual(Buffer.from(sent), Buffer.from(secret))) {
    const ip = (req.get("x-client-ip") ?? "").trim();
    if (/^[0-9a-fA-F:.]{3,45}$/.test(ip)) return ip;
  }
  return req.ip ?? "unknown";
}
