/**
 * Car rental (Booking.com cars).
 *
 *   Public  GET /api/travel/cars                         every car on the website, with its destination
 *   Go      GET /api/go/car?car=slug[&pickup=&dropoff=]   one car (dates optional: default a week ahead, 3 days)
 *           GET /api/go/car?destination=slug&pickup=&dropoff=   all cars at that destination
 *   Admin   /api/admin/cars/...                           CRUD, read a pasted link, link format, test (Admin only)
 *
 * Visitors only send a page address and dates (never a link), so this is not an open redirect, and
 * tracking values are only added on the server when someone clicks.
 */
import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { id, now, param, route, error } from "../lib/core";
import { requireRole } from "../middleware/auth";
import { rateLimit } from "../lib/rateLimit";
import { isAllowedImageUrl, normalizeImageUrl } from "../lib/imageUrl";
import { slugify } from "../lib/slug";
import { trackingConfig } from "../lib/affiliate";
import { CAR_MAX_DAYS_AHEAD, CAR_MAX_RENTAL_DAYS, carLink, carSearchUrl, defaultCarDates, carLinkMode, checkCarDates, readCarLink, setCarLinkMode, type CarPlace } from "../lib/cars";

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;
const BOT = /bot|crawler|spider|crawling|preview|facebookexternalhit|slurp|bingpreview|headless/i;
export const CAR_CATEGORIES = ["Car", "SUV / 4x4", "Van", "Minibus", "Bus", "Shuttle"] as const;

type CarRow = NonNullable<Awaited<ReturnType<typeof db.carRental.findFirst>>>;
type City = { Id: string; Name: string; Slug: string | null; Region: string | null; ImageUrl: string; Gallery: string[] };
const cityImage = (city: City) => [city.ImageUrl, ...city.Gallery].map((item) => item?.trim()).find(Boolean) ?? "";
const publicCar = (car: CarRow, city: City) => ({
  slug: car.slug, name: car.name, category: car.category, carClass: car.carClass, seats: car.seats, bags: car.bags,
  transmission: car.transmission, supplier: car.supplier, pickupPoint: car.pickupPoint, image: car.imageUrl,
  destination: { slug: city.Slug ?? "", name: city.Name, region: city.Region ?? "", image: cityImage(city) },
});
const place = (car: Pick<CarRow, "pickupLat" | "pickupLng" | "pickupName" | "vehicleId">): CarPlace =>
  ({ lat: car.pickupLat, lng: car.pickupLng, name: car.pickupName, vehicleId: car.vehicleId });

/* ---------------- Public ---------------- */

export const carPublicRoutes = Router();

carPublicRoutes.get("/cars", route(async (_req, res) => {
  const rows = await db.carRental.findMany({ where: { isVisible: true, city: { IsVisible: true, Slug: { not: null } } },
    include: { city: { select: { Id: true, Name: true, Slug: true, Region: true, ImageUrl: true, Gallery: true } } }, orderBy: [{ rank: "asc" }, { name: "asc" }] });
  res.set("Cache-Control", "public, max-age=60");
  res.json({ cars: rows.map((row) => publicCar(row, row.city)), maxDaysAhead: CAR_MAX_DAYS_AHEAD, maxRentalDays: CAR_MAX_RENTAL_DAYS, categories: CAR_CATEGORIES });
}));

/* ---------------- Go (click) ---------------- */

export const carGoRoutes = Router();
carGoRoutes.use(rateLimit(Number(process.env.GO_API_RATE_LIMIT_PER_MIN) || 3000, 60_000));
const cleanFrom = (value: unknown) => { const text = String(value ?? ""); return /^\/[a-z0-9\-/]{0,150}$/i.test(text) ? text : ""; };

carGoRoutes.get("/", route(async (req, res) => {
  // Without dates, a week from today for three days; the visitor can change them on Booking.com.
  const [defaultPickUp, defaultDropOff] = defaultCarDates();
  const pickUp = String(req.query.pickup ?? "") || defaultPickUp;
  const dropOff = String(req.query.dropoff ?? "") || defaultDropOff;
  const problem = checkCarDates(pickUp, dropOff);
  if (problem) error(400, problem);

  const carSlug = String(req.query.car ?? "").toLowerCase();
  const destinationSlug = String(req.query.destination ?? "").toLowerCase();
  let target: { place: CarPlace; itemId: string; itemName: string; sid: string; withVehicle: boolean };
  if (SLUG.test(carSlug)) {
    const car = await db.carRental.findFirst({ where: { slug: carSlug, isVisible: true }, include: { city: { select: { Name: true } } } });
    if (!car) error(404, "This car is not available.");
    target = { place: place(car), itemId: car.id, itemName: `${car.name} · ${car.city.Name}`, sid: `lts-car-${car.slug}`.slice(0, 64), withVehicle: true };
  } else if (SLUG.test(destinationSlug)) {
    const city = await db.cities.findFirst({ where: { Slug: destinationSlug, IsVisible: true } });
    if (!city) error(404, "This destination is not available.");
    const first = await db.carRental.findFirst({ where: { cityId: city.Id, isVisible: true }, orderBy: [{ rank: "asc" }] });
    const lat = first?.pickupLat ?? city.Latitude, lng = first?.pickupLng ?? city.Longitude;
    if (lat == null || lng == null) error(404, "Car hire is not set up for this destination yet.");
    target = { place: { lat, lng, name: first?.pickupName || city.Name, vehicleId: "" }, itemId: city.Id,
      itemName: `All cars · ${city.Name}`, sid: `lts-cars-${destinationSlug}`.slice(0, 64), withVehicle: false };
  } else error(400, "Choose a car or a destination.");

  const link = await carLink(target.place, pickUp, dropOff, target.sid, target.withVehicle);
  if (!BOT.test(String(req.headers["user-agent"] ?? "")) && req.query.log !== "0") {
    void db.outboundClick.create({ data: { id: id(), itemType: "car", itemId: target.itemId, itemName: target.itemName.slice(0, 200),
      partnerKey: "booking-cars", tracked: link.tracked, sid: target.sid, fromPage: cleanFrom(req.query.from_page),
      detail: `pickup=${pickUp};dropoff=${dropOff};mode=${link.mode}` } })
      .catch((err: unknown) => console.error("Click log failed:", (err as Error).message));
  }
  res.set("Cache-Control", "no-store");
  res.set("X-Robots-Tag", "noindex, nofollow");
  res.json({ url: link.url, tracked: link.tracked });
}));

/* ---------------- Admin ---------------- */

export const carAdminRoutes = Router();
carAdminRoutes.use("/cars", requireRole("Admin"));

const text = (max: number) => z.preprocess((value) => String(value ?? "").trim(), z.string().max(max));
const optionalInt = (min: number, max: number, label: string) => z.preprocess((value) => value === "" || value == null ? null : value,
  z.coerce.number({ error: `${label} must be a number.` }).int(`${label} must be a whole number.`).min(min, `${label} is too small.`).max(max, `${label} is too large.`).nullable());
const carInput = z.object({
  cityId: z.uuid("Choose the destination."),
  link: z.string().trim().max(5000, "That link is too long.").default(""),
  name: z.string().trim().min(2, "Add the car name, e.g. Toyota Axio.").max(120),
  slug: z.preprocess((value) => String(value ?? "").trim().toLowerCase(), z.string().max(80)
    .refine((value) => !value || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value), "Page address: use lowercase letters, numbers and dashes only.")).default(""),
  category: z.enum(CAR_CATEGORIES).default("Car"),
  carClass: text(60).default(""),
  seats: optionalInt(1, 60, "Seats").default(null),
  bags: optionalInt(0, 40, "Bags").default(null),
  transmission: z.enum(["", "Automatic", "Manual"]).default(""),
  supplier: text(80).default(""),
  pickupPoint: text(160).default(""),
  imageUrl: z.preprocess((value) => normalizeImageUrl(String(value ?? "")), z.string().max(2000)
    .refine(isAllowedImageUrl, "The photo must be an image link (https://…) or an uploaded file.")).default(""),
  note: text(500).default(""),
  rank: z.coerce.number().int().min(0).max(9999).default(0),
  isVisible: z.boolean().default(true),
});

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) error(400, result.error.issues[0]?.message ?? "Please check the form.");
  return result.data;
}
const uuid = (value: string) => { if (!z.uuid().safeParse(value).success) error(404, "Not found."); return value; };
async function audit(actor: string, action: string, entityId: string, before: unknown, after: unknown) {
  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: actor, ActorRole: "Admin", Action: action,
    EntityName: "CarRental", EntityId: entityId, BeforeJson: before == null ? null : JSON.stringify(before),
    AfterJson: after == null ? null : JSON.stringify(after), Source: "Admin console" } });
}
async function uniqueSlug(wanted: string, selfId?: string) {
  const base = wanted || "car";
  for (let n = 1; n < 500; n++) {
    const candidate = n === 1 ? base : `${base.slice(0, 75)}-${n}`;
    const taken = await db.carRental.findFirst({ where: { slug: candidate, NOT: selfId ? { id: selfId } : undefined }, select: { id: true } });
    if (!taken) return candidate;
  }
  error(409, "Could not create a unique page address.");
}
async function toData(input: z.infer<typeof carInput>, current?: CarRow) {
  const found = input.link ? readCarLink(input.link) : current ? place(current) : null;
  if (!found) error(400, "Paste a Booking.com car link (https://cars.booking.com/package/deal/…).");
  const city = await db.cities.findUnique({ where: { Id: input.cityId }, select: { Id: true, Name: true } });
  if (!city) error(400, "Choose the destination.");
  const { link: _link, ...rest } = input;
  return { city, data: { ...rest, pickupLat: found.lat, pickupLng: found.lng, pickupName: found.name, vehicleId: found.vehicleId } };
}
/** The admin form shows the link again, rebuilt for a sample date (it never stores a dated link). */
function sampleDates() {
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  return [`${day(30)}T10:00`, `${day(33)}T10:00`] as const;
}
const adminJson = (row: CarRow & { city?: { Name: string; Slug: string | null } }) => {
  const [pickUp, dropOff] = sampleDates();
  return { ...row, cityName: row.city?.Name ?? "", citySlug: row.city?.Slug ?? "", sampleLink: carSearchUrl(place(row), pickUp, dropOff) };
};

carAdminRoutes.get("/cars", route(async (_req, res) => {
  const [rows, cities, mode, config, clicks] = await Promise.all([
    db.carRental.findMany({ include: { city: { select: { Name: true, Slug: true } } }, orderBy: [{ rank: "asc" }, { name: "asc" }] }),
    db.cities.findMany({ where: { Slug: { not: null } }, select: { Id: true, Name: true, Region: true, IsVisible: true }, orderBy: { Name: "asc" } }),
    carLinkMode(), trackingConfig(),
    db.outboundClick.count({ where: { itemType: "car", createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) } } }),
  ]);
  res.set("Cache-Control", "no-store");
  res.json({ cars: rows.map(adminJson), destinations: cities.map((c) => ({ id: c.Id, name: c.Name, region: c.Region ?? "", isVisible: c.IsVisible })),
    categories: CAR_CATEGORIES, clicks30d: clicks,
    settings: { linkMode: mode, aid: config.aids.booking?.aid ?? "", pidSet: /^\d{4,12}$/.test(config.pid), bookingEnabled: config.aids.booking?.enabled ?? true } });
}));

carAdminRoutes.post("/cars/read-link", route(async (req, res) => {
  const { url } = parse(z.object({ url: z.string().max(5000) }), req.body);
  const found = readCarLink(url);
  if (!found) error(400, "Paste a Booking.com car link (https://cars.booking.com/package/deal/…).");
  const near = await db.cities.findMany({ where: { Slug: { not: null } }, select: { Id: true, Name: true, Latitude: true, Longitude: true } });
  const nearest = near.map((c) => ({ id: c.Id, name: c.Name, d: Math.hypot(c.Latitude - found.lat, (c.Longitude - found.lng) * Math.cos(found.lat * Math.PI / 180)) }))
    .sort((a, b) => a.d - b.d)[0];
  res.json({ ...found, suggestedCityId: nearest && nearest.d < 0.25 ? nearest.id : null, suggestedCityName: nearest && nearest.d < 0.25 ? nearest.name : null });
}));

carAdminRoutes.post("/cars", route(async (req, res) => {
  const input = parse(carInput, req.body);
  const { city, data } = await toData(input);
  const slug = await uniqueSlug(data.slug || slugify(`${data.name} ${city.Name}`).slice(0, 80));
  const created = await db.carRental.create({ data: { id: id(), ...data, slug }, include: { city: { select: { Name: true, Slug: true } } } });
  await audit(req.user!.id, "Added", created.id, null, { name: created.name, city: city.Name });
  res.status(201).json(adminJson(created));
}));

carAdminRoutes.put("/cars/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const before = await db.carRental.findUnique({ where: { id: itemId } });
  if (!before) error(404, "This car was not found.");
  const input = parse(carInput, req.body);
  const { data } = await toData(input, before);
  const slug = await uniqueSlug(data.slug || before.slug, itemId);
  const updated = await db.carRental.update({ where: { id: itemId }, data: { ...data, slug, updatedAt: now() }, include: { city: { select: { Name: true, Slug: true } } } });
  await audit(req.user!.id, "Modified", itemId, before, updated);
  res.json(adminJson(updated));
}));

carAdminRoutes.patch("/cars/:id/visibility", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const { isVisible } = parse(z.object({ isVisible: z.boolean() }), req.body);
  const updated = await db.carRental.update({ where: { id: itemId }, data: { isVisible, updatedAt: now() } }).catch(() => error(404, "This car was not found."));
  await audit(req.user!.id, "Modified", itemId, null, { isVisible });
  res.json({ id: updated.id, isVisible: updated.isVisible });
}));

carAdminRoutes.delete("/cars/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const before = await db.carRental.findUnique({ where: { id: itemId } });
  if (!before) error(404, "This car was not found.");
  await db.carRental.delete({ where: { id: itemId } });
  await audit(req.user!.id, "Deleted", itemId, before, null);
  res.json({ deleted: true });
}));

carAdminRoutes.put("/cars/settings/link-mode", route(async (req, res) => {
  const { linkMode } = parse(z.object({ linkMode: z.enum(["cj", "direct"]) }), req.body);
  await setCarLinkMode(linkMode);
  await audit(req.user!.id, "Modified", "car-settings", null, { linkMode });
  res.json({ saved: true });
}));

/** Shows exactly where a visitor would be sent for a car and dates, without logging a click. */
carAdminRoutes.post("/cars/:id/test", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const { pickup, dropoff } = parse(z.object({ pickup: z.string().max(16), dropoff: z.string().max(16) }), req.body);
  const problem = checkCarDates(pickup, dropoff);
  if (problem) error(400, problem);
  const car = await db.carRental.findUnique({ where: { id: itemId } });
  if (!car) error(404, "This car was not found.");
  res.json(await carLink(place(car), pickup, dropoff, `lts-car-${car.slug}`.slice(0, 64)));
}));
