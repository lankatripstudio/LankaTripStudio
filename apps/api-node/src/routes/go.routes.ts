/**
 * Booking buttons: /api/go/:type/:slug/:partner
 *
 * Only links stored in the catalog can be used (never a link sent by the visitor), so this cannot be
 * used as an open redirect. The commission link (with PID/AID) is built here, logged without personal
 * data, and returned to the website's /go handler, which sends the visitor on with a redirect.
 */
import { Router } from "express";
import { db } from "../db";
import { id, param, route, error } from "../lib/core";
import { commissionLink, sidFor, type PartnerKey } from "../lib/affiliate";
import { rateLimit } from "../lib/rateLimit";

export const goRoutes = Router();
// The website's /go handler calls this from its own server and limits each visitor there, so this
// limit is per calling server, kept high enough for busy periods; it only stops runaway loops.
goRoutes.use(rateLimit(Number(process.env.GO_API_RATE_LIMIT_PER_MIN) || 3000, 60_000));

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;
const BOT = /bot|crawler|spider|crawling|preview|facebookexternalhit|slurp|bingpreview|headless/i;

function cleanFrom(value: unknown) {
  const text = String(value ?? "");
  return /^\/[a-z0-9\-/]{0,150}$/i.test(text) ? text : "";
}

goRoutes.get("/:type/:slug/:partner", route(async (req, res) => {
  const type = param(req.params.type);
  const slug = param(req.params.slug).toLowerCase();
  const partner = param(req.params.partner);
  if (!SLUG.test(slug)) error(404, "Not found.");

  let item: { id: string; name: string; url: string } | null = null;
  let expected: PartnerKey | null = null;
  if (type === "hotel" && ["booking", "agoda", "website"].includes(partner)) {
    const hotel = await db.hotel.findFirst({ where: { slug, isVisible: true } });
    if (hotel) {
      const url = partner === "booking" ? hotel.bookingUrl : partner === "agoda" ? hotel.agodaUrl : hotel.websiteUrl;
      item = { id: hotel.id, name: hotel.name, url };
      expected = partner === "website" ? null : partner as PartnerKey;
    }
  } else if (type === "activity" && partner === "getyourguide") {
    const tour = await db.tour.findFirst({ where: { slug, isVisible: true } });
    if (tour) { item = { id: tour.id, name: tour.title, url: tour.partnerUrl }; expected = "getyourguide"; }
  }
  if (!item || !item.url) error(404, "This booking link is not available.");

  let target: string; let tracked = false; let partnerKey: string = partner;
  if (expected) {
    const link = await commissionLink(item.url, sidFor(type as "hotel" | "activity", slug), expected);
    if (!link) error(404, "This booking link is not available.");
    target = link.url; tracked = link.tracked; partnerKey = link.partner;
  } else {
    // Official hotel website: a plain https link, no commission.
    let url: URL;
    try { url = new URL(item.url); } catch { error(404, "This booking link is not available."); }
    if (url.protocol !== "https:") error(404, "This booking link is not available.");
    target = url.toString();
  }

  if (!BOT.test(String(req.headers["user-agent"] ?? "")) && req.query.log !== "0") {
    void db.outboundClick.create({ data: { id: id(), itemType: type, itemId: item.id, itemName: item.name.slice(0, 200),
      partnerKey, tracked, sid: expected ? sidFor(type as "hotel" | "activity", slug) : "", fromPage: cleanFrom(req.query.from) } })
      .catch((err: unknown) => console.error("Click log failed:", (err as Error).message));
  }
  res.set("Cache-Control", "no-store");
  res.set("X-Robots-Tag", "noindex, nofollow");
  res.json({ url: target, tracked });
}));
