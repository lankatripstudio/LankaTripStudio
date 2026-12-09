import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { categories, id, money, now, param, route } from "../lib/core";
import { requireRole } from "../middleware/auth";
import { domainForCategory, isDomainKey, MAIN_DOMAINS } from "../lib/domainVisibility";
import { isAllowedImageUrl, normalizeImageUrl } from "../lib/imageUrl";
import { slugify } from "../lib/slug";

export const adminCatalogRoutes = Router();
adminCatalogRoutes.use(requireRole("Admin"));

/* ------------------------------------------------------------------ */
/* Input rules                                                          */
/* ------------------------------------------------------------------ */

const blankToUndefined = (value: unknown) => value === "" || value == null ? undefined : value;
const blankToNull = (value: unknown) => value === "" || value == null ? null : value;
const imageUrl = z.preprocess((value) => normalizeImageUrl(String(value ?? "")), z.string().max(2000)
  .refine(isAllowedImageUrl, "Use an image link (https://…) or upload a file."));
const link = z.preprocess((value) => String(value ?? "").trim(), z.string().max(2000)
  .refine((value) => !value || /^https?:\/\//i.test(value), "Links must start with https://"));
const text = (max: number) => z.preprocess((value) => String(value ?? "").trim(), z.string().max(max));
const int = (min: number, max: number, fallback: number) => z.preprocess((value) => value === "" || value == null ? fallback : value,
  z.coerce.number({ error: "Use a whole number." }).int("Use a whole number.").min(min).max(max));
const bool = z.preprocess((value) => typeof value === "string" ? /^(true|yes|y|1|on|shown?|visible)$/i.test(value.trim()) : value, z.boolean());
const coordinate = (limit: number) => z.preprocess(blankToNull, z.coerce.number().min(-limit).max(limit).nullable());
const nameList = z.preprocess((value) => Array.isArray(value) ? value : String(value ?? "").split(/[;|,]/),
  z.array(z.string().trim()).transform((items) => [...new Set(items.filter(Boolean))]));

const destinationInput = z.object({
  name: z.string().trim().min(2, "Add a name.").max(120),
  province: z.string().trim().min(2, "Add a province.").max(120),
  latitude: z.preprocess(blankToUndefined, z.coerce.number({ error: "Latitude must be a number." }).min(5.5, "Latitude must be inside Sri Lanka (5.5 to 10).").max(10, "Latitude must be inside Sri Lanka (5.5 to 10).")),
  longitude: z.preprocess(blankToUndefined, z.coerce.number({ error: "Longitude must be a number." }).min(79.4, "Longitude must be inside Sri Lanka (79.4 to 82).").max(82, "Longitude must be inside Sri Lanka (79.4 to 82).")),
  description: text(2000).default(""),
  imageUrl: imageUrl.default(""),
  interests: nameList.default([]),
  minNights: int(1, 14, 1),
  idealNights: int(1, 14, 2),
  maxNights: int(1, 21, 3),
  popularity: int(1, 5, 3),
  isFeatured: bool.default(false),
  sortOrder: int(0, 9999, 0),
  isVisible: bool.default(true),
  slug: z.preprocess((value) => String(value ?? "").trim().toLowerCase(), z.string().max(80)
    .refine((value) => !value || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value), "Page address: use lowercase letters, numbers and dashes only.")).default(""),
  region: text(80).default(""),
  tagline: text(160).default(""),
  story: text(8000).default(""),
  bestTime: text(200).default(""),
  gallery: z.preprocess((value) => Array.isArray(value) ? value : String(value ?? "").split(/\s*\n\s*|\s+(?=https?:\/\/)/),
    z.array(z.preprocess((item) => normalizeImageUrl(String(item ?? "")), z.string().max(2000))).transform((items) => [...new Set(items.filter(Boolean))])
    .refine((items) => items.every(isAllowedImageUrl), "Every gallery photo must be an image link (https://…) or an uploaded file.")
    .refine((items) => items.length <= 20, "Use 20 gallery photos or fewer.")).default([]),
  visitRank: int(1, 9999, 999),
}).refine((value) => value.minNights <= value.idealNights && value.idealNights <= value.maxNights,
  { message: "Nights must be in order: fewest ≤ usual ≤ most." });

const activityInput = z.object({
  title: z.string().trim().min(2, "Add a name.").max(160),
  cityId: z.uuid("Choose a destination."),
  category: z.string().trim().min(2, "Choose an interest.").max(100),
  durationHours: z.preprocess((value) => value === "" || value == null ? 2 : value, z.coerce.number({ error: "Hours must be a number." }).positive("Hours must be more than 0.").max(72)),
  priceUsd: z.preprocess(blankToNull, z.coerce.number().min(0).nullable()).default(null),
  description: text(2000).default(""),
  imageUrl: imageUrl.default(""),
  latitude: coordinate(90).default(null),
  longitude: coordinate(180).default(null),
  locationVerified: bool.default(true),
  tags: nameList.default([]),
  provider: text(120).default(""),
  partnerUrl: link.default(""),
  trackingLink: link.default(""),
  whyChosen: text(1000).default(""),
  rank: int(0, 9999, 0),
  lastCheckedAt: z.preprocess(blankToNull, z.coerce.date().nullable()).default(null),
  isVisible: bool.default(true),
}).refine((value) => (value.latitude == null) === (value.longitude == null), { message: "Add both latitude and longitude, or leave both empty." });

const interestInput = z.object({
  name: z.string().trim().min(2, "Add a name.").max(80),
  description: text(400).default(""),
  imageUrl: imageUrl.default(""),
  domainKey: z.string().refine(isDomainKey, "Choose one of the main categories.").default("adventure_wildlife"),
  sortOrder: int(0, 9999, 0),
  isVisible: bool.default(true),
});

const partnerInput = z.object({
  name: z.string().trim().min(2, "Add a name.").max(80),
  role: text(80).default(""),
  website: link.default(""),
  logoUrl: imageUrl.default(""),
  description: text(400).default(""),
  sortOrder: int(0, 9999, 0),
  isVisible: bool.default(true),
});

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path?.[0] ? `${String(issue.path[0])}: ` : "";
    throw Object.assign(new Error(issue ? `${field}${issue.message}` : "Check the form."), { status: 400 });
  }
  return parsed.data;
}

const uuid = (value: string) => {
  if (!z.uuid().safeParse(value).success) throw Object.assign(new Error("Unknown item."), { status: 400 });
  return value;
};

/* ------------------------------------------------------------------ */
/* Mapping rows → JSON                                                  */
/* ------------------------------------------------------------------ */

type CityRow = Awaited<ReturnType<typeof db.cities.findFirstOrThrow>>;
type ActivityRow = Awaited<ReturnType<typeof db.cityActivities.findFirstOrThrow>> & { Cities: CityRow };
const list = (value: string) => value.split(/[;,|]/).map((item) => item.trim()).filter(Boolean);

const destinationJson = (item: CityRow & { _count?: { CityActivities: number } }) => ({
  id: item.Id, name: item.Name, province: item.Province, latitude: item.Latitude, longitude: item.Longitude,
  description: item.Description, imageUrl: item.ImageUrl, isVisible: item.IsVisible, domainKey: item.DomainKey,
  interests: list(item.Interests), minNights: item.MinNights, idealNights: item.IdealNights, maxNights: item.MaxNights,
  popularity: item.Popularity, isFeatured: item.IsFeatured, sortOrder: item.SortOrder,
  slug: item.Slug ?? "", region: item.Region, tagline: item.Tagline, story: item.Story, bestTime: item.BestTime,
  gallery: item.Gallery, visitRank: item.VisitRank,
  activityCount: item._count?.CityActivities ?? 0, updatedAt: item.UpdatedAtUtc,
});

const activityJson = (item: ActivityRow) => ({
  id: item.Id, title: item.Name, cityId: item.CityId, cityName: item.Cities.Name, category: item.Category,
  durationHours: item.DurationHours, priceUsd: money(item.EstimatedPriceUsd) || null, description: item.Description,
  imageUrl: item.ImageUrl, isVisible: item.IsVisible, domainKey: item.DomainKey,
  latitude: item.Latitude, longitude: item.Longitude, locationVerified: item.LocationVerified,
  tags: list(item.Tags), provider: item.Provider, partnerUrl: item.PartnerUrl, trackingLink: item.TrackingLink,
  whyChosen: item.WhyChosen, rank: item.Rank, lastCheckedAt: item.LastCheckedAt, updatedAt: item.UpdatedAtUtc,
});

const interestJson = (item: Awaited<ReturnType<typeof db.interest.findFirstOrThrow>>, count = 0) => ({
  id: item.id, name: item.name, description: item.description, imageUrl: item.imageUrl, domainKey: item.domainKey,
  sortOrder: item.sortOrder, isVisible: item.isVisible, activityCount: count,
});

const partnerJson = (item: Awaited<ReturnType<typeof db.partner.findFirstOrThrow>>) => ({
  id: item.id, name: item.name, role: item.role, website: item.website, logoUrl: item.logoUrl,
  description: item.description, sortOrder: item.sortOrder, isVisible: item.isVisible,
});

/* ------------------------------------------------------------------ */
/* Whole catalog for the admin console                                  */
/* ------------------------------------------------------------------ */

adminCatalogRoutes.get("/catalog", route(async (_req, res) => {
  const [destinations, activities, packages, listings, domainRecords, interests, partners] = await Promise.all([
    db.cities.findMany({ include: { _count: { select: { CityActivities: true } } }, orderBy: [{ SortOrder: "asc" }, { Name: "asc" }] }),
    db.cityActivities.findMany({ include: { Cities: true }, orderBy: [{ Rank: "asc" }, { Name: "asc" }] }),
    db.agencyPackages.findMany({ include: { Suppliers: true }, orderBy: { Title: "asc" } }),
    db.listings.findMany({ include: { Suppliers: true }, orderBy: { Title: "asc" } }),
    db.domainVisibility.findMany(),
    db.interest.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.partner.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  const domains = MAIN_DOMAINS.map((domain) => ({ ...domain,
    isVisible: domainRecords.find((record) => record.domainKey === domain.domainKey)?.isVisible ?? true }));
  const usage = (name: string) => activities.filter((activity) => activity.Category.toLowerCase() === name.toLowerCase()).length;
  res.json({ domains,
    destinations: destinations.map(destinationJson),
    activities: activities.map(activityJson),
    interests: interests.map((item) => interestJson(item, usage(item.name))),
    partners: partners.map(partnerJson),
    packages: packages.map((item) => ({ id: item.Id, title: item.Title, supplierName: item.Suppliers.BusinessName,
      destinationsCsv: item.DestinationsCsv, isVisible: item.IsVisible, domainKey: item.DomainKey })),
    listings: listings.map((item) => ({ id: item.Id, title: item.Title, destination: item.Destination,
      supplierName: item.Suppliers.BusinessName, category: categories[item.Category] ?? "Activity", isVisible: item.IsVisible, domainKey: item.DomainKey })),
  });
}));

/* ------------------------------------------------------------------ */
/* Destinations                                                         */
/* ------------------------------------------------------------------ */

function cityData(input: z.infer<typeof destinationInput>) {
  return { Name: input.name, Province: input.province, Latitude: input.latitude, Longitude: input.longitude,
    Description: input.description, ImageUrl: input.imageUrl, Interests: input.interests.join(", "),
    MinNights: input.minNights, IdealNights: input.idealNights, MaxNights: input.maxNights,
    Popularity: input.popularity, IsFeatured: input.isFeatured, SortOrder: input.sortOrder, IsVisible: input.isVisible,
    Slug: input.slug || slugify(input.name), Region: input.region, Tagline: input.tagline, Story: input.story,
    BestTime: input.bestTime, Gallery: input.gallery, VisitRank: input.visitRank,
    UpdatedAtUtc: now() };
}

async function audit(actor: string, action: string, entity: string, entityId: string, before: unknown, after: unknown) {
  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: actor, ActorRole: "Admin", Action: action,
    EntityName: entity, EntityId: entityId, BeforeJson: before == null ? null : JSON.stringify(before),
    AfterJson: after == null ? null : JSON.stringify(after), Source: "Admin console" } });
}

adminCatalogRoutes.post("/destinations", route(async (req, res) => {
  const input = parse(destinationInput, req.body);
  const created = await db.cities.create({ data: { Id: id(), ...cityData(input), CreatedAtUtc: now() } });
  await audit(req.user!.id, "Added", "Destination", created.Id, null, { name: created.Name });
  res.status(201).json(destinationJson(created));
}));

adminCatalogRoutes.put("/destinations/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const input = parse(destinationInput, req.body);
  const before = await db.cities.findUniqueOrThrow({ where: { Id: itemId } });
  const updated = await db.cities.update({ where: { Id: itemId }, data: cityData(input) });
  await audit(req.user!.id, "Modified", "Destination", itemId, destinationJson(before), destinationJson(updated));
  res.json(destinationJson(updated));
}));

adminCatalogRoutes.delete("/destinations/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const city = await db.cities.findUniqueOrThrow({ where: { Id: itemId } });
  // Deleting a city would silently remove it from travellers' saved trips, so refuse while it is in use.
  const trips = await db.tripDestinations.count({ where: { CityId: itemId } });
  if (trips > 0) { res.status(409).json({ message: `${city.Name} is part of ${trips} saved trip${trips === 1 ? "" : "s"}. Hide it instead of deleting it.` }); return; }
  await db.cities.delete({ where: { Id: itemId } });
  await audit(req.user!.id, "Deleted", "Destination", itemId, destinationJson(city), null);
  res.json({ id: itemId, deleted: true });
}));

/* ------------------------------------------------------------------ */
/* Activities                                                           */
/* ------------------------------------------------------------------ */

async function activityData(input: z.infer<typeof activityInput>) {
  const interest = await db.interest.findFirst({ where: { name: { equals: input.category, mode: "insensitive" } } });
  return { CityId: input.cityId, Name: input.title, Category: interest?.name ?? input.category,
    DurationHours: input.durationHours, EstimatedPriceUsd: input.priceUsd ?? 0, Description: input.description,
    ImageUrl: input.imageUrl, IsVisible: input.isVisible,
    DomainKey: interest?.domainKey && isDomainKey(interest.domainKey) ? interest.domainKey : domainForCategory(input.category, input.title),
    Latitude: input.latitude, Longitude: input.longitude, LocationVerified: input.latitude == null ? false : input.locationVerified,
    Tags: input.tags.join(", "), Provider: input.provider, PartnerUrl: input.partnerUrl, TrackingLink: input.trackingLink,
    WhyChosen: input.whyChosen, Rank: input.rank, LastCheckedAt: input.lastCheckedAt, UpdatedAtUtc: now() };
}

adminCatalogRoutes.post("/activities", route(async (req, res) => {
  const input = parse(activityInput, req.body);
  await db.cities.findUniqueOrThrow({ where: { Id: input.cityId } });
  const created = await db.cityActivities.create({ data: { Id: id(), ...await activityData(input), CreatedAtUtc: now() }, include: { Cities: true } });
  await audit(req.user!.id, "Added", "Activity", created.Id, null, { name: created.Name, city: created.Cities.Name });
  res.status(201).json(activityJson(created));
}));

adminCatalogRoutes.put("/activities/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const input = parse(activityInput, req.body);
  const before = await db.cityActivities.findUniqueOrThrow({ where: { Id: itemId }, include: { Cities: true } });
  const updated = await db.cityActivities.update({ where: { Id: itemId }, data: await activityData(input), include: { Cities: true } });
  await audit(req.user!.id, "Modified", "Activity", itemId, activityJson(before), activityJson(updated));
  res.json(activityJson(updated));
}));

adminCatalogRoutes.delete("/activities/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const before = await db.cityActivities.findUniqueOrThrow({ where: { Id: itemId }, include: { Cities: true } });
  await db.cityActivities.delete({ where: { Id: itemId } });
  await audit(req.user!.id, "Deleted", "Activity", itemId, activityJson(before), null);
  res.json({ id: itemId, deleted: true });
}));

/* ------------------------------------------------------------------ */
/* Interests                                                            */
/* ------------------------------------------------------------------ */

adminCatalogRoutes.post("/interests", route(async (req, res) => {
  const input = parse(interestInput, req.body);
  const created = await db.interest.create({ data: { id: id(), ...input } });
  await audit(req.user!.id, "Added", "Interest", created.id, null, input);
  res.status(201).json(interestJson(created));
}));

adminCatalogRoutes.put("/interests/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const input = parse(interestInput, req.body);
  const before = await db.interest.findUniqueOrThrow({ where: { id: itemId } });
  const updated = await db.$transaction(async (tx) => {
    const item = await tx.interest.update({ where: { id: itemId }, data: input });
    // Keep activities and destinations pointing at the interest when it is renamed or moved to another main category.
    await tx.cityActivities.updateMany({ where: { Category: { equals: before.name, mode: "insensitive" } },
      data: { Category: item.name, DomainKey: item.domainKey, UpdatedAtUtc: now() } });
    if (before.name !== item.name) {
      const cities = await tx.cities.findMany({ where: { Interests: { contains: before.name, mode: "insensitive" } } });
      for (const city of cities) {
        const names = list(city.Interests).map((name) => name.toLowerCase() === before.name.toLowerCase() ? item.name : name);
        await tx.cities.update({ where: { Id: city.Id }, data: { Interests: names.join(", ") } });
      }
    }
    return item;
  });
  await audit(req.user!.id, "Modified", "Interest", itemId, interestJson(before), interestJson(updated));
  res.json(interestJson(updated));
}));

adminCatalogRoutes.delete("/interests/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const item = await db.interest.findUniqueOrThrow({ where: { id: itemId } });
  const used = await db.cityActivities.count({ where: { Category: { equals: item.name, mode: "insensitive" } } });
  if (used > 0) { res.status(409).json({ message: `${used} activit${used === 1 ? "y uses" : "ies use"} "${item.name}". Move them to another interest first, or hide this interest.` }); return; }
  await db.interest.delete({ where: { id: itemId } });
  await audit(req.user!.id, "Deleted", "Interest", itemId, interestJson(item), null);
  res.json({ id: itemId, deleted: true });
}));

/* ------------------------------------------------------------------ */
/* Partners                                                             */
/* ------------------------------------------------------------------ */

adminCatalogRoutes.post("/partners", route(async (req, res) => {
  const input = parse(partnerInput, req.body);
  const created = await db.partner.create({ data: { id: id(), ...input } });
  await audit(req.user!.id, "Added", "Partner", created.id, null, input);
  res.status(201).json(partnerJson(created));
}));

adminCatalogRoutes.put("/partners/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const input = parse(partnerInput, req.body);
  const before = await db.partner.findUniqueOrThrow({ where: { id: itemId } });
  const updated = await db.partner.update({ where: { id: itemId }, data: input });
  await audit(req.user!.id, "Modified", "Partner", itemId, partnerJson(before), partnerJson(updated));
  res.json(partnerJson(updated));
}));

adminCatalogRoutes.delete("/partners/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const before = await db.partner.findUniqueOrThrow({ where: { id: itemId } });
  await db.partner.delete({ where: { id: itemId } });
  await audit(req.user!.id, "Deleted", "Partner", itemId, partnerJson(before), null);
  res.json({ id: itemId, deleted: true });
}));

/* ------------------------------------------------------------------ */
/* CSV import (rows are parsed in the browser and sent as JSON)         */
/* ------------------------------------------------------------------ */

type Row = Record<string, string>;
const pick = (row: Row, ...keys: string[]) => {
  for (const key of keys) {
    const found = Object.keys(row).find((column) => column.replace(/[\s_-]/g, "").toLowerCase() === key.toLowerCase());
    if (found !== undefined && row[found] !== undefined && row[found] !== "") return row[found];
  }
  return undefined;
};

adminCatalogRoutes.post("/import/:type", route(async (req, res) => {
  const type = param(req.params.type);
  const rows: Row[] = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (!rows.length) { res.status(400).json({ message: "The file has no rows." }); return; }
  if (rows.length > 2000) { res.status(400).json({ message: "Import at most 2,000 rows at a time." }); return; }
  const result = { created: 0, updated: 0, errors: [] as { row: number; message: string }[] };
  const cities = await db.cities.findMany();
  const findCity = (name?: string) => cities.find((city) => city.Name.toLowerCase() === (name ?? "").trim().toLowerCase());

  for (const [index, row] of rows.entries()) {
    const rowNumber = index + 2; // header is row 1
    try {
      if (type === "destinations") {
        const input = parse(destinationInput, {
          name: pick(row, "name", "destination", "city"), province: pick(row, "province"),
          latitude: pick(row, "latitude", "lat"), longitude: pick(row, "longitude", "lng", "lon"),
          description: pick(row, "description"), imageUrl: pick(row, "imageurl", "image", "photo"),
          interests: pick(row, "interests"), minNights: pick(row, "minnights", "fewestnights"),
          idealNights: pick(row, "idealnights", "daypriority", "usualnights"), maxNights: pick(row, "maxnights", "mostnights"),
          popularity: pick(row, "popularity"), isFeatured: pick(row, "featured", "isfeatured"),
          sortOrder: pick(row, "sortorder", "order"), isVisible: pick(row, "visible", "isvisible", "active") ?? true,
        });
        const existing = findCity(input.name);
        if (existing) { await db.cities.update({ where: { Id: existing.Id }, data: cityData(input) }); result.updated++; }
        else { cities.push(await db.cities.create({ data: { Id: id(), ...cityData(input), CreatedAtUtc: now() } })); result.created++; }
      } else if (type === "activities") {
        const city = findCity(pick(row, "city", "destination"));
        if (!city) throw new Error(`Destination "${pick(row, "city", "destination") ?? ""}" was not found. Import destinations first.`);
        const input = parse(activityInput, {
          title: pick(row, "name", "title", "activity"), cityId: city.Id, category: pick(row, "interest", "category"),
          durationHours: pick(row, "durationhours", "hours", "duration"), priceUsd: pick(row, "priceusd", "price"),
          description: pick(row, "description"), imageUrl: pick(row, "imageurl", "image", "photo"),
          latitude: pick(row, "latitude", "lat"), longitude: pick(row, "longitude", "lng", "lon"),
          locationVerified: pick(row, "locationverified", "verified") ?? true, tags: pick(row, "tags"),
          provider: pick(row, "provider"), partnerUrl: pick(row, "partnerurl", "partnerpage"), trackingLink: pick(row, "trackinglink", "affiliatelink"),
          whyChosen: pick(row, "whychosen", "why"), rank: pick(row, "rank"), lastCheckedAt: pick(row, "lastchecked", "lastcheckedat"),
          isVisible: pick(row, "visible", "isvisible", "active") ?? true,
        });
        const existing = await db.cityActivities.findFirst({ where: { CityId: city.Id, Name: { equals: input.title, mode: "insensitive" } } });
        const data = await activityData(input);
        if (existing) { await db.cityActivities.update({ where: { Id: existing.Id }, data }); result.updated++; }
        else { await db.cityActivities.create({ data: { Id: id(), ...data, CreatedAtUtc: now() } }); result.created++; }
      } else if (type === "interests") {
        const input = parse(interestInput, { name: pick(row, "name", "interest"), description: pick(row, "description"),
          imageUrl: pick(row, "imageurl", "image"), domainKey: pick(row, "domainkey", "maincategory") ?? "adventure_wildlife",
          sortOrder: pick(row, "sortorder", "order"), isVisible: pick(row, "visible", "isvisible") ?? true });
        const existing = await db.interest.findFirst({ where: { name: { equals: input.name, mode: "insensitive" } } });
        if (existing) { await db.interest.update({ where: { id: existing.id }, data: input }); result.updated++; }
        else { await db.interest.create({ data: { id: id(), ...input } }); result.created++; }
      } else if (type === "partners") {
        const input = parse(partnerInput, { name: pick(row, "name", "partner"), role: pick(row, "role"), website: pick(row, "website", "url"),
          logoUrl: pick(row, "logourl", "logo"), description: pick(row, "description"),
          sortOrder: pick(row, "sortorder", "order"), isVisible: pick(row, "visible", "isvisible") ?? true });
        const existing = await db.partner.findFirst({ where: { name: { equals: input.name, mode: "insensitive" } } });
        if (existing) { await db.partner.update({ where: { id: existing.id }, data: input }); result.updated++; }
        else { await db.partner.create({ data: { id: id(), ...input } }); result.created++; }
      } else { res.status(400).json({ message: "Unknown import type." }); return; }
    } catch (error) {
      result.errors.push({ row: rowNumber, message: (error as Error).message });
    }
  }
  await audit(req.user!.id, "Imported", type, "csv", null, { created: result.created, updated: result.updated, errors: result.errors.length });
  res.json(result);
}));

/* ------------------------------------------------------------------ */
/* Main categories (domains) and quick switches                         */
/* ------------------------------------------------------------------ */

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

adminCatalogRoutes.patch("/visibility/:type/:id", route(async (req, res) => {
  const type = param(req.params.type), itemId = param(req.params.id);
  if (!z.uuid().safeParse(itemId).success || typeof req.body?.isVisible !== "boolean") {
    res.status(400).json({ message: "Use a valid ID and boolean isVisible value." }); return;
  }
  const isVisible: boolean = req.body.isVisible;
  const data = { IsVisible: isVisible, UpdatedAtUtc: now() };
  if (type === "destinations") await db.cities.update({ where: { Id: itemId }, data });
  else if (type === "activities") await db.cityActivities.update({ where: { Id: itemId }, data });
  else if (type === "packages") await db.agencyPackages.update({ where: { Id: itemId }, data });
  else if (type === "listings") await db.listings.update({ where: { Id: itemId }, data });
  else if (type === "interests") await db.interest.update({ where: { id: itemId }, data: { isVisible } });
  else if (type === "partners") await db.partner.update({ where: { id: itemId }, data: { isVisible } });
  else { res.status(400).json({ message: "Unknown visibility type." }); return; }
  res.json({ id: itemId, type, isVisible });
}));

adminCatalogRoutes.patch("/featured/destinations/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  if (typeof req.body?.isFeatured !== "boolean") { res.status(400).json({ message: "Send isFeatured as true or false." }); return; }
  await db.cities.update({ where: { Id: itemId }, data: { IsFeatured: req.body.isFeatured, UpdatedAtUtc: now() } });
  res.json({ id: itemId, isFeatured: req.body.isFeatured });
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
