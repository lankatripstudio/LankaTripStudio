import { Router } from "express";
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
  tripData: z.record(z.string(), z.unknown()),
});

savedDraftRoutes.post("/", route(async (req, res) => {
  const parsed = draftSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Enter a full name, country, valid email, and trip details." }); return; }
  const draft = await db.tripDraft.create({ data: {
    ...parsed.data, email: parsed.data.email.toLowerCase(), tripData: parsed.data.tripData as Prisma.InputJsonValue,
  } });
  res.status(201).json({ ...draft, draftId: draft.id });
}));

savedDraftRoutes.put("/:id", route(async (req, res) => {
  const parsed = draftSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Enter a full name, country, valid email, and trip details." }); return; }
  const id = param(req.params.id);
  if (!z.uuid().safeParse(id).success) { res.sendStatus(404); return; }
  const existing = await db.tripDraft.findUnique({ where: { id } });
  if (!existing) { res.sendStatus(404); return; }
  if (existing.email.toLowerCase() !== parsed.data.email.toLowerCase()) {
    res.status(403).json({ message: "Use the email address associated with this draft." }); return;
  }
  const draft = await db.tripDraft.update({ where: { id }, data: {
    ...parsed.data, email: parsed.data.email.toLowerCase(), tripData: parsed.data.tripData as Prisma.InputJsonValue,
  } });
  res.json({ ...draft, draftId: draft.id });
}));

savedDraftRoutes.get("/", route(async (req, res) => {
  const email = z.email().safeParse(req.query.email);
  const accountEmail = req.user?.email;
  if (!accountEmail && !email.success) { res.status(400).json({ message: "Enter an email address to find your drafts." }); return; }
  const drafts = await db.tripDraft.findMany({
    where: { email: (email.success ? email.data : accountEmail!).toLowerCase() },
    orderBy: { updatedAt: "desc" },
  });
  res.json(drafts);
}));

savedDraftRoutes.get("/:id", route(async (req, res) => {
  const id = param(req.params.id);
  const email = z.email().safeParse(req.query.email);
  if (!z.uuid().safeParse(id).success || (!req.user?.email && !email.success)) { res.sendStatus(404); return; }
  const draft = await db.tripDraft.findFirst({ where: { id, email: (email.success ? email.data : req.user!.email).toLowerCase() } });
  if (!draft) { res.sendStatus(404); return; }
  res.json(draft);
}));
