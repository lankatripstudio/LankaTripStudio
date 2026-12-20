/**
 * Admin: hotels, bookable activities (tours), affiliate settings and click report.
 */
import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { id, money, now, param, route, error } from "../lib/core";
import { requireRole } from "../middleware/auth";
import { readSiteText, siteTextInput, writeSiteText } from "../lib/siteText";
import { isAllowedImageUrl, normalizeImageUrl } from "../lib/imageUrl";
import { slugify } from "../lib/slug";
import { PARTNERS, PARTNER_KEYS, cleanPartnerUrl, clearTrackingCache, commissionLink, detectPartner, sidFor, suggestFromUrl, trackingConfig, type PartnerKey } from "../lib/affiliate";
import type { Prisma } from "../generated/prisma/client";
import { clearPlacesKeyCache, matchHotel, placesKey, searchHotel, nameMatch, km } from "../lib/googlePlaces";

export const adminTravelRoutes = Router();
adminTravelRoutes.use("/travel", requireRole("Admin"));
adminTravelRoutes.use("/affiliate", requireRole("Admin"));
adminTravelRoutes.use("/site-text", requireRole("Admin"));

/* ---------------- Input rules ---------------- */

const blankToNull = (value: unknown) => value === "" || value == null ? null : value;
const text = (max: number) => z.preprocess((value) => String(value ?? "").trim(), z.string().max(max));
const int = (min: number, max: number, fallback: number) => z.preprocess((value) => value === "" || value == null ? fallback : value,
  z.coerce.number({ error: "Use a whole number." }).int("Use a whole number.").min(min).max(max));
const optionalNumber = (min: number, max: number, label: string) => z.preprocess(blankToNull,
  z.coerce.number({ error: `${label} must be a number.` }).min(min, `${label} must be ${min} or more.`).max(max, `${label} must be ${max} or less.`).nullable());
const optionalInt = (min: number, max: number, label: string) => z.preprocess(blankToNull,
  z.coerce.number({ error: `${label} must be a number.` }).int(`${label} must be a whole number.`).min(min).max(max).nullable());
const bool = z.preprocess((value) => typeof value === "string" ? /^(true|yes|1|on)$/i.test(value.trim()) : value, z.boolean());
const slugInput = z.preprocess((value) => String(value ?? "").trim().toLowerCase(), z.string().max(80)
  .refine((value) => !value || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value), "Page address: use lowercase letters, numbers and dashes only."));
const imageList = z.preprocess((value) => Array.isArray(value) ? value : String(value ?? "").split(/\s*\n\s*/),
  z.array(z.preprocess((item) => normalizeImageUrl(String(item ?? "")), z.string().max(2000)))
    .transform((items) => [...new Set(items.filter(Boolean))])
    .refine((items) => items.every(isAllowedImageUrl), "Every photo must be an image link (https://…) or an uploaded file.")
    .refine((items) => items.length <= 20, "Use 20 photos or fewer."));
const tagList = z.preprocess((value) => Array.isArray(value) ? value : String(value ?? "").split(/[;,|]/),
  z.array(z.string().trim().max(60)).transform((items) => [...new Set(items.filter(Boolean))].slice(0, 12)));
const coordinate = (min: number, max: number) => z.preprocess(blankToNull, z.coerce.number().min(min).max(max).nullable());
const destinationIds = z.array(z.uuid()).min(1, "Choose at least one destination.").max(6, "Choose 6 destinations or fewer.");

/** A partner link: cleaned to the plain partner page; must belong to the expected partner. */
const partnerLink = (expected: PartnerKey[]) => z.preprocess((value) => String(value ?? "").trim(), z.string().max(2000))
  .transform((value, ctx) => {
    if (!value) return "";
    const partner = detectPartner(value);
    const clean = cleanPartnerUrl(value);
    if (!partner || !clean || !expected.includes(partner)) {
      ctx.addIssue({ code: "custom", message: `Paste a ${expected.map((key) => PARTNERS[key].name).join(" or ")} link (https://…).` });
      return z.NEVER;
    }
    return clean;
  });
const websiteLink = z.preprocess((value) => String(value ?? "").trim(), z.string().max(2000)
  .refine((value) => !value || /^https:\/\/[^\s/$.?#].[^\s]*$/i.test(value), "The website must start with https://"));

const hotelInput = z.object({
  name: z.string().trim().min(2, "Add the hotel name.").max(160),
  slug: slugInput.default(""),
  destinationIds,
  area: text(120).default(""),
  description: text(4000).default(""),
  whySelected: text(1000).default(""),
  stars: optionalInt(1, 5, "Stars"),
  tier: z.enum(["", "Luxury", "Boutique", "Mid-range", "Budget"]).default(""),
  bookingScore: optionalNumber(0, 10, "Booking.com score"),
  bookingReviews: optionalInt(0, 10_000_000, "Booking.com reviews"),
  agodaScore: optionalNumber(0, 10, "Agoda score"),
  agodaReviews: optionalInt(0, 10_000_000, "Agoda reviews"),
  bookingUrl: partnerLink(["booking"]).default(""),
  agodaUrl: partnerLink(["agoda"]).default(""),
  websiteUrl: websiteLink.default(""),
  images: imageList.default([]),
  latitude: coordinate(5.5, 10),
  longitude: coordinate(79.4, 82),
  rank: int(0, 9999, 0),
  isVisible: bool.default(true),
  reviewNote: text(1000).default(""),
  lastCheckedAt: z.preprocess(blankToNull, z.coerce.date().nullable()).default(null),
}).refine((v) => (v.latitude == null) === (v.longitude == null), { message: "Add both latitude and longitude, or leave both empty." })
  .refine((v) => !v.isVisible || Boolean(v.bookingUrl || v.agodaUrl || v.websiteUrl),
    { message: "Add a Booking.com, Agoda or website link before showing this hotel on the website (or untick Show on website)." });

const tourInput = z.object({
  title: z.string().trim().min(2, "Add the activity name.").max(200),
  slug: slugInput.default(""),
  destinationIds,
  summary: text(400).default(""),
  description: text(6000).default(""),
  whySelected: text(1000).default(""),
  important: text(600).default(""),
  interest: text(80).default(""),
  tags: tagList.default([]),
  duration: text(80).default(""),
  rating: optionalNumber(0, 5, "Rating"),
  reviewCount: optionalInt(0, 10_000_000, "Reviews"),
  priceFromUsd: optionalNumber(0, 100_000, "Price"),
  partnerUrl: partnerLink(["getyourguide"]).default(""),
  images: imageList.default([]),
  latitude: coordinate(5.5, 10),
  longitude: coordinate(79.4, 82),
  rank: int(0, 9999, 0),
  isVisible: bool.default(true),
  reviewNote: text(1000).default(""),
  lastCheckedAt: z.preprocess(blankToNull, z.coerce.date().nullable()).default(null),
}).refine((v) => (v.latitude == null) === (v.longitude == null), { message: "Add both latitude and longitude, or leave both empty." })
  .refine((v) => !v.isVisible || Boolean(v.partnerUrl),
    { message: "Add the GetYourGuide link before showing this activity on the website (or untick Show on website)." });

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) error(400, result.error.issues[0]?.message ?? "Please check the form.");
  return result.data;
}
const uuid = (value: string) => { if (!z.uuid().safeParse(value).success) error(404, "Not found."); return value; };

async function uniqueSlug(model: "hotel" | "tour", wanted: string, selfId?: string) {
  const base = wanted || "item";
  for (let n = 1; n < 500; n++) {
    const candidate = n === 1 ? base : `${base.slice(0, 75)}-${n}`;
    const taken = model === "hotel"
      ? await db.hotel.findFirst({ where: { slug: candidate, NOT: selfId ? { id: selfId } : undefined }, select: { id: true } })
      : await db.tour.findFirst({ where: { slug: candidate, NOT: selfId ? { id: selfId } : undefined }, select: { id: true } });
    if (!taken) return candidate;
  }
  error(409, "Could not create a unique page address.");
}

async function checkDestinations(ids: string[]) {
  const found = await db.cities.count({ where: { Id: { in: ids } } });
  if (found !== new Set(ids).size) error(400, "One of the chosen destinations no longer exists. Reload the page.");
}

async function audit(actor: string, action: string, entity: string, entityId: string, before: unknown, after: unknown) {
  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: actor, ActorRole: "Admin", Action: action,
    EntityName: entity, EntityId: entityId, BeforeJson: before == null ? null : JSON.stringify(before),
    AfterJson: after == null ? null : JSON.stringify(after), Source: "Admin console" } });
}

/* ---------------- JSON ---------------- */

type HotelRow = Prisma.HotelGetPayload<{ include: { destinations: true } }>;
type TourRow = Prisma.TourGetPayload<{ include: { destinations: true } }>;
const orderedIds = (rows: { cityId: string; position: number }[]) => [...rows].sort((a, b) => a.position - b.position).map((row) => row.cityId);

const hotelJson = (h: HotelRow) => ({
  id: h.id, slug: h.slug, name: h.name, destinationIds: orderedIds(h.destinations), area: h.area, description: h.description,
  whySelected: h.whySelected, stars: h.stars, tier: h.tier, bookingScore: h.bookingScore, bookingReviews: h.bookingReviews,
  agodaScore: h.agodaScore, agodaReviews: h.agodaReviews, bookingUrl: h.bookingUrl, agodaUrl: h.agodaUrl, websiteUrl: h.websiteUrl,
  images: h.images, latitude: h.latitude, longitude: h.longitude, rank: h.rank, isVisible: h.isVisible, reviewNote: h.reviewNote,
  source: h.source, lastCheckedAt: h.lastCheckedAt, updatedAt: h.updatedAt,
  googlePlaceId: h.googlePlaceId, googleName: h.googleName, googleStatus: h.googleStatus,
});
const tourJson = (t: TourRow) => ({
  id: t.id, slug: t.slug, title: t.title, destinationIds: orderedIds(t.destinations), summary: t.summary, description: t.description,
  whySelected: t.whySelected, important: t.important, interest: t.interest, tags: t.tags, duration: t.duration, rating: t.rating,
  reviewCount: t.reviewCount, priceFromUsd: t.priceFromUsd == null ? null : money(t.priceFromUsd), partnerUrl: t.partnerUrl,
  images: t.images, latitude: t.latitude, longitude: t.longitude, rank: t.rank, isVisible: t.isVisible, reviewNote: t.reviewNote,
  source: t.source, lastCheckedAt: t.lastCheckedAt, updatedAt: t.updatedAt,
});

/* ---------------- Catalog ---------------- */

adminTravelRoutes.get("/travel/catalog", route(async (_req, res) => {
  const [hotels, tours, cities] = await Promise.all([
    db.hotel.findMany({ include: { destinations: true }, orderBy: [{ rank: "asc" }, { name: "asc" }] }),
    db.tour.findMany({ include: { destinations: true }, orderBy: [{ rank: "asc" }, { title: "asc" }] }),
    db.cities.findMany({ orderBy: [{ VisitRank: "asc" }, { Name: "asc" }], select: { Id: true, Name: true, Slug: true, IsVisible: true, Region: true } }),
  ]);
  res.set("Cache-Control", "no-store");
  res.json({ hotels: hotels.map(hotelJson), tours: tours.map(tourJson),
    destinations: cities.map((c) => ({ id: c.Id, name: c.Name, slug: c.Slug ?? "", region: c.Region, isVisible: c.IsVisible })) });
}));

/* ---------------- Hotels ---------------- */

function hotelData(input: z.infer<typeof hotelInput>) {
  const { destinationIds: _ids, slug: _slug, ...rest } = input;
  return rest;
}
const destinationRows = (ids: string[]) => [...new Set(ids)].map((cityId, position) => ({ cityId, position }));

adminTravelRoutes.post("/travel/hotels", route(async (req, res) => {
  const input = parse(hotelInput, req.body);
  await checkDestinations(input.destinationIds);
  const slug = await uniqueSlug("hotel", input.slug || slugify(input.name));
  const created = await db.hotel.create({ data: { id: id(), slug, ...hotelData(input), source: "Admin console",
    destinations: { create: destinationRows(input.destinationIds) } }, include: { destinations: true } });
  await audit(req.user!.id, "Added", "Hotel", created.id, null, { name: created.name });
  res.status(201).json(hotelJson(created));
}));

adminTravelRoutes.put("/travel/hotels/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const input = parse(hotelInput, req.body);
  await checkDestinations(input.destinationIds);
  const before = await db.hotel.findUniqueOrThrow({ where: { id: itemId }, include: { destinations: true } });
  const slug = input.slug && input.slug !== before.slug ? await uniqueSlug("hotel", input.slug, itemId) : before.slug;
  const updated = await db.$transaction(async (tx) => {
    await tx.hotelDestination.deleteMany({ where: { hotelId: itemId } });
    return tx.hotel.update({ where: { id: itemId }, data: { slug, ...hotelData(input), destinations: { create: destinationRows(input.destinationIds) } },
      include: { destinations: true } });
  });
  await audit(req.user!.id, "Modified", "Hotel", itemId, hotelJson(before), hotelJson(updated));
  res.json(hotelJson(updated));
}));

adminTravelRoutes.delete("/travel/hotels/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const before = await db.hotel.findUniqueOrThrow({ where: { id: itemId }, include: { destinations: true } });
  await db.hotel.delete({ where: { id: itemId } });
  await audit(req.user!.id, "Deleted", "Hotel", itemId, hotelJson(before), null);
  res.json({ id: itemId, deleted: true });
}));

/* ---------------- Activities (tours) ---------------- */

function tourData(input: z.infer<typeof tourInput>) {
  const { destinationIds: _ids, slug: _slug, ...rest } = input;
  return { ...rest, partnerKey: "getyourguide" };
}

adminTravelRoutes.post("/travel/tours", route(async (req, res) => {
  const input = parse(tourInput, req.body);
  await checkDestinations(input.destinationIds);
  const slug = await uniqueSlug("tour", input.slug || slugify(input.title));
  const created = await db.tour.create({ data: { id: id(), slug, ...tourData(input), source: "Admin console",
    destinations: { create: destinationRows(input.destinationIds) } }, include: { destinations: true } });
  await audit(req.user!.id, "Added", "Activity", created.id, null, { title: created.title });
  res.status(201).json(tourJson(created));
}));

adminTravelRoutes.put("/travel/tours/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const input = parse(tourInput, req.body);
  await checkDestinations(input.destinationIds);
  const before = await db.tour.findUniqueOrThrow({ where: { id: itemId }, include: { destinations: true } });
  const slug = input.slug && input.slug !== before.slug ? await uniqueSlug("tour", input.slug, itemId) : before.slug;
  const updated = await db.$transaction(async (tx) => {
    await tx.tourDestination.deleteMany({ where: { tourId: itemId } });
    return tx.tour.update({ where: { id: itemId }, data: { slug, ...tourData(input), destinations: { create: destinationRows(input.destinationIds) } },
      include: { destinations: true } });
  });
  await audit(req.user!.id, "Modified", "Activity", itemId, tourJson(before), tourJson(updated));
  res.json(tourJson(updated));
}));

adminTravelRoutes.delete("/travel/tours/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const before = await db.tour.findUniqueOrThrow({ where: { id: itemId }, include: { destinations: true } });
  await db.tour.delete({ where: { id: itemId } });
  await audit(req.user!.id, "Deleted", "Activity", itemId, tourJson(before), null);
  res.json({ id: itemId, deleted: true });
}));

adminTravelRoutes.patch("/travel/:type/:id/visibility", route(async (req, res) => {
  const type = param(req.params.type);
  const itemId = uuid(param(req.params.id));
  const isVisible = parse(z.object({ isVisible: z.boolean() }), req.body).isVisible;
  if (type === "hotels") {
    const hotel = await db.hotel.findUniqueOrThrow({ where: { id: itemId } });
    if (isVisible && !hotel.bookingUrl && !hotel.agodaUrl && !hotel.websiteUrl) error(400, "Add a Booking.com, Agoda or website link before showing this hotel.");
    await db.hotel.update({ where: { id: itemId }, data: { isVisible } });
  } else if (type === "tours") {
    const tour = await db.tour.findUniqueOrThrow({ where: { id: itemId } });
    if (isVisible && !tour.partnerUrl) error(400, "Add the GetYourGuide link before showing this activity.");
    await db.tour.update({ where: { id: itemId }, data: { isVisible } });
  } else error(404, "Not found.");
  await audit(req.user!.id, isVisible ? "Shown" : "Hidden", type === "hotels" ? "Hotel" : "Activity", itemId, null, { isVisible });
  res.json({ id: itemId, isVisible });
}));

/* ---------------- Website text ---------------- */

adminTravelRoutes.get("/site-text", route(async (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ text: await readSiteText() });
}));

adminTravelRoutes.put("/site-text", route(async (req, res) => {
  const { text } = parse(z.object({ text: siteTextInput }), req.body);
  const saved = await writeSiteText(text);
  await audit(req.user!.id, "Modified", "WebsiteText", "site", null, { edited: Object.keys(saved).length });
  res.json({ text: saved });
}));

/* ---------------- Affiliate settings ---------------- */

const NUMBER = /^\d{4,12}$/;

adminTravelRoutes.get("/affiliate", route(async (_req, res) => {
  const config = await trackingConfig();
  const programs = await db.affiliateProgram.findMany();
  res.set("Cache-Control", "no-store");
  res.json({
    pid: config.pid, clickDomain: config.clickDomain, impressions: config.impressions,
    programs: PARTNER_KEYS.map((key) => {
      const row = programs.find((program) => program.partnerKey === key);
      return { partnerKey: key, name: PARTNERS[key].name, advertiserId: row?.advertiserId || PARTNERS[key].advertiserId,
        aid: config.aids[key]?.aid ?? "", enabled: row ? row.enabled : true, kind: PARTNERS[key].kind,
        ready: NUMBER.test(config.pid) && NUMBER.test(config.aids[key]?.aid ?? "") && (row ? row.enabled : true) };
    }),
  });
}));

const affiliateInput = z.object({
  pid: z.string().trim().refine((value) => value === "" || NUMBER.test(value), "The PID is a number from your CJ account."),
  impressions: z.boolean().optional(),
  programs: z.array(z.object({
    partnerKey: z.enum(PARTNER_KEYS as [PartnerKey, ...PartnerKey[]]),
    aid: z.string().trim().refine((value) => value === "" || NUMBER.test(value), "An AID is a number from a CJ link."),
    advertiserId: z.string().trim().max(20).default(""),
    enabled: z.boolean().default(true),
  })),
});

adminTravelRoutes.put("/affiliate", route(async (req, res) => {
  const input = parse(affiliateInput, req.body);
  await db.$transaction([
    db.appSetting.upsert({ where: { key: "cj.pid" }, create: { key: "cj.pid", value: input.pid }, update: { value: input.pid } }),
    ...(input.impressions === undefined ? [] : [db.appSetting.upsert({ where: { key: "cj.impressions" },
      create: { key: "cj.impressions", value: input.impressions ? "on" : "off" }, update: { value: input.impressions ? "on" : "off" } })]),
    ...input.programs.map((program) => db.affiliateProgram.upsert({ where: { partnerKey: program.partnerKey },
      create: { partnerKey: program.partnerKey, name: PARTNERS[program.partnerKey].name, aid: program.aid,
        advertiserId: program.advertiserId || PARTNERS[program.partnerKey].advertiserId, enabled: program.enabled },
      update: { aid: program.aid, advertiserId: program.advertiserId || PARTNERS[program.partnerKey].advertiserId, enabled: program.enabled } })),
  ]);
  clearTrackingCache();
  // Never write the values themselves to the audit log.
  await audit(req.user!.id, "Modified", "AffiliateSettings", "cj", null, { changed: true });
  res.json({ saved: true });
}));

/** Shows what a pasted partner link becomes: the partner, the cleaned link and our commission link. */
adminTravelRoutes.post("/affiliate/preview", route(async (req, res) => {
  const { url, kind, exceptId } = parse(z.object({ url: z.string().trim().max(2000), kind: z.enum(["hotel", "activity", "any"]).default("any"),
    exceptId: z.string().optional() }), req.body);
  const partner = detectPartner(url);
  if (!url) { res.json({ ok: false, message: "" }); return; }
  if (!partner) { res.json({ ok: false, message: "This is not a Booking.com, Agoda or GetYourGuide link." }); return; }
  if (kind !== "any" && PARTNERS[partner].kind !== kind) {
    res.json({ ok: false, partner, message: kind === "hotel" ? "Use a Booking.com or Agoda hotel link here." : "Use a GetYourGuide activity link here." });
    return;
  }
  const cleanUrl = cleanPartnerUrl(url)!;
  const suggestion = suggestFromUrl(cleanUrl);
  const link = await commissionLink(cleanUrl, sidFor("preview", slugify(suggestion.name || "item", 40)), partner);
  // Already in the catalog?
  const exclude = exceptId && z.uuid().safeParse(exceptId).success ? { NOT: { id: exceptId } } : {};
  const duplicate = partner === "getyourguide"
    ? await db.tour.findFirst({ where: { partnerUrl: cleanUrl, ...exclude }, select: { title: true, slug: true } })
    : await db.hotel.findFirst({ where: { OR: [{ bookingUrl: cleanUrl }, { agodaUrl: cleanUrl }], ...exclude }, select: { name: true, slug: true } });
  let destinationId: string | null = null;
  if (suggestion.place) {
    const city = await db.cities.findFirst({ where: { Name: { equals: suggestion.place, mode: "insensitive" } }, select: { Id: true } });
    destinationId = city?.Id ?? null;
  }
  res.set("Cache-Control", "no-store");
  res.json({ ok: true, partner, partnerName: PARTNERS[partner].name, cleanUrl, changed: cleanUrl !== url,
    commissionLink: link?.tracked ? link.url : null, tracked: Boolean(link?.tracked), missing: link?.missing ?? [],
    suggestion: { ...suggestion, destinationId },
    duplicate: duplicate ? { name: "title" in duplicate ? duplicate.title : duplicate.name, slug: duplicate.slug } : null });
}));

/** Click report: totals by partner and the most-clicked items. */
adminTravelRoutes.get("/affiliate/clicks", route(async (req, res) => {
  const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
  const since = new Date(Date.now() - days * 86_400_000);
  const [byPartner, byItem, total, byDay] = await Promise.all([
    db.outboundClick.groupBy({ by: ["partnerKey", "tracked"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
    db.outboundClick.groupBy({ by: ["itemType", "itemId", "itemName"], where: { createdAt: { gte: since } }, _count: { _all: true },
      orderBy: { _count: { itemId: "desc" } }, take: 20 }),
    db.outboundClick.count({ where: { createdAt: { gte: since } } }),
    db.$queryRaw<{ day: Date; clicks: bigint }[]>`SELECT date_trunc('day', "createdAt") AS day, count(*) AS clicks FROM outbound_clicks WHERE "createdAt" >= ${since} GROUP BY 1 ORDER BY 1`,
  ]);
  res.set("Cache-Control", "no-store");
  res.json({ days, total,
    byPartner: byPartner.map((row) => ({ partnerKey: row.partnerKey, tracked: row.tracked, clicks: row._count._all })),
    topItems: byItem.map((row) => ({ type: row.itemType, id: row.itemId, name: row.itemName, clicks: row._count._all })),
    byDay: byDay.map((row) => ({ day: row.day.toISOString().slice(0, 10), clicks: Number(row.clicks) })) });
}));

/* ---------------- Google photos ---------------- */

adminTravelRoutes.get("/affiliate/google", route(async (_req, res) => {
  const key = await placesKey();
  const [matched, check, none, total] = await Promise.all([
    db.hotel.count({ where: { googleStatus: "matched" } }), db.hotel.count({ where: { googleStatus: "check" } }),
    db.hotel.count({ where: { googleStatus: "none" } }), db.hotel.count(),
  ]);
  res.set("Cache-Control", "no-store");
  res.json({ hasKey: Boolean(key), keyEnd: key ? key.slice(-4) : "", matched, check, none, total, job: matchJob });
}));

adminTravelRoutes.put("/affiliate/google", route(async (req, res) => {
  const { key } = parse(z.object({ key: z.string().trim().max(200).refine((v) => v === "" || /^[\w-]{20,}$/.test(v), "That doesn't look like a Google API key.") }), req.body);
  await db.appSetting.upsert({ where: { key: "google.placesKey" }, create: { key: "google.placesKey", value: key }, update: { value: key } });
  clearPlacesKeyCache();
  await audit(req.user!.id, "Modified", "GooglePlacesKey", "google", null, { changed: true });
  res.json({ saved: true });
}));

/** Search Google for one hotel (admin picks the right result). */
adminTravelRoutes.post("/travel/hotels/:id/google-search", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const hotel = await db.hotel.findUniqueOrThrow({ where: { id: itemId }, include: { destinations: { include: { city: true } } } });
  const city = [...hotel.destinations].sort((a, b) => a.position - b.position)[0]?.city;
  const { query } = parse(z.object({ query: z.string().trim().max(200).optional() }), req.body ?? {});
  const candidates = await searchHotel(query || `${hotel.name}, ${hotel.area || city?.Name || ""}, Sri Lanka`, city ? { lat: city.Latitude, lng: city.Longitude } : undefined);
  res.json(candidates.map((c) => ({ ...c, nameScore: Math.round(nameMatch(hotel.name, c.name) * 100),
    distanceKm: city ? Math.round(km({ lat: city.Latitude, lng: city.Longitude }, { lat: c.lat, lng: c.lng })) : null })));
}));

adminTravelRoutes.put("/travel/hotels/:id/google", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const input = parse(z.object({ placeId: z.string().trim().max(300).regex(/^[\w-]*$/, "Invalid place."), name: z.string().trim().max(300).default("") }), req.body);
  const updated = await db.hotel.update({ where: { id: itemId }, include: { destinations: true },
    data: { googlePlaceId: input.placeId, googleName: input.placeId ? input.name : "", googleStatus: input.placeId ? "matched" : "none" } });
  await audit(req.user!.id, "Modified", "HotelGooglePhotos", itemId, null, { placeId: input.placeId, name: input.name });
  res.json(hotelJson(updated));
}));

/** Matches every hotel that has not been matched yet. Runs in the background; poll GET /affiliate/google. */
let matchJob: { running: boolean; done: number; total: number; matched: number; check: number; none: number; errors: number; lastError: string } =
  { running: false, done: 0, total: 0, matched: 0, check: 0, none: 0, errors: 0, lastError: "" };

adminTravelRoutes.post("/travel/hotels/google-match-all", route(async (req, res) => {
  if (matchJob.running) { res.json(matchJob); return; }
  if (!(await placesKey())) error(400, "Add the Google Places API key first.");
  const { redo } = parse(z.object({ redo: z.boolean().default(false) }), req.body ?? {});
  const hotels = await db.hotel.findMany({ where: redo ? { NOT: { googleStatus: "matched" } } : { googleStatus: "" },
    include: { destinations: { include: { city: true } } }, orderBy: { rank: "asc" } });
  matchJob = { running: true, done: 0, total: hotels.length, matched: 0, check: 0, none: 0, errors: 0, lastError: "" };
  const actor = req.user!.id;
  void (async () => {
    for (const hotel of hotels) {
      const city = [...hotel.destinations].sort((a, b) => a.position - b.position)[0]?.city;
      try {
        if (!city) throw new Error("No destination");
        const result = await matchHotel(hotel, { name: city.Name, lat: city.Latitude, lng: city.Longitude });
        await db.hotel.update({ where: { id: hotel.id }, data: { googleStatus: result.status,
          googlePlaceId: result.best?.id ?? "", googleName: result.best?.name ?? "" } });
        matchJob[result.status]++;
      } catch (err) {
        matchJob.errors++; matchJob.lastError = (err as Error).message;
        if (/API key|PERMISSION|billing|not been used|disabled/i.test(matchJob.lastError)) break;
      }
      matchJob.done++;
      await new Promise((r) => setTimeout(r, 120));
    }
    matchJob.running = false;
    await audit(actor, "Modified", "HotelGooglePhotos", "bulk", null, { ...matchJob });
  })();
  res.json(matchJob);
}));
