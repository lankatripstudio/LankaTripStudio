import { pbkdf2Sync, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { db } from "../db";

import { createHash } from "node:crypto";
import { SESSION_COOKIE, readCookie } from "../lib/session";

export interface AuthUser { id: string; email: string; roles: string[] }
declare global { namespace Express { interface Request { user?: AuthUser; authVia?: "cookie" | "bearer" } } }

const issuer = process.env.JWT_ISSUER ?? "TripLanka.Api";
const audience = process.env.JWT_AUDIENCE ?? "TripLanka.Web";
const secret = process.env.JWT_SECRET;
const roleClaim = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";
const nameClaim = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";

if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
  throw new Error("JWT_SECRET must be set to a long random value (32+ characters) in production.");
}

/** A short fingerprint of the account's security stamp: changing the password signs out every other session. */
export const stampOf = (securityStamp: string | null | undefined) =>
  createHash("sha256").update(securityStamp ?? "").digest("base64url").slice(0, 16);

export function signToken(user: AuthUser & { stamp?: string | null }): string {
  if (!secret) throw new Error("JWT_SECRET is required");
  return jwt.sign({ sub: user.id, nameid: user.id, email: user.email, role: user.roles, [roleClaim]: user.roles, [nameClaim]: user.id,
    ss: stampOf(user.stamp) }, secret, { algorithm: "HS256", issuer, audience, expiresIn: "120m" });
}

export function readToken(req: Request): (AuthUser & { stamp: string; via: "cookie" | "bearer" }) | undefined {
  if (!secret) return undefined;
  const bearer = req.header("Authorization");
  const cookie = readCookie(req, SESSION_COOKIE);
  const raw = bearer?.startsWith("Bearer ") ? bearer.slice(7) : cookie;
  if (!raw || raw.length > 4096) return undefined;
  try {
    const claims = jwt.verify(raw, secret, { algorithms: ["HS256"], issuer, audience }) as JwtPayload;
    const id = String(claims.sub ?? claims.nameid ?? claims[nameClaim] ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined;
    const rawRoles: unknown = claims.role ?? claims[roleClaim] ?? [];
    return { id, email: String(claims.email ?? ""), roles: (Array.isArray(rawRoles) ? rawRoles : [rawRoles]).map(String),
      stamp: String(claims.ss ?? ""), via: bearer?.startsWith("Bearer ") ? "bearer" : "cookie" };
  } catch { return undefined; }
}

/**
 * A valid signature is not enough: the account must still exist, not be locked, and its password
 * must not have changed since sign-in. Roles always come from the database, never from the token.
 * Checked at most once a minute per session.
 */
const sessionCache = new Map<string, { at: number; roles: string[] | null }>();
async function liveRoles(userId: string, stamp: string): Promise<string[] | null> {
  const key = `${userId}:${stamp}`;
  const cached = sessionCache.get(key);
  if (cached && Date.now() - cached.at < 60_000) return cached.roles;
  const user = await db.aspNetUsers.findUnique({ where: { Id: userId }, select: { LockoutEnd: true, SecurityStamp: true } });
  let roles: string[] | null = null;
  // Tokens from before stamps were added carry no "ss": accept them until they expire (at most 2 hours).
  if (user && !(user.LockoutEnd && user.LockoutEnd > new Date()) && (!stamp || stamp === stampOf(user.SecurityStamp))) roles = await getRoles(userId);
  if (sessionCache.size > 2000) sessionCache.clear();
  sessionCache.set(key, { at: Date.now(), roles });
  return roles;
}
export function forgetSession(userId: string) { for (const key of sessionCache.keys()) if (key.startsWith(`${userId}:`)) sessionCache.delete(key); }

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = readToken(req);
  if (!token) { next(); return; }
  liveRoles(token.id, token.stamp).then((roles) => {
    if (roles) { req.user = { id: token.id, email: token.email, roles }; req.authVia = token.via; }
    next();
  }).catch(next);
}
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) { res.sendStatus(401); return; }
  next();
}
export function requireRole(...allowed: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) { res.sendStatus(401); return; }
    if (!req.user.roles.some((role) => allowed.includes(role))) { res.sendStatus(403); return; }
    next();
  };
}
export function guestKey(req: Request): string | undefined {
  const value = req.header("X-Guest-Key") ?? req.query.guestKey ?? (req.body as { guestKey?: unknown } | undefined)?.guestKey;
  return typeof value === "string" && value.length <= 200 ? value : undefined;
}

// Existing ASP.NET Identity V3 hashes use PBKDF2. New Node accounts use bcrypt.
export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  if (!hash) return false;
  if (hash.startsWith("$2")) return bcrypt.compare(password, hash);
  try {
    const data = Buffer.from(hash, "base64");
    if (data[0] !== 1 || data.length < 14) return false;
    const prf = data.readUInt32BE(1);
    const iterations = data.readUInt32BE(5);
    const saltLength = data.readUInt32BE(9);
    if (iterations < 1 || iterations > 2_000_000 || saltLength < 8 || saltLength > 128) return false;
    const salt = data.subarray(13, 13 + saltLength);
    const expected = data.subarray(13 + saltLength);
    const digest = prf === 0 ? "sha1" : prf === 1 ? "sha256" : prf === 2 ? "sha512" : "";
    if (!digest || expected.length < 16) return false;
    const actual = pbkdf2Sync(password, salt, iterations, expected.length, digest);
    return timingSafeEqual(expected, actual);
  } catch { return false; }
}

export async function getRoles(userId: string): Promise<string[]> {
  const assignments = await db.aspNetUserRoles.findMany({ where: { UserId: userId }, include: { AspNetRoles: true } });
  return assignments.map((assignment) => assignment.AspNetRoles.Name).filter((role): role is string => Boolean(role));
}
