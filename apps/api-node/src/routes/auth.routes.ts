import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../db";
import { id, route, param } from "../lib/core";
import { forgetSession, getRoles, guestKey, requireAuth, requireRole, signToken, verifyPassword } from "../middleware/auth";
import { clearSessionCookie, setSessionCookie } from "../lib/session";

const MAX_FAILED_SIGN_INS = 8;
const LOCKOUT_MINUTES = 15;
/** A sign-in session: the token goes only into the httpOnly cookie, never into the response body. */
function startSession(res: import("express").Response, user: { id: string; email: string; roles: string[]; stamp: string | null }) {
  setSessionCookie(res, signToken(user));
}

export const authRoutes = Router();
const credentials = z.object({ email: z.email(), password: z.string().min(1), guestTripDraftId: z.uuid().optional().nullable(),
  fullName: z.string().trim().min(2).max(120).optional() });
// Anyone can sign up as a traveller or a supplier (who only sees their own data).
// Planner and Agency accounts see other people's trips, so only an admin can give those roles.
const selfRoles = ["Traveler", "Supplier"];
/** Sign-in accepts an email address or a username (the admin account signs in with a username). */
const loginInput = z.object({ email: z.string().trim().min(1).max(256), password: z.string().min(1), guestTripDraftId: z.uuid().optional().nullable() });
const usernameRule = z.string().trim().min(3, "Usernames need at least 3 characters.").max(50, "Usernames can have at most 50 characters.")
  .regex(/^[A-Za-z0-9._@-]+$/, "Use only letters, numbers, dots, dashes, underscores or @.");
const passwordRule = z.string().min(8, "Passwords need at least 8 characters.").max(128).regex(/\d/, "Passwords need at least one number.");

async function claimGuestDraft(draftId: string | null | undefined, userId: string): Promise<void> {
  if (!draftId || !z.uuid().safeParse(draftId).success) return;
  await db.tripDrafts.updateMany({ where: { Id: draftId, TravelerUserId: null }, data: { TravelerUserId: userId, UpdatedAtUtc: new Date() } });
}

async function knownTravelerName(userId: string): Promise<string | null> {
  const claim = await db.aspNetUserClaims.findFirst({ where: { UserId: userId, ClaimType: "full_name" },
    select: { ClaimValue: true } });
  if (claim?.ClaimValue?.trim()) return claim.ClaimValue.trim();
  const draft = await db.tripDrafts.findFirst({ where: { TravelerUserId: userId },
    orderBy: { UpdatedAtUtc: "desc" }, select: { LeadFullName: true } });
  return draft?.LeadFullName?.trim() || null;
}

authRoutes.post("/register", route(async (req, res) => {
  const input = credentials.safeParse(req.body);
  if (!input.success || input.data.password.length < 8 || !/\d/.test(input.data.password)) {
    res.status(400).json({ errors: ["Passwords must be at least 8 characters and contain a digit."] }); return;
  }
  const requested = String(req.body.role ?? "Traveler");
  const role = selfRoles.find((item) => item.toLowerCase() === requested.toLowerCase());
  if (!role) { res.status(400).json({ message: "Invalid or restricted role selection." }); return; }
  const normalized = input.data.email.toUpperCase();
  if (await db.aspNetUsers.findFirst({ where: { NormalizedEmail: normalized } })) {
    res.status(400).json({ errors: ["Email is already taken."] }); return;
  }
  // Sign-up roles are created the first time they are needed (a fresh database only has Admin).
  const roleRecord = await db.aspNetRoles.findFirst({ where: { NormalizedName: role.toUpperCase() } })
    ?? await db.aspNetRoles.create({ data: { Id: id(), Name: role, NormalizedName: role.toUpperCase(), ConcurrencyStamp: id() } });
  const userId = id(), stamp = id();
  await db.$transaction(async (tx) => {
    await tx.aspNetUsers.create({ data: {
      Id: userId, UserName: input.data.email, NormalizedUserName: normalized,
      Email: input.data.email, NormalizedEmail: normalized, EmailConfirmed: true,
      PasswordHash: await bcrypt.hash(input.data.password, 12), SecurityStamp: stamp, ConcurrencyStamp: id(),
      PhoneNumberConfirmed: false, TwoFactorEnabled: false, LockoutEnabled: true, AccessFailedCount: 0,
    } });
    await tx.aspNetUserRoles.create({ data: { UserId: userId, RoleId: roleRecord.Id } });
    if (input.data.fullName) await tx.aspNetUserClaims.create({ data: {
      UserId: userId, ClaimType: "full_name", ClaimValue: input.data.fullName,
    } });
  });
  await claimGuestDraft(input.data.guestTripDraftId ?? guestKey(req), userId);
  startSession(res, { id: userId, email: input.data.email, roles: [role], stamp });
  res.json({ userId, email: input.data.email, fullName: input.data.fullName ?? null, roles: [role] });
}));

authRoutes.post("/login", route(async (req, res) => {
  const input = loginInput.safeParse(req.body);
  if (!input.success) { res.status(401).json({ message: "Invalid username/email or password." }); return; }
  const key = input.data.email.toUpperCase();
  const user = await db.aspNetUsers.findFirst({ where: { OR: [{ NormalizedEmail: key }, { NormalizedUserName: key }] } });
  if (user?.LockoutEnd && user.LockoutEnd > new Date()) {
    const minutes = Math.max(1, Math.ceil((user.LockoutEnd.getTime() - Date.now()) / 60_000));
    res.status(429).set("Retry-After", String(minutes * 60))
      .json({ message: `Too many wrong passwords for this account. Please try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` });
    return;
  }
  if (!user || !await verifyPassword(input.data.password, user.PasswordHash)) {
    // Count failed attempts on the account (on top of the per-connection limit) and lock it for a while.
    if (user) {
      const failed = user.AccessFailedCount + 1;
      await db.aspNetUsers.update({ where: { Id: user.Id }, data: failed >= MAX_FAILED_SIGN_INS
        ? { AccessFailedCount: 0, LockoutEnd: new Date(Date.now() + LOCKOUT_MINUTES * 60_000) } : { AccessFailedCount: failed } });
    }
    res.status(401).json({ message: "Invalid username/email or password." }); return;
  }
  // Successful sign-in: reset the counter, and move older (PBKDF2) password hashes to bcrypt.
  const upgrade = user.PasswordHash && !user.PasswordHash.startsWith("$2") ? { PasswordHash: await bcrypt.hash(input.data.password, 12) } : {};
  if (user.AccessFailedCount || user.LockoutEnd || upgrade.PasswordHash) {
    await db.aspNetUsers.update({ where: { Id: user.Id }, data: { AccessFailedCount: 0, LockoutEnd: null, ...upgrade } });
  }
  await claimGuestDraft(input.data.guestTripDraftId ?? guestKey(req), user.Id);
  const roles = await getRoles(user.Id);
  const email = user.Email ?? "";
  startSession(res, { id: user.Id, email, roles, stamp: user.SecurityStamp });
  res.json({ userId: user.Id, email, username: user.UserName ?? email, fullName: await knownTravelerName(user.Id), roles });
}));

authRoutes.get("/me", requireAuth, route(async (req, res) => {
  const user = await db.aspNetUsers.findUnique({ where: { Id: req.user!.id } });
  if (!user) { res.sendStatus(404); return; }
  res.set("Cache-Control", "no-store");
  res.json({ id: user.Id, userId: user.Id, email: user.Email, username: user.UserName, fullName: await knownTravelerName(user.Id), roles: await getRoles(user.Id) });
}));

/** Sign out: removes the session cookie. */
authRoutes.post("/logout", route(async (req, res) => {
  clearSessionCookie(res);
  res.json({ signedOut: true });
}));

/** Change your own username and/or password. The current password is always required. */
authRoutes.put("/me/credentials", requireAuth, route(async (req, res) => {
  const input = z.object({ currentPassword: z.string().min(1, "Enter your current password."),
    username: usernameRule.optional(), newPassword: passwordRule.optional() }).safeParse(req.body);
  if (!input.success) { res.status(400).json({ message: input.error.issues[0]?.message ?? "Check the form." }); return; }
  const { currentPassword, username, newPassword } = input.data;
  if (!username && !newPassword) { res.status(400).json({ message: "Enter a new username or a new password." }); return; }
  const user = await db.aspNetUsers.findUnique({ where: { Id: req.user!.id } });
  if (!user) { res.sendStatus(404); return; }
  if (!await verifyPassword(currentPassword, user.PasswordHash)) { res.status(400).json({ message: "Your current password is not correct." }); return; }
  const newStamp = id();
  const data: Record<string, unknown> = { SecurityStamp: newStamp, ConcurrencyStamp: id() };
  if (username && username !== user.UserName) {
    const key = username.toUpperCase();
    const taken = await db.aspNetUsers.findFirst({ where: { Id: { not: user.Id }, OR: [{ NormalizedUserName: key }, { NormalizedEmail: key }] } });
    if (taken) { res.status(409).json({ message: "That username is already taken." }); return; }
    data.UserName = username; data.NormalizedUserName = key;
  }
  if (newPassword) data.PasswordHash = await bcrypt.hash(newPassword, 12);
  const updated = await db.aspNetUsers.update({ where: { Id: user.Id }, data });
  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: new Date(), ActorUserId: user.Id, ActorRole: (await getRoles(user.Id)).join(","),
    Action: "CredentialsChanged", EntityName: "User", EntityId: user.Id,
    AfterJson: JSON.stringify({ usernameChanged: Boolean(data.UserName), passwordChanged: Boolean(newPassword) }), Source: "Account settings" } });
  // New stamp: every other session of this account is signed out; this browser gets a fresh cookie.
  forgetSession(user.Id);
  startSession(res, { id: user.Id, email: updated.Email ?? "", roles: await getRoles(user.Id), stamp: newStamp });
  res.json({ id: updated.Id, username: updated.UserName, email: updated.Email });
}));

// Administrative role assignment is additive; registration remains restricted to self-assignable roles.
authRoutes.post("/users/:userId/roles", requireRole("Admin"), route(async (req, res) => {
  const roleName = String(req.body?.role ?? "");
  const role = await db.aspNetRoles.findFirst({ where: { NormalizedName: roleName.toUpperCase() } });
  const userId = param(req.params.userId);
  if (!role) { res.status(400).json({ message: "Unknown role." }); return; }
  if (!await db.aspNetUsers.findUnique({ where: { Id: userId } })) { res.sendStatus(404); return; }
  await db.aspNetUserRoles.upsert({ where: { UserId_RoleId: { UserId: userId, RoleId: role.Id } }, create: { UserId: userId, RoleId: role.Id }, update: {} });
  res.json({ userId, roles: await getRoles(userId) });
}));
