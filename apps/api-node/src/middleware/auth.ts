import { pbkdf2Sync, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { db } from "../db";

export interface AuthUser { id: string; email: string; roles: string[] }
declare global { namespace Express { interface Request { user?: AuthUser } } }

const issuer = process.env.JWT_ISSUER ?? "TripLanka.Api";
const audience = process.env.JWT_AUDIENCE ?? "TripLanka.Web";
const secret = process.env.JWT_SECRET;
const roleClaim = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";
const nameClaim = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";

export function signToken(user: AuthUser): string {
  if (!secret) throw new Error("JWT_SECRET is required");
  return jwt.sign({ sub: user.id, nameid: user.id, email: user.email, role: user.roles, [roleClaim]: user.roles, [nameClaim]: user.id }, secret,
    { algorithm: "HS256", issuer, audience, expiresIn: "120m" });
}

export function readToken(req: Request): AuthUser | undefined {
  if (!secret) return undefined;
  const bearer = req.header("Authorization");
  if (!bearer?.startsWith("Bearer ")) return undefined;
  try {
    const claims = jwt.verify(bearer.slice(7), secret, { algorithms: ["HS256"], issuer, audience }) as JwtPayload;
    const id = String(claims.sub ?? claims.nameid ?? claims[nameClaim] ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined;
    const rawRoles: unknown = claims.role ?? claims[roleClaim] ?? [];
    return { id, email: String(claims.email ?? ""), roles: (Array.isArray(rawRoles) ? rawRoles : [rawRoles]).map(String) };
  } catch { return undefined; }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void { req.user = readToken(req); next(); }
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
