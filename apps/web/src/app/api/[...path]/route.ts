/**
 * The website's own /api: every browser call to the API goes through here, so the sign-in cookie
 * (httpOnly, Secure) stays first-party and is never readable by page scripts.
 *
 * Forwards the method, body, cookies and the headers the API needs; passes the visitor's IP with a
 * shared secret (PROXY_SECRET) so rate limits work per visitor. Nothing is cached.
 */
import type { NextRequest } from "next/server";

const API = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5158").replace(/\/+$/, "");
const FORWARD = ["content-type", "cookie", "authorization", "origin", "referer", "user-agent", "accept", "accept-language", "x-guest-key", "x-draft-key"];
const RETURN = ["content-type", "content-disposition", "cache-control", "retry-after", "location", "x-robots-tag"];
const MAX_BODY = 8 * 1024 * 1024;

async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (!path?.length || path.some((part) => part === ".." || part.includes("\\"))) return Response.json({ message: "Not found." }, { status: 404 });
  const joined = path.join("/");
  // Avoid 401 console errors on every public page load when no session cookie exists.
  if (request.method === "GET" && joined === "auth/me" && !(request.headers.get("cookie") || "").includes("lts_session=")) {
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  }
  const url = `${API}/api/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;

  const headers = new Headers();
  for (const name of FORWARD) { const value = request.headers.get(name); if (value) headers.set(name, value); }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "";
  if (ip && process.env.PROXY_SECRET) { headers.set("x-client-ip", ip); headers.set("x-proxy-secret", process.env.PROXY_SECRET); }

  const hasBody = !["GET", "HEAD"].includes(request.method);
  if (hasBody && Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return Response.json({ message: "That upload is too large." }, { status: 413 });
  let response: Response;
  try {
    response = await fetch(url, {
      method: request.method, headers, cache: "no-store", redirect: "manual",
      body: hasBody ? await request.arrayBuffer() : undefined,
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    return Response.json({ message: "Our service is briefly unavailable. Please try again in a moment." }, { status: 503, headers: { "Retry-After": "30" } });
  }

  const out = new Headers();
  for (const name of RETURN) { const value = response.headers.get(name); if (value) out.set(name, value); }
  for (const cookie of response.headers.getSetCookie()) out.append("set-cookie", cookie);
  if (!out.has("cache-control")) out.set("cache-control", "no-store");
  if (request.method === "GET" && joined === "auth/me" && response.status === 401) {
    return new Response(null, { status: 204, headers: out });
  }
  // Older backend deployments may not expose /catalog/interests or /catalog/partners yet; match client [] fallback without 404 console noise.
  if (request.method === "GET" && response.status === 404 && (joined === "catalog/interests" || joined === "catalog/partners")) {
    return Response.json([], { status: 200, headers: { "cache-control": "no-store" } });
  }
  return new Response(response.body, { status: response.status, headers: out });
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
