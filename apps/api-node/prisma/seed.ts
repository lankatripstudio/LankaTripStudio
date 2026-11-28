import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import { db } from "../src/db";
import { sriLankaImageForLocation } from "../src/lib/catalogImages";
import { id, now } from "../src/lib/core";
import { MAIN_DOMAINS } from "../src/lib/domainVisibility";

const WEB_PUBLIC_DIRECTORY = resolve(process.cwd(), "../web/public");
const UPLOAD_DIRECTORIES = [
  resolve(process.cwd(), "public/uploads"),
  resolve(process.cwd(), "../api/TripLanka.Api/wwwroot/uploads"),
];

function existsBelow(root: string, relativePath: string): boolean {
  const absolutePath = resolve(root, relativePath);
  return absolutePath.startsWith(`${root}${sep}`) && existsSync(absolutePath);
}

async function imageExists(imageUrl: string): Promise<boolean> {
  if (imageUrl.startsWith("/images/")) {
    return existsBelow(WEB_PUBLIC_DIRECTORY, imageUrl.slice("/".length));
  }
  if (imageUrl.startsWith("/uploads/")) {
    const relativePath = imageUrl.slice("/uploads/".length);
    return UPLOAD_DIRECTORIES.some((directory) => existsBelow(directory, relativePath));
  }
  if (!/^https:\/\/.+/i.test(imageUrl)) return false;

  try {
    const response = await fetch(imageUrl, { method: "HEAD", signal: AbortSignal.timeout(10000) });
    return response.ok && (response.headers.get("content-type") ?? "").startsWith("image/");
  } catch {
    return false;
  }
}

async function seedCatalogImages() {
  const cities = await db.cities.findMany({ select: { Id: true, Name: true, ImageUrl: true } });
  for (const city of cities) {
    if (city.ImageUrl.trim() && await imageExists(city.ImageUrl)) continue;
    const imageUrl = sriLankaImageForLocation(city.Name);
    await db.cities.update({ where: { Id: city.Id }, data: { ImageUrl: imageUrl } });
  }

  const listings = await db.listings.findMany({
    select: { Id: true, Title: true, Destination: true, ImageUrl: true },
  });
  for (const listing of listings) {
    const currentImage = listing.ImageUrl.trim();
    if (currentImage && await imageExists(currentImage)) continue;

    await db.listings.update({
      where: { Id: listing.Id },
      data: { ImageUrl: sriLankaImageForLocation(listing.Destination || listing.Title) },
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

seedDomains().then(seedGemCatalog).then(seedCatalogImages)
  .catch((error: unknown) => {
    console.error("Could not seed catalog image paths.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
