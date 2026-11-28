import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { categories, id, money, now, param, route } from "../lib/core";
import { requireRole } from "../middleware/auth";

export const adminCatalogRoutes = Router();
adminCatalogRoutes.use(requireRole("Admin"));

const imageUrl = z.string().trim().max(2000).refine((value) => !value || /^https?:\/\//i.test(value) || value.startsWith("/uploads/"),
  "Use an http(s) image URL or an uploaded /uploads/ path.");
const requiredNumber = (schema: z.ZodNumber) => z.preprocess((value) => value === "" || value == null ? undefined : value, schema);
const destinationInput = z.object({
  name: z.string().trim().min(2).max(120), province: z.string().trim().min(2).max(120),
  latitude: requiredNumber(z.number().min(-90).max(90)), longitude: requiredNumber(z.number().min(-180).max(180)),
  description: z.string().trim().min(10).max(2000), imageUrl,
  isVisible: z.boolean().default(true),
});
const activityInput = z.object({
  title: z.string().trim().min(2).max(160), cityId: z.uuid(),
  category: z.string().trim().min(2).max(100), durationHours: requiredNumber(z.number().positive().max(72)),
  priceUsd: z.union([z.coerce.number().min(0), z.null()]).optional(),
  description: z.string().trim().min(10).max(2000), imageUrl,
  isVisible: z.boolean().default(true),
});

adminCatalogRoutes.get("/catalog", route(async (_req, res) => {
  const [destinations, activities, packages, listings] = await Promise.all([
    db.cities.findMany({ orderBy: { Name: "asc" } }),
    db.cityActivities.findMany({ include: { Cities: true }, orderBy: { Name: "asc" } }),
    db.agencyPackages.findMany({ include: { Suppliers: true }, orderBy: { Title: "asc" } }),
    db.listings.findMany({ include: { Suppliers: true }, orderBy: { Title: "asc" } }),
  ]);
  const domains = [...new Set([...categories, "Heritage", "Wildlife", "Beaches", "Adventure", "Culinary", "Luxury",
    ...activities.map((item) => item.Category)])].sort();
  res.json({ domains,
    destinations: destinations.map((item) => ({ id: item.Id, name: item.Name, province: item.Province,
      latitude: item.Latitude, longitude: item.Longitude, description: item.Description, imageUrl: item.ImageUrl,
      isVisible: item.IsVisible })),
    activities: activities.map((item) => ({ id: item.Id, title: item.Name, cityId: item.CityId,
      cityName: item.Cities.Name, category: item.Category, durationHours: item.DurationHours,
      priceUsd: money(item.EstimatedPriceUsd), description: item.Description, imageUrl: item.ImageUrl,
      isVisible: item.IsVisible })),
    packages: packages.map((item) => ({ id: item.Id, title: item.Title, supplierName: item.Suppliers.BusinessName,
      destinationsCsv: item.DestinationsCsv, isVisible: item.IsVisible })),
    listings: listings.map((item) => ({ id: item.Id, title: item.Title, destination: item.Destination,
      supplierName: item.Suppliers.BusinessName, category: categories[item.Category] ?? "Activity", isVisible: item.IsVisible })),
  });
}));

adminCatalogRoutes.post("/destinations", route(async (req, res) => {
  const parsed = destinationInput.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid destination." }); return; }
  const input = parsed.data;
  const created = await db.cities.create({ data: { Id: id(), Name: input.name, Province: input.province,
    Latitude: input.latitude, Longitude: input.longitude, Description: input.description,
    ImageUrl: input.imageUrl, IsVisible: input.isVisible, CreatedAtUtc: now(), UpdatedAtUtc: now() } });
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
    Description: input.description, ImageUrl: input.imageUrl, IsVisible: input.isVisible,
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
