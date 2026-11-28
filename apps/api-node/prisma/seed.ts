import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import { db } from "../src/db";
import { sriLankaImageForLocation } from "../src/lib/catalogImages";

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
  const cities = await db.cities.findMany({ select: { Id: true, Name: true } });
  for (const city of cities) {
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

seedCatalogImages()
  .catch((error: unknown) => {
    console.error("Could not seed catalog image paths.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
