import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { categories, id, money, now, param, route } from "../lib/core";
import { requireRole } from "../middleware/auth";
import { isDomainKey, MAIN_DOMAINS } from "../lib/domainVisibility";

export const adminCatalogRoutes = Router();
adminCatalogRoutes.use(requireRole("Admin"));

const imageUrl = z.string().trim().max(2000).refine((value) => !value || /^https?:\/\//i.test(value) || value.startsWith("/uploads/"),
  "Use an http(s) image URL or an uploaded /uploads/ path.");
const requiredNumber = (schema: z.ZodNumber) => z.preprocess((value) => value === "" || value == null ? undefined : value, schema);
const destinationInput = z.object({
  name: z.string().trim().min(2).max(120), province: z.string().trim().min(2).max(120),
  latitude: requiredNumber(z.number().min(-90).max(90)), longitude: requiredNumber(z.number().min(-180).max(180)),
  description: z.string().trim().min(10).max(2000), imageUrl,
  isVisible: z.boolean().default(true), domainKey: z.string().refine(isDomainKey, "Choose one of the eight main domains."),
});
const activityInput = z.object({
  title: z.string().trim().min(2).max(160), cityId: z.uuid(),
  category: z.string().trim().min(2).max(100), durationHours: requiredNumber(z.number().positive().max(72)),
  priceUsd: z.union([z.coerce.number().min(0), z.null()]).optional(),
  description: z.string().trim().min(10).max(2000), imageUrl,
  isVisible: z.boolean().default(true), domainKey: z.string().refine(isDomainKey, "Choose one of the eight main domains."),
});

adminCatalogRoutes.get("/catalog", route(async (_req, res) => {
  const [destinations, activities, packages, listings, domainRecords] = await Promise.all([
    db.cities.findMany({ orderBy: { Name: "asc" } }),
    db.cityActivities.findMany({ include: { Cities: true }, orderBy: { Name: "asc" } }),
    db.agencyPackages.findMany({ include: { Suppliers: true }, orderBy: { Title: "asc" } }),
    db.listings.findMany({ include: { Suppliers: true }, orderBy: { Title: "asc" } }),
    db.domainVisibility.findMany(),
  ]);
  const domains = MAIN_DOMAINS.map((domain) => ({ ...domain,
    isVisible: domainRecords.find((record) => record.domainKey === domain.domainKey)?.isVisible ?? true }));
  res.json({ domains,
    destinations: destinations.map((item) => ({ id: item.Id, name: item.Name, province: item.Province,
      latitude: item.Latitude, longitude: item.Longitude, description: item.Description, imageUrl: item.ImageUrl,
      isVisible: item.IsVisible, domainKey: item.DomainKey })),
    activities: activities.map((item) => ({ id: item.Id, title: item.Name, cityId: item.CityId,
      cityName: item.Cities.Name, category: item.Category, durationHours: item.DurationHours,
      priceUsd: money(item.EstimatedPriceUsd), description: item.Description, imageUrl: item.ImageUrl,
      isVisible: item.IsVisible, domainKey: item.DomainKey })),
    packages: packages.map((item) => ({ id: item.Id, title: item.Title, supplierName: item.Suppliers.BusinessName,
      destinationsCsv: item.DestinationsCsv, isVisible: item.IsVisible, domainKey: item.DomainKey })),
    listings: listings.map((item) => ({ id: item.Id, title: item.Title, destination: item.Destination,
      supplierName: item.Suppliers.BusinessName, category: categories[item.Category] ?? "Activity", isVisible: item.IsVisible, domainKey: item.DomainKey })),
  });
}));

adminCatalogRoutes.patch("/domains/:domainKey/visibility", route(async (req, res) => {
  const domainKey = param(req.params.domainKey);
  if (!isDomainKey(domainKey) || typeof req.body?.isVisible !== "boolean") {
    res.status(400).json({ message: "Use one of the eight main domains and a boolean isVisible value." }); return;
  }
  const label = MAIN_DOMAINS.find((domain) => domain.domainKey === domainKey)!.label;
  const before = await db.domainVisibility.findUnique({ where: { domainKey } });
  const record = await db.$transaction(async (tx) => {
    const item = await tx.domainVisibility.upsert({ where: { domainKey },
      create: { domainKey, label, isVisible: req.body.isVisible },
      update: { label, isVisible: req.body.isVisible } });
    await tx.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: req.user!.id,
      ActorRole: "Admin", Action: "DomainVisibilityChanged", EntityName: "DomainVisibility", EntityId: domainKey,
      BeforeJson: JSON.stringify({ isVisible: before?.isVisible ?? true }),
      AfterJson: JSON.stringify({ isVisible: item.isVisible }), Source: "Admin console" } });
    return item;
  });
  res.json({ domainKey: record.domainKey, label: record.label, isVisible: record.isVisible });
}));

adminCatalogRoutes.post("/destinations", route(async (req, res) => {
  const parsed = destinationInput.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid destination." }); return; }
  const input = parsed.data;
  const created = await db.cities.create({ data: { Id: id(), Name: input.name, Province: input.province,
    Latitude: input.latitude, Longitude: input.longitude, Description: input.description,
    ImageUrl: input.imageUrl, IsVisible: input.isVisible, DomainKey: input.domainKey, CreatedAtUtc: now(), UpdatedAtUtc: now() } });
  res.status(201).json({ id: created.Id, name: created.Name, isVisible: created.IsVisible });
}));

adminCatalogRoutes.post("/activities", route(async (req, res) => {
  const parsed = activityInput.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid activity." }); return; }
  const input = parsed.data;
  const city = await db.cities.findUnique({ where: { Id: input.cityId } });
  if (!city) { res.status(404).json({ message: "Destination not found." }); return; }
  const created = await db.cityActivities.create({ data: { Id: id(), CityId: input.cityId, Name: input.title,
    Category: input.category, DurationHours: input.durationHours, EstimatedPriceUsd: input.priceUsd ?? 0,
    Description: input.description, ImageUrl: input.imageUrl, IsVisible: input.isVisible, DomainKey: input.domainKey,
    CreatedAtUtc: now(), UpdatedAtUtc: now() } });
  res.status(201).json({ id: created.Id, title: created.Name, isVisible: created.IsVisible });
}));

adminCatalogRoutes.patch("/visibility/:type/:id", route(async (req, res) => {
  const type = param(req.params.type), itemId = param(req.params.id);
  if (!z.uuid().safeParse(itemId).success || typeof req.body?.isVisible !== "boolean") {
    res.status(400).json({ message: "Use a valid ID and boolean isVisible value." }); return;
  }
  const data = { IsVisible: req.body.isVisible, UpdatedAtUtc: now() };
  if (type === "destinations") await db.cities.update({ where: { Id: itemId }, data });
  else if (type === "activities") await db.cityActivities.update({ where: { Id: itemId }, data });
  else if (type === "packages") await db.agencyPackages.update({ where: { Id: itemId }, data });
  else if (type === "listings") await db.listings.update({ where: { Id: itemId }, data });
  else { res.status(400).json({ message: "Unknown visibility type." }); return; }
  res.json({ id: itemId, type, isVisible: req.body.isVisible });
}));

adminCatalogRoutes.patch("/catalog/:type/:id/domain", route(async (req, res) => {
  const type = param(req.params.type), itemId = param(req.params.id), domainKey = String(req.body?.domainKey ?? "");
  if (!z.uuid().safeParse(itemId).success || !isDomainKey(domainKey)) {
    res.status(400).json({ message: "Choose a valid catalog item and main domain." }); return;
  }
  const data = { DomainKey: domainKey, UpdatedAtUtc: now() };
  if (type === "destinations") await db.cities.update({ where: { Id: itemId }, data });
  else if (type === "activities") await db.cityActivities.update({ where: { Id: itemId }, data });
  else if (type === "packages") await db.agencyPackages.update({ where: { Id: itemId }, data });
  else if (type === "listings") await db.listings.update({ where: { Id: itemId }, data });
  else { res.status(400).json({ message: "Unknown catalog type." }); return; }
  res.json({ id: itemId, type, domainKey });
}));
