/**
 * Loads prisma/data/catalog-v2.json (from "Lanka_Trip_Link.pdf" + the GoVisly supplement) once:
 * destination stories, bookable activities (GetYourGuide) and hotels (Booking.com / Agoda).
 * Runs as part of `npm run catalog:setup`. Use `-- --force-v2` to load it again (existing items are
 * matched by partner link or stable slug and updated; nothing an admin added is deleted).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { db } from "../src/db";
import { id, now } from "../src/lib/core";
import { cleanPartnerUrl, PARTNERS, PARTNER_KEYS } from "../src/lib/affiliate";
import { slugify } from "../src/lib/slug";

interface V2Destination { slug: string; name: string; region: string; tagline: string; bestTime: string; story: string; visitRank: number; images: string[];
  new?: { province: string; region: string; lat: number; lng: number; interests: string[]; minN: number; idealN: number; maxN: number } }
interface V2Activity { slug: string; title: string; destinations: string[]; interest: string; tags: string[]; description: string; whySelected: string;
  important: string | null; duration: string | null; rating: number | null; reviews: number | null; priceFromUsd: number | null; partnerUrl: string; source: string; rank: number }
interface V2Hotel { slug: string; name: string; destinations: string[]; area: string; description: string; whySelected: string; stars: number | null; tier: string | null;
  bookingScore: number | null; bookingReviews: number | null; agodaScore: number | null; agodaReviews: number | null; bookingUrl: string | null; agodaUrl: string | null;
  websiteUrl: string | null; reviewNotes: string; isVisible: boolean; source: string; rank: number }

const MARKER = "CatalogV2Imported";
const ALIASES: Record<string, string[]> = { Kithulgala: ["Kitulgala"] };

export async function importCatalogV2() {
  const force = process.argv.includes("--force-v2");
  const already = await db.auditLogs.findFirst({ where: { Action: MARKER } });
  if (already && !force) { console.log("• Hotels and activities were already loaded — nothing changed (use --force-v2 to load again)."); return; }
  const data = JSON.parse(readFileSync(path.resolve(__dirname, "../prisma/data/catalog-v2.json"), "utf8")) as
    { destinations: V2Destination[]; activities: V2Activity[]; hotels: V2Hotel[] };

  // Partner programmes (advertiser IDs only; PID and AIDs are entered in admin → Affiliate links).
  for (const key of PARTNER_KEYS) {
    await db.affiliateProgram.upsert({ where: { partnerKey: key }, update: {},
      create: { partnerKey: key, name: PARTNERS[key].name, advertiserId: PARTNERS[key].advertiserId, aid: "", enabled: true } });
  }

  const cities = await db.cities.findMany();
  const cityId = new Map<string, string>();
  for (const dest of data.destinations) {
    const names = [dest.name, ...(ALIASES[dest.name] ?? [])].map((n) => n.toLowerCase());
    let city = cities.find((c) => names.includes(c.Name.trim().toLowerCase()));
    const [cover, ...rest] = dest.images;
    if (!city) {
      if (!dest.new) { console.warn(`! ${dest.name} is not in the database; skipped.`); continue; }
      city = await db.cities.create({ data: { Id: id(), Name: dest.name, Province: dest.new.province, Latitude: dest.new.lat, Longitude: dest.new.lng,
        Description: dest.story.split("\n\n")[0], ImageUrl: cover ?? "", Interests: dest.new.interests.join(", "),
        MinNights: dest.new.minN, IdealNights: dest.new.idealN, MaxNights: dest.new.maxN, Popularity: 3, IsVisible: true,
        SortOrder: 100 + dest.visitRank, CreatedAtUtc: now(), UpdatedAtUtc: now() } });
    }
    // Text an admin already wrote is never replaced; only empty fields are filled.
    const keepText = true;
    await db.cities.update({ where: { Id: city.Id }, data: {
      Slug: city.Slug || dest.slug, Region: keepText && city.Region ? city.Region : dest.region,
      Tagline: keepText && city.Tagline ? city.Tagline : dest.tagline, Story: keepText && city.Story ? city.Story : dest.story,
      BestTime: keepText && city.BestTime ? city.BestTime : dest.bestTime, VisitRank: dest.visitRank, IsVisible: true,
      ImageUrl: city.ImageUrl.trim() || cover || "",
      Gallery: city.Gallery.length ? city.Gallery : rest.filter((img) => img !== city!.ImageUrl),
      UpdatedAtUtc: now() } });
    cityId.set(dest.name, city.Id);
  }
  console.log(`✓ ${cityId.size} destinations have pages, stories and a visit order`);

  const ids = (names: string[]) => [...new Set(names.map((n) => cityId.get(n)).filter((v): v is string => Boolean(v)))];
  const rows = (list: string[]) => list.map((cid, position) => ({ cityId: cid, position }));

  let toursAdded = 0, toursUpdated = 0;
  for (const a of data.activities) {
    const url = cleanPartnerUrl(a.partnerUrl) ?? "";
    const places = ids(a.destinations);
    if (!places.length) continue;
    const fields = { title: a.title, interest: a.interest, tags: a.tags, description: a.description, whySelected: a.whySelected,
      important: a.important ?? "", duration: a.duration ?? "", rating: a.rating, reviewCount: a.reviews, priceFromUsd: a.priceFromUsd,
      partnerKey: "getyourguide", partnerUrl: url, rank: a.rank, source: a.source, isVisible: Boolean(url), lastCheckedAt: new Date("2026-12-01") };
    const found = url ? await db.tour.findFirst({ where: { partnerUrl: url } }) : null;
    if (found) {
      await db.$transaction([db.tourDestination.deleteMany({ where: { tourId: found.id } }),
        db.tour.update({ where: { id: found.id }, data: { ...fields, destinations: { create: rows(places) } } })]);
      toursUpdated++;
    } else {
      let slug = a.slug || slugify(a.title);
      for (let n = 2; await db.tour.findUnique({ where: { slug } }); n++) slug = `${a.slug}-${n}`;
      await db.tour.create({ data: { id: id(), slug, ...fields, destinations: { create: rows(places) } } });
      toursAdded++;
    }
  }
  console.log(`✓ Activities: ${toursAdded} added, ${toursUpdated} updated`);

  let hotelsAdded = 0, hotelsUpdated = 0, hidden = 0;
  for (const h of data.hotels) {
    const places = ids(h.destinations);
    if (!places.length) continue;
    const bookingUrl = h.bookingUrl ? cleanPartnerUrl(h.bookingUrl) ?? "" : "";
    const agodaUrl = h.agodaUrl ? cleanPartnerUrl(h.agodaUrl) ?? "" : "";
    const websiteUrl = h.websiteUrl && /^https:\/\//.test(h.websiteUrl) ? h.websiteUrl : "";
    const isVisible = h.isVisible && Boolean(bookingUrl || agodaUrl || websiteUrl);
    if (!isVisible) hidden++;
    const fields = { name: h.name, area: h.area ?? "", description: h.description ?? "", whySelected: h.whySelected ?? "", stars: h.stars,
      tier: h.tier ?? "", bookingScore: h.bookingScore, bookingReviews: h.bookingReviews, agodaScore: h.agodaScore, agodaReviews: h.agodaReviews,
      bookingUrl, agodaUrl, websiteUrl, reviewNote: h.reviewNotes, isVisible, rank: h.rank, source: h.source, lastCheckedAt: new Date("2026-12-01") };
    const match = [bookingUrl && { bookingUrl }, agodaUrl && { agodaUrl }].filter(Boolean) as ({ bookingUrl: string } | { agodaUrl: string })[];
    let found = match.length ? await db.hotel.findFirst({ where: { OR: match } }) : null;
    if (!found) found = await db.hotel.findUnique({ where: { slug: h.slug } });
    if (!found) found = await db.hotel.findFirst({ where: { name: h.name, destinations: { some: { cityId: places[0] } } } });
    if (found) {
      await db.$transaction([db.hotelDestination.deleteMany({ where: { hotelId: found.id } }),
        db.hotel.update({ where: { id: found.id }, data: { ...fields, destinations: { create: rows(places) } } })]);
      hotelsUpdated++;
    } else {
      let slug = h.slug || slugify(h.name);
      for (let n = 2; await db.hotel.findUnique({ where: { slug } }); n++) slug = `${h.slug}-${n}`;
      await db.hotel.create({ data: { id: id(), slug, ...fields, destinations: { create: rows(places) } } });
      hotelsAdded++;
    }
  }
  console.log(`✓ Hotels: ${hotelsAdded} added, ${hotelsUpdated} updated (${hidden} kept hidden until an admin checks them)`);

  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: "system", ActorRole: "System", Action: MARKER,
    EntityName: "Catalog", EntityId: "catalog-v2", AfterJson: JSON.stringify({ toursAdded, toursUpdated, hotelsAdded, hotelsUpdated, hidden }), Source: "catalog:setup" } });
}

/**
 * Photos (December 2026): every destination and activity gets its own free-licence photos (Unsplash), none repeated.
 * Runs once. Only replaces photos that are still the old built-in ones or empty, so photos an admin chose are kept.
 */
export async function importImagesV3() {
  const MARK = "CatalogImagesV5";
  if (await db.auditLogs.findFirst({ where: { Action: MARK } })) { console.log("• Photos were already updated — nothing changed."); return; }
  const data = JSON.parse(readFileSync(path.resolve(__dirname, "../prisma/data/catalog-v2.json"), "utf8")) as
    { destinations: { name: string; slug: string; images: string[] }[];
      activities: { partnerUrl: string; slug: string; images?: string[] }[];
      hotels: { slug: string; bookingUrl?: string | null; agodaUrl?: string | null; images?: string[] }[] };
  const isOld = (url: string) => !url.trim() || url.startsWith("/images/");
  let places = 0, tours = 0;
  for (const dest of data.destinations) {
    const city = await db.cities.findFirst({ where: { Slug: dest.slug } });
    if (!city || !dest.images.length) continue;
    const [cover, ...rest] = dest.images;
    const data: { ImageUrl?: string; Gallery?: string[]; UpdatedAtUtc: Date } = { UpdatedAtUtc: now() };
    if (isOld(city.ImageUrl)) data.ImageUrl = cover;
    if (city.Gallery.every(isOld)) data.Gallery = rest;
    if (data.ImageUrl || data.Gallery) { await db.cities.update({ where: { Id: city.Id }, data }); places++; }
  }
  for (const a of data.activities) {
    if (!a.images?.length) continue;
    const url = cleanPartnerUrl(a.partnerUrl) ?? "";
    const tour = (url && await db.tour.findFirst({ where: { partnerUrl: url } })) || await db.tour.findUnique({ where: { slug: a.slug } });
    if (!tour || tour.images.some((img) => !isOld(img))) continue;
    await db.tour.update({ where: { id: tour.id }, data: { images: a.images } });
    tours++;
  }
  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: "system", ActorRole: "System", Action: MARK,
    EntityName: "Catalog", EntityId: "images-v3", AfterJson: JSON.stringify({ places, tours }), Source: "catalog:setup" } });
  let hotelPhotos = 0;
  for (const h of data.hotels ?? []) {
    if (!h.images?.length) continue;
    const match = [h.bookingUrl && { bookingUrl: cleanPartnerUrl(h.bookingUrl) ?? "" },
      h.agodaUrl && { agodaUrl: cleanPartnerUrl(h.agodaUrl) ?? "" }].filter(Boolean) as
      ({ bookingUrl: string } | { agodaUrl: string })[];
    const hotel = (match.length ? await db.hotel.findFirst({ where: { OR: match } }) : null)
      ?? await db.hotel.findUnique({ where: { slug: h.slug } });
    if (!hotel || hotel.images.length) continue;
    await db.hotel.update({ where: { id: hotel.id }, data: { images: h.images } });
    hotelPhotos++;
  }
  console.log(`✓ Photos: ${places} destinations, ${tours} activities and ${hotelPhotos} hotels updated`);
}
