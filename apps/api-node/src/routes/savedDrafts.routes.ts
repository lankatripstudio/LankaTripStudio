/**
 * Saved trips (the planner's "Save this trip").
 *
 * Private by design:
 *  - a signed-in traveller's trips are tied to their account: only they can list, open or change them;
 *  - a guest gets a private key when saving (kept in their browser); the trip opens only with that key.
 * Knowing someone's email is never enough to see their trips.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { Router, type Request } from "express";
import { z } from "zod";
import { db } from "../db";
import type { Prisma } from "../generated/prisma/client";
import { param, route } from "../lib/core";

export const savedDraftRoutes = Router();

const draftSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  country: z.string().trim().min(1).max(120),
  email: z.email().max(320),
  model: z.literal("B"),
  stage: z.enum(["PLAN_FULL_TRIP", "ADD_ONS_BOOKINGS"]),
  tripData: z.record(z.string(), z.unknown()).refine((value) => JSON.stringify(value).length <= 200_000, "That trip is too large to save."),
});
type Draft = NonNullable<Awaited<ReturnType<typeof db.tripDraft.findFirst>>>;

const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
const keyMatches = (draft: Draft, key: string) => {
  if (!draft.accessKeyHash || !/^[a-f0-9]{64}$/.test(key)) return false;
  const a = Buffer.from(hashKey(key)), b = Buffer.from(draft.accessKeyHash);
  return a.length === b.length && timingSafeEqual(a, b);
};
const keyFrom = (req: Request) => String(req.get("x-draft-key") ?? "").trim().toLowerCase();
/** Owner (signed in), the private key, or an admin. Older trips saved before keys existed open with id + their email. */
function canUse(req: Request, draft: Draft, legacyEmail?: string) {
  if (req.user?.roles.includes("Admin")) return true;
  if (draft.ownerUserId) return draft.ownerUserId === req.user?.id;
  if (draft.accessKeyHash) return keyMatches(draft, keyFrom(req));
  return Boolean(legacyEmail) && draft.email.toLowerCase() === legacyEmail!.toLowerCase();
}
/** Never send the key hash back. */
const view = ({ accessKeyHash: _hash, ownerUserId: _owner, ...draft }: Draft) => ({ ...draft, draftId: draft.id });
const uuid = (value: string) => z.uuid().safeParse(value).success;

savedDraftRoutes.post("/", route(async (req, res) => {
  const parsed = draftSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Enter a full name, country, valid email, and trip details." }); return; }
  const accessKey = randomBytes(32).toString("hex");
  const draft = await db.tripDraft.create({ data: {
    ...parsed.data, email: parsed.data.email.toLowerCase(), tripData: parsed.data.tripData as Prisma.InputJsonValue,
    accessKeyHash: hashKey(accessKey), ownerUserId: req.user?.id ?? null,
  } });
  // The key is shown once; the browser keeps it to open the trip again.
  res.status(201).json({ ...view(draft), accessKey });
}));

savedDraftRoutes.put("/:id", route(async (req, res) => {
  const parsed = draftSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Enter a full name, country, valid email, and trip details." }); return; }
  const id = param(req.params.id);
  if (!uuid(id)) { res.sendStatus(404); return; }
  const existing = await db.tripDraft.findUnique({ where: { id } });
  if (!existing || !canUse(req, existing, parsed.data.email)) { res.status(404).json({ message: "Saved trip not found." }); return; }
  const draft = await db.tripDraft.update({ where: { id }, data: {
    ...parsed.data, email: parsed.data.email.toLowerCase(), tripData: parsed.data.tripData as Prisma.InputJsonValue,
    ownerUserId: existing.ownerUserId ?? req.user?.id ?? null,
  } });
  res.json(view(draft));
}));

/** Signed-in travellers: every trip saved with their account. */
savedDraftRoutes.get("/", route(async (req, res) => {
  if (!req.user) { res.status(401).json({ message: "Sign in to see the trips saved with your account." }); return; }
  const drafts = await db.tripDraft.findMany({ where: { ownerUserId: req.user.id }, orderBy: { updatedAt: "desc" }, take: 100 });
  res.set("Cache-Control", "no-store");
  res.json(drafts.map(view));
}));

/** Guests: the trips saved in this browser (ids + private keys kept locally). */
savedDraftRoutes.post("/lookup", route(async (req, res) => {
  const parsed = z.array(z.object({ id: z.uuid(), key: z.string().regex(/^[a-f0-9]{64}$/) })).max(50).safeParse(req.body?.items);
  if (!parsed.success) { res.status(400).json({ message: "Nothing to look up." }); return; }
  const rows = await db.tripDraft.findMany({ where: { id: { in: parsed.data.map((item) => item.id) } }, orderBy: { updatedAt: "desc" } });
  const keyOf = new Map(parsed.data.map((item) => [item.id, item.key]));
  const mine = rows.filter((row) => row.ownerUserId ? row.ownerUserId === req.user?.id : keyMatches(row, keyOf.get(row.id) ?? ""));
  res.set("Cache-Control", "no-store");
  res.json(mine.map(view));
}));

savedDraftRoutes.get("/:id", route(async (req, res) => {
  const id = param(req.params.id);
  if (!uuid(id)) { res.sendStatus(404); return; }
  const draft = await db.tripDraft.findUnique({ where: { id } });
  const email = z.email().safeParse(req.query.email);
  if (!draft || !canUse(req, draft, email.success ? email.data : undefined)) { res.status(404).json({ message: "Saved trip not found." }); return; }
  res.set("Cache-Control", "no-store");
  res.json(view(draft));
}));
