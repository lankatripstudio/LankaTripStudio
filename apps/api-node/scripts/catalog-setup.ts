/**
 * One-time catalog setup.
 *
 *   npm run catalog:setup            add the new columns/tables, then import the guide (first time only)
 *   npm run catalog:setup -- --force import the guide again (overwrites guide fields on matching items)
 *
 * It also loads prisma/data/catalog-v2.json once (destination stories, 78 activities, 665 hotels).
 *
 * After the first import, the admin console is the place to add, edit, hide or delete
 * destinations, activities, interests and partners. Nothing is deleted by this script:
 * destinations and activities that are not in the guide are only hidden, and can be shown again in admin.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { db } from "../src/db";
import { id, now } from "../src/lib/core";
import { GUIDE_CITIES, GUIDE_INTERESTS, GUIDE_PARTNERS } from "../prisma/data/sriLankaGuide";
import { importCatalogV2, importImagesV3 } from "./catalog-v2-import";
import { SEED_FLIGHT_ROUTES } from "../prisma/data/flightRoutes";
import { SEED_CARS } from "../prisma/data/carRentals";
import { slugify } from "../src/lib/slug";

const MARKER = "CatalogGuideImported";
const force = process.argv.includes("--force");

async function migrate() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    for (const file of ["001_catalog_admin.sql", "002_hotels_tours_affiliate.sql", "003_google_places.sql", "004_flight_routes.sql", "005_car_rentals.sql", "006_private_drafts.sql"]) {
      await client.query(readFileSync(path.resolve(__dirname, "../prisma/migrations-sql", file), "utf8"));
    }
  } finally { await client.end(); }
  console.log("✓ Database columns and tables are ready");
}

async function importGuide() {
  const already = await db.auditLogs.findFirst({ where: { Action: MARKER } });
  if (already && !force) {
    console.log("• The guide was already imported on", already.TimestampUtc.toISOString().slice(0, 10),
      "— nothing changed. Use the admin console, or run with --force to import it again.");
    return;
  }

  const interestDomain = new Map<string, string>();
  for (const [index, interest] of GUIDE_INTERESTS.entries()) {
    interestDomain.set(interest.name, interest.domainKey);
    await db.interest.upsert({ where: { name: interest.name },
      create: { id: id(), name: interest.name, description: interest.description, imageUrl: interest.imageUrl,
        domainKey: interest.domainKey, sortOrder: index + 1, isVisible: true },
      update: { domainKey: interest.domainKey, sortOrder: index + 1, isVisible: true } });
  }
  console.log(`✓ ${GUIDE_INTERESTS.length} interests`);

  for (const [index, partner] of GUIDE_PARTNERS.entries()) {
    await db.partner.upsert({ where: { name: partner.name },
      create: { id: id(), ...partner, sortOrder: index + 1, isVisible: true },
      update: { role: partner.role, website: partner.website, sortOrder: index + 1 } });
  }
  console.log(`✓ ${GUIDE_PARTNERS.length} partners`);

  const existing = await db.cities.findMany();
  const keptCityIds = new Set<string>();
  const keptActivityIds = new Set<string>();
  let created = 0, updated = 0, activitiesCreated = 0, activitiesUpdated = 0;

  for (const [cityIndex, guide] of GUIDE_CITIES.entries()) {
    const names = [guide.name, ...(guide.aliases ?? [])].map((name) => name.toLowerCase());
    const match = existing.find((city) => names.includes(city.Name.trim().toLowerCase()));
    const fields = {
      Name: guide.name, Province: guide.province, Latitude: guide.lat, Longitude: guide.lng,
      Interests: guide.interests.join(", "), MinNights: guide.minNights, IdealNights: guide.idealNights,
      MaxNights: guide.maxNights, Popularity: guide.popularity, IsFeatured: Boolean(guide.featured),
      SortOrder: cityIndex + 1, IsVisible: true, DomainKey: null, UpdatedAtUtc: now(),
    };
    const city = match
      ? await db.cities.update({ where: { Id: match.Id }, data: { ...fields,
          // Keep text and photos that were already written for this place.
          Description: match.Description.trim() || guide.description, ImageUrl: match.ImageUrl.trim() || guide.imageUrl } })
      : await db.cities.create({ data: { Id: id(), ...fields, Description: guide.description, ImageUrl: guide.imageUrl, CreatedAtUtc: now() } });
    if (match) updated++; else created++;
    keptCityIds.add(city.Id);

    const current = await db.cityActivities.findMany({ where: { CityId: city.Id } });
    for (const [index, activity] of guide.activities.entries()) {
      const found = current.find((item) => item.Name.trim().toLowerCase() === activity.name.toLowerCase());
      const data = {
        Name: activity.name, Category: activity.interest, DurationHours: activity.hours,
        Latitude: activity.lat, Longitude: activity.lng, LocationVerified: activity.verified && activity.lat != null,
        Rank: index + 1, IsVisible: true, DomainKey: interestDomain.get(activity.interest) ?? null, UpdatedAtUtc: now(),
      };
      const row = found
        ? await db.cityActivities.update({ where: { Id: found.Id }, data: { ...data, Description: found.Description.trim() || activity.description } })
        : await db.cityActivities.create({ data: { Id: id(), CityId: city.Id, ...data, Description: activity.description,
            EstimatedPriceUsd: 0, ImageUrl: "", CreatedAtUtc: now() } });
      if (found) activitiesUpdated++; else activitiesCreated++;
      keptActivityIds.add(row.Id);
    }
  }

  // Hide (never delete) anything the guide does not list. Admins can show it again.
  const hiddenCities = await db.cities.updateMany({ where: { Id: { notIn: [...keptCityIds] }, IsVisible: true }, data: { IsVisible: false, UpdatedAtUtc: now() } });
  const hiddenActivities = await db.cityActivities.updateMany({ where: { Id: { notIn: [...keptActivityIds] }, IsVisible: true }, data: { IsVisible: false, UpdatedAtUtc: now() } });

  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: "system", ActorRole: "System",
    Action: MARKER, EntityName: "Catalog", EntityId: "sri-lanka-guide",
    AfterJson: JSON.stringify({ created, updated, activitiesCreated, activitiesUpdated,
      hiddenCities: hiddenCities.count, hiddenActivities: hiddenActivities.count }), Source: "catalog:setup" } });

  console.log(`✓ Destinations: ${created} added, ${updated} updated, ${hiddenCities.count} older ones hidden`);
  console.log(`✓ Activities: ${activitiesCreated} added, ${activitiesUpdated} updated, ${hiddenActivities.count} older ones hidden`);
}

/** Adds the 15 popular flight routes once. After that, the admin Flights page owns them (edit, hide, delete). */
async function importFlightRoutes() {
  const marker = "FlightRoutesImported";
  if (await db.auditLogs.findFirst({ where: { Action: marker } })) { console.log("• Flight routes already added — manage them in admin → Flights"); return; }
  let added = 0;
  for (const [index, route] of SEED_FLIGHT_ROUTES.entries()) {
    const exists = await db.flightRoute.findUnique({ where: { slug: route.slug } });
    if (exists) continue;
    await db.flightRoute.create({ data: { id: id(), ...route, rank: index + 1, isVisible: true } });
    added++;
  }
  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: "system", ActorRole: "System",
    Action: marker, EntityName: "FlightRoute", EntityId: "guide", AfterJson: JSON.stringify({ added }), Source: "catalog:setup" } });
  console.log(`✓ ${added} popular flight routes`);
}

/** Adds the destination car list once. After that, admin → Car rental owns it (edit, hide, delete). */
async function importCars() {
  const marker = "CarRentalsImported";
  if (await db.auditLogs.findFirst({ where: { Action: marker } })) { console.log("• Rental cars already added — manage them in admin → Car rental"); return; }
  const cities = await db.cities.findMany({ where: { Slug: { in: [...new Set(SEED_CARS.map((car) => car.destination))] } }, select: { Id: true, Slug: true } });
  let added = 0; const missing = new Set<string>();
  for (const { destination, ...car } of SEED_CARS) {
    const city = cities.find((c) => c.Slug === destination);
    if (!city) { missing.add(destination); continue; }
    let slug = slugify(`${car.name} ${destination}`).slice(0, 70) || "car";
    for (let n = 2; await db.carRental.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${slugify(`${car.name} ${destination}`).slice(0, 70)}-${n}`;
    await db.carRental.create({ data: { id: id(), slug, cityId: city.Id, ...car, isVisible: true } });
    added++;
  }
  await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: "system", ActorRole: "System",
    Action: marker, EntityName: "CarRental", EntityId: "car-list", AfterJson: JSON.stringify({ added, missing: [...missing] }), Source: "catalog:setup" } });
  console.log(`✓ ${added} rental cars${missing.size ? ` (destinations not found: ${[...missing].join(", ")})` : ""}`);
}

migrate()
  .then(importGuide)
  .then(importCatalogV2)
  .then(importImagesV3)
  .then(importFlightRoutes)
  .then(importCars)
  .then(() => console.log("Done. Open the admin console to review and edit the catalog."))
  .catch((error: unknown) => { console.error("Catalog setup failed:", error); process.exitCode = 1; })
  .finally(() => db.$disconnect());
