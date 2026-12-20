/**
 * Flights (Booking.com flights, powered by KAYAK).
 *
 *   Public  GET /api/travel/flights                 popular routes (no links, no tracking values)
 *           GET /api/travel/flights/:slug           one route
 *           GET /api/travel/airports?q=colombo      airport search for the flight form
 *   Go      GET /api/go/flight?from=&to=&date=&route=&from_page=
 *           checks everything, builds the tracked search link, logs the click (no personal data)
 *   Admin   /api/admin/flights/...                  routes CRUD + link settings (Admin only)
 *
 * The visitor never sends a link, only 3-letter airport codes and a date, so this cannot be used as
 * an open redirect, and tracking values are only ever added on the server at click time.
 */
import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { id, now, param, route, error } from "../lib/core";
import { requireRole } from "../middleware/auth";
import { rateLimit } from "../lib/rateLimit";
import { findAirport, searchAirports, IATA, type Airport } from "../lib/airports";
import { checkDate, checkRoute, flightLink, flightLinkMode, setFlightLinkMode, FLIGHT_BASE, MAX_DAYS_AHEAD } from "../lib/flights";
import { isAllowedImageUrl, normalizeImageUrl } from "../lib/imageUrl";
import { slugify } from "../lib/slug";
import { trackingConfig } from "../lib/affiliate";

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;
const BOT = /bot|crawler|spider|crawling|preview|facebookexternalhit|slurp|bingpreview|headless/i;
const NIL = "00000000-0000-0000-0000-000000000000";

const airportJson = (airport: Airport | null, code: string) => airport
  ? { code: airport.code, name: airport.name, city: airport.city, country: airport.country, countryCode: airport.countryCode, kind: airport.kind }
  : { code, name: code, city: code, country: "", countryCode: "", kind: "medium" as const };

type RouteRow = NonNullable<Awaited<ReturnType<typeof db.flightRoute.findFirst>>>;
const publicRoute = (row: RouteRow) => ({
  slug: row.slug, title: row.title, summary: row.summary, description: row.description,
  tips: row.tips.split(/\n+/).map((tip) => tip.trim()).filter(Boolean), image: row.imageUrl,
  origin: airportJson(findAirport(row.originIata), row.originIata), destination: airportJson(findAirport(row.destinationIata), row.destinationIata),
});

/* ---------------- Public ---------------- */

export const flightPublicRoutes = Router();

flightPublicRoutes.get("/flights", route(async (_req, res) => {
  const rows = await db.flightRoute.findMany({ where: { isVisible: true }, orderBy: [{ rank: "asc" }, { title: "asc" }] });
  res.set("Cache-Control", "public, max-age=60");
  res.json({ routes: rows.map(publicRoute), maxDaysAhead: MAX_DAYS_AHEAD });
}));

flightPublicRoutes.get("/flights/:slug", route(async (req, res) => {
  const slug = param(req.params.slug).toLowerCase();
  if (!SLUG.test(slug)) error(404, "Not found.");
  const row = await db.flightRoute.findFirst({ where: { slug, isVisible: true } });
  if (!row) error(404, "This flight route is not available.");
  res.set("Cache-Control", "public, max-age=60");
  res.json({ route: publicRoute(row), maxDaysAhead: MAX_DAYS_AHEAD });
}));

flightPublicRoutes.get("/airports", rateLimit(240, 60_000), route(async (req, res) => {
  const q = String(req.query.q ?? "").slice(0, 60);
  res.set("Cache-Control", "public, max-age=3600");
  res.json({ airports: searchAirports(q, 8).map((airport) => airportJson(airport, airport.code)) });
}));

/* ---------------- Go (click) ---------------- */

export const flightGoRoutes = Router();
flightGoRoutes.use(rateLimit(Number(process.env.GO_API_RATE_LIMIT_PER_MIN) || 3000, 60_000));

const cleanFrom = (value: unknown) => { const text = String(value ?? ""); return /^\/[a-z0-9\-/]{0,150}$/i.test(text) ? text : ""; };

flightGoRoutes.get("/", route(async (req, res) => {
  const from = String(req.query.from ?? "").trim().toUpperCase();
  const to = String(req.query.to ?? "").trim().toUpperCase();
  const date = String(req.query.date ?? "").trim();
  const problem = checkRoute(from, to) ?? checkDate(date);
  if (problem) error(400, problem);

  const routeSlug = String(req.query.route ?? "").toLowerCase();
  const saved = SLUG.test(routeSlug) ? await db.flightRoute.findFirst({ where: { slug: routeSlug, isVisible: true } }) : null;
  const matches = saved && saved.originIata === from && saved.destinationIata === to ? saved : null;

  const sid = `lts-flt-${from}-${to}`.toLowerCase();
  const link = await flightLink(from, to, date, sid);

  if (!BOT.test(String(req.headers["user-agent"] ?? "")) && req.query.log !== "0") {
    void db.outboundClick.create({ data: { id: id(), itemType: "flight", itemId: matches?.id ?? NIL,
      itemName: `${from} → ${to}${matches ? ` · ${matches.title}` : ""}`.slice(0, 200), partnerKey: "booking-flights",
      tracked: link.tracked, sid, fromPage: cleanFrom(req.query.from_page), detail: `date=${date};mode=${link.mode}` } })
      .catch((err: unknown) => console.error("Click log failed:", (err as Error).message));
  }
  res.set("Cache-Control", "no-store");
  res.set("X-Robots-Tag", "noindex, nofollow");
  res.json({ url: link.url, tracked: link.tracked });
}));

/* ---------------- Admin ---------------- */

export const flightAdminRoutes = Router();
flightAdminRoutes.use("/flights", requireRole("Admin"));

const iata = (label: string) => z.preprocess((value) => String(value ?? "").trim().toUpperCase(),
  z.string().regex(IATA, `${label}: use a 3-letter airport code, for example CMB.`)
    .refine((code) => Boolean(findAirport(code)), `${label}: this airport code is not in the airport list.`));
const text = (max: number) => z.preprocess((value) => String(value ?? "").trim(), z.string().max(max));
const routeInput = z.object({
  originIata: iata("From"),
  destinationIata: iata("To"),
  title: text(120).default(""),
  slug: z.preprocess((value) => String(value ?? "").trim().toLowerCase(), z.string().max(80)
    .refine((value) => !value || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value), "Page address: use lowercase letters, numbers and dashes only.")).default(""),
  summary: text(240).default(""),
  description: text(3000).default(""),
  tips: text(1500).default(""),
  imageUrl: z.preprocess((value) => normalizeImageUrl(String(value ?? "")), z.string().max(2000)
    .refine(isAllowedImageUrl, "The photo must be an image link (https://…) or an uploaded file.")).default(""),
  rank: z.coerce.number().int().min(0).max(9999).default(0),
  isVisible: z.boolean().default(true),
}).refine((v) => v.originIata !== v.destinationIata, { message: "From and To must be different airports." });

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) error(400, result.error.issues[0]?.message ?? "Please check the form.");
  return result.data;
}
const uuid = (value: string) => { if (!z.uuid().safeParse(value).success) error(404, "Not found."); return value; };
async function audit(actor: string, action: string, entityId: string, before: unknown, after: unknown) {
  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: actor, ActorRole: "Admin", Action: action,
    EntityName: "FlightRoute", EntityId: entityId, BeforeJson: before == null ? null : JSON.stringify(before),
    AfterJson: after == null ? null : JSON.stringify(after), Source: "Admin console" } });
}
async function uniqueSlug(wanted: string, selfId?: string) {
  const base = wanted || "flight";
  for (let n = 1; n < 200; n++) {
    const candidate = n === 1 ? base : `${base.slice(0, 75)}-${n}`;
    const taken = await db.flightRoute.findFirst({ where: { slug: candidate, NOT: selfId ? { id: selfId } : undefined }, select: { id: true } });
    if (!taken) return candidate;
  }
  error(409, "Could not create a unique page address.");
}
const cityName = (code: string) => findAirport(code)?.city ?? code;
const adminJson = (row: RouteRow) => ({ ...row, origin: airportJson(findAirport(row.originIata), row.originIata),
  destination: airportJson(findAirport(row.destinationIata), row.destinationIata) });

/** Reads a pasted Booking.com flights link (booking.kayak.com/flights/CMB-LHR/2027-01-13…). */
export function readFlightLink(raw: string) {
  let url: URL;
  try { url = new URL(raw.trim()); } catch { return null; }
  if (url.protocol !== "https:" || !/(^|\.)kayak\.com$/.test(url.hostname)) return null;
  const match = url.pathname.match(/^\/flights\/([A-Za-z]{3})-([A-Za-z]{3})(?:\/(\d{4}-\d{2}-\d{2}))?/);
  if (!match) return null;
  return { originIata: match[1].toUpperCase(), destinationIata: match[2].toUpperCase(), date: match[3] ?? "", aid: url.searchParams.get("aid") ?? "" };
}

flightAdminRoutes.get("/flights", route(async (_req, res) => {
  const [rows, mode, config, clicks] = await Promise.all([
    db.flightRoute.findMany({ orderBy: [{ rank: "asc" }, { title: "asc" }] }),
    flightLinkMode(), trackingConfig(),
    db.outboundClick.count({ where: { itemType: "flight", createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) } } }),
  ]);
  const aid = config.aids.booking?.aid ?? "";
  res.set("Cache-Control", "no-store");
  res.json({ routes: rows.map(adminJson), settings: { linkMode: mode, aid, pidSet: /^\d{4,12}$/.test(config.pid),
    bookingEnabled: config.aids.booking?.enabled ?? true, base: FLIGHT_BASE }, clicks30d: clicks });
}));

flightAdminRoutes.post("/flights/read-link", route(async (req, res) => {
  const { url } = parse(z.object({ url: z.string().max(2000) }), req.body);
  const found = readFlightLink(url);
  if (!found) error(400, "Paste a Booking.com flights link, for example https://booking.kayak.com/flights/CMB-LHR/2027-01-13…");
  const problem = checkRoute(found.originIata, found.destinationIata);
  if (problem) error(400, problem);
  res.json({ ...found, origin: airportJson(findAirport(found.originIata), found.originIata),
    destination: airportJson(findAirport(found.destinationIata), found.destinationIata),
    suggestedTitle: `${cityName(found.originIata)} to ${cityName(found.destinationIata)}` });
}));

flightAdminRoutes.post("/flights/routes", route(async (req, res) => {
  const input = parse(routeInput, req.body);
  const title = input.title || `${cityName(input.originIata)} to ${cityName(input.destinationIata)}`;
  const slug = await uniqueSlug(input.slug || slugify(title).slice(0, 80));
  const created = await db.flightRoute.create({ data: { id: id(), ...input, title, slug } });
  await audit(req.user!.id, "Added", created.id, null, { title: created.title });
  res.status(201).json(adminJson(created));
}));

flightAdminRoutes.put("/flights/routes/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const before = await db.flightRoute.findUnique({ where: { id: itemId } });
  if (!before) error(404, "This route was not found.");
  const input = parse(routeInput, req.body);
  const title = input.title || `${cityName(input.originIata)} to ${cityName(input.destinationIata)}`;
  const slug = await uniqueSlug(input.slug || before.slug, itemId);
  const updated = await db.flightRoute.update({ where: { id: itemId }, data: { ...input, title, slug, updatedAt: now() } });
  await audit(req.user!.id, "Modified", itemId, before, updated);
  res.json(adminJson(updated));
}));

flightAdminRoutes.delete("/flights/routes/:id", route(async (req, res) => {
  const itemId = uuid(param(req.params.id));
  const before = await db.flightRoute.findUnique({ where: { id: itemId } });
  if (!before) error(404, "This route was not found.");
  await db.flightRoute.delete({ where: { id: itemId } });
  await audit(req.user!.id, "Deleted", itemId, before, null);
  res.json({ deleted: true });
}));

flightAdminRoutes.put("/flights/settings", route(async (req, res) => {
  const { linkMode } = parse(z.object({ linkMode: z.enum(["cj", "direct"]) }), req.body);
  await setFlightLinkMode(linkMode);
  await audit(req.user!.id, "Modified", "flight-settings", null, { linkMode });
  res.json({ saved: true });
}));

/** Shows exactly where a test search would go, without logging a click. */
flightAdminRoutes.post("/flights/test", route(async (req, res) => {
  const { from, to, date } = parse(z.object({ from: z.string().max(3), to: z.string().max(3), date: z.string().max(10) }), req.body);
  const problem = checkRoute(from, to) ?? checkDate(date);
  if (problem) error(400, problem);
  const link = await flightLink(from.toUpperCase(), to.toUpperCase(), date, `lts-flt-${from}-${to}`.toLowerCase());
  res.json(link);
}));
