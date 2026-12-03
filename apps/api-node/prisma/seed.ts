import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import { db } from "../src/db";
import { sriLankaImageForLocation } from "../src/lib/catalogImages";
import { id, now } from "../src/lib/core";
import { MAIN_DOMAINS } from "../src/lib/domainVisibility";
import { seedVenues } from "./seed-venues";
import { activityPhoto, correctedCityPhoto, listingPhoto } from "./venue-photo-pools";

const WEB_PUBLIC_DIRECTORY = resolve(process.cwd(), "../web/public");
const UPLOAD_DIRECTORIES = [
  resolve(process.cwd(), "public/uploads"),
  resolve(process.cwd(), "../api/TripLanka.Api/wwwroot/uploads"),
];

function existsBelow(root: string, relativePath: string): boolean {
  const absolutePath = resolve(root, relativePath);
  return absolutePath.startsWith(`${root}${sep}`) && existsSync(absolutePath);
}

function imageExists(imageUrl: string): boolean {
  if (imageUrl.startsWith("/images/")) {
    return existsBelow(WEB_PUBLIC_DIRECTORY, imageUrl.slice("/".length));
  }
  if (imageUrl.startsWith("/uploads/")) {
    const relativePath = imageUrl.slice("/uploads/".length);
    return UPLOAD_DIRECTORIES.some((directory) => existsBelow(directory, relativePath));
  }
  // Remote stock URLs are checked separately by verify-venue-photos.cjs.
  // A transient network failure during seeding must not replace a valid photo.
  return /^https:\/\/.+/i.test(imageUrl);
}

async function seedCatalogImages() {
  const cities = await db.cities.findMany({ select: { Id: true, Name: true, ImageUrl: true } });
  for (const city of cities) {
    const inaccurate = (city.Name === "Ratnapura" && city.ImageUrl === "/images/coast.jpg")
      || (city.Name === "Kitulgala" && city.ImageUrl === "/images/hero-ella.jpg");
    if (!inaccurate && city.ImageUrl.trim() && imageExists(city.ImageUrl)) continue;
    const imageUrl = correctedCityPhoto(city.Name) ?? sriLankaImageForLocation(city.Name);
    await db.cities.update({ where: { Id: city.Id }, data: { ImageUrl: imageUrl } });
  }

  const activities = await db.cityActivities.findMany({
    select: { Id: true, Name: true, Category: true, ImageUrl: true, Cities: { select: { Name: true } } },
  });
  for (const activity of activities) {
    if (activity.ImageUrl.trim() && !activity.ImageUrl.startsWith("/images/")) continue;
    await db.cityActivities.update({ where: { Id: activity.Id },
      data: { ImageUrl: activityPhoto(activity.Name, activity.Category, activity.Cities.Name) } });
  }

  const listings = await db.listings.findMany({
    select: { Id: true, Title: true, Destination: true, Category: true, ImageUrl: true },
  });
  for (const listing of listings) {
    const currentImage = listing.ImageUrl.trim();
    if (currentImage && !currentImage.startsWith("/images/")) continue;

    await db.listings.update({
      where: { Id: listing.Id },
      data: { ImageUrl: listingPhoto(listing.Category, listing.Title, listing.Destination) },
    });
  }
}

async function seedGemCatalog() {
  await db.cities.findUnique({ where: { Name: "Colombo" } }) ?? await db.cities.create({ data: {
    Id: id(), Name: "Colombo", Province: "Western Province", Latitude: 6.9271, Longitude: 79.8612,
    Description: "Sri Lanka's arrival gateway, with heritage streets, food markets, and coastal city experiences.",
    ImageUrl: "/images/colombo.jpg", IsVisible: true, CreatedAtUtc: now(), UpdatedAtUtc: now(),
  } });
  const ratnapura = await db.cities.findUnique({ where: { Name: "Ratnapura" } }) ?? await db.cities.create({ data: {
    Id: id(), Name: "Ratnapura", Province: "Sabaragamuwa Province", Latitude: 6.6828, Longitude: 80.3992,
    Description: "Sri Lanka's gem capital, known for sapphire markets, gem mines, and lapidary workshops.",
    ImageUrl: sriLankaImageForLocation("Ratnapura"), IsVisible: true, CreatedAtUtc: now(), UpdatedAtUtc: now(),
  } });
  const examples = [
    { city: "Ratnapura", title: "Ratnapura gem mine and sapphire discovery", hours: 3, price: 35,
      description: "Visit a working gem mine and learn how Sri Lankan sapphires are found and graded." },
    { city: "Galle", title: "Galle bespoke jewellery workshop", hours: 2, price: 45,
      description: "Meet local craftspeople and see a custom jewellery design take shape." },
    { city: "Colombo", title: "Colombo sapphire showroom visit", hours: 1.5, price: 0,
      description: "Explore certified Sri Lankan gemstones and learn about responsible sourcing." },
  ];
  for (const example of examples) {
    const city = example.city === "Ratnapura" ? ratnapura : await db.cities.findUnique({ where: { Name: example.city } });
    if (!city) continue;
    if (await db.cityActivities.findFirst({ where: { CityId: city.Id, Name: example.title } })) continue;
    await db.cityActivities.create({ data: { Id: id(), CityId: city.Id, Name: example.title,
      Category: "Gem and Jewelleries", DurationHours: example.hours, EstimatedPriceUsd: example.price,
      Description: example.description, ImageUrl: city.ImageUrl, IsVisible: true, CreatedAtUtc: now(), UpdatedAtUtc: now() } });
  }
}

async function seedDomains() {
  for (const domain of MAIN_DOMAINS) await db.domainVisibility.upsert({ where: { domainKey: domain.domainKey },
    create: { domainKey: domain.domainKey, label: domain.label }, update: { label: domain.label } });
}

seedDomains().then(seedGemCatalog).then(seedVenues).then(seedCatalogImages)
  .catch((error: unknown) => {
    console.error("Could not seed catalog image paths.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
