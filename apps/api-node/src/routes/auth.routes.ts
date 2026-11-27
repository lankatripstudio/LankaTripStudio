import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../db";
import { id, route, param } from "../lib/core";
import { getRoles, guestKey, requireAuth, requireRole, signToken, verifyPassword } from "../middleware/auth";

export const authRoutes = Router();
const credentials = z.object({ email: z.email(), password: z.string().min(1), guestTripDraftId: z.uuid().optional().nullable(),
  fullName: z.string().trim().min(2).max(120).optional() });
const selfRoles = ["Traveler", "Planner", "Agency", "Supplier"];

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
  const roleRecord = await db.aspNetRoles.findFirst({ where: { NormalizedName: role.toUpperCase() } });
  if (!roleRecord) { res.status(500).json({ message: "Platform roles are not configured." }); return; }
  const userId = id();
  await db.$transaction(async (tx) => {
    await tx.aspNetUsers.create({ data: {
      Id: userId, UserName: input.data.email, NormalizedUserName: normalized,
      Email: input.data.email, NormalizedEmail: normalized, EmailConfirmed: true,
      PasswordHash: await bcrypt.hash(input.data.password, 12), SecurityStamp: id(), ConcurrencyStamp: id(),
      PhoneNumberConfirmed: false, TwoFactorEnabled: false, LockoutEnabled: true, AccessFailedCount: 0,
    } });
    await tx.aspNetUserRoles.create({ data: { UserId: userId, RoleId: roleRecord.Id } });
    if (input.data.fullName) await tx.aspNetUserClaims.create({ data: {
      UserId: userId, ClaimType: "full_name", ClaimValue: input.data.fullName,
    } });
  });
  await claimGuestDraft(input.data.guestTripDraftId ?? guestKey(req), userId);
  res.json({ token: signToken({ id: userId, email: input.data.email, roles: [role] }), userId,
    email: input.data.email, fullName: input.data.fullName ?? null, roles: [role] });
}));

authRoutes.post("/login", route(async (req, res) => {
  const input = credentials.safeParse(req.body);
  if (!input.success) { res.status(401).json({ message: "Invalid email or password." }); return; }
  const user = await db.aspNetUsers.findFirst({ where: { NormalizedEmail: input.data.email.toUpperCase() } });
  if (!user || !await verifyPassword(input.data.password, user.PasswordHash)) {
    res.status(401).json({ message: "Invalid email or password." }); return;
  }
  await claimGuestDraft(input.data.guestTripDraftId ?? guestKey(req), user.Id);
  const roles = await getRoles(user.Id);
  res.json({ token: signToken({ id: user.Id, email: user.Email ?? "", roles }), userId: user.Id, email: user.Email,
    fullName: await knownTravelerName(user.Id), roles });
}));

authRoutes.get("/me", requireAuth, route(async (req, res) => {
  const user = await db.aspNetUsers.findUnique({ where: { Id: req.user!.id } });
  if (!user) { res.sendStatus(404); return; }
  res.json({ id: user.Id, email: user.Email, fullName: await knownTravelerName(user.Id), roles: await getRoles(user.Id) });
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
