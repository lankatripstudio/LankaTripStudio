import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { db } from "../src/db";
import { categories } from "../src/lib/core";
import { venuePhoto } from "./venue-photo-pools";

// Catalog fixtures. These are plausible sample offerings, not confirmed businesses.
// Keep them identifiable so a real partner inventory can replace them safely.
const PLACES: Record<string, string[]> = {
  Colombo: ["Fort", "Pettah", "Cinnamon Gardens", "Bambalapitiya", "Wellawatte", "Galle Face", "Mount Lavinia", "Borella"],
  Ella: ["Ella Gap", "Little Adam's Peak", "Nine Arch", "Ravana Falls", "Kithal Ella", "Demodara", "Ella Rock", "Uva Highlands"],
  Galle: ["Galle Fort", "Unawatuna", "Jungle Beach", "Hikkaduwa", "Talpe", "Koggala", "Rumassala", "Ahangama"],
  Kandy: ["Kandy Lake", "Peradeniya", "Hanthana", "Udawatta", "Ampitiya", "Katugastota", "Kundasale", "Dalada Street"],
  Kitulgala: ["Kelani River", "Makandawa", "Belilena", "Yatiyantota", "Ginigathhena", "Watawala", "Aberdeen", "Laxapana"],
  Mirissa: ["Mirissa Beach", "Coconut Tree Hill", "Weligama", "Thalaramba", "Polhena", "Madiha", "Kamburugamuwa", "Matara Coast"],
  "Nuwara Eliya": ["Gregory Lake", "Pedro Estate", "Moon Plains", "Hakgala", "Nanu Oya", "Horton Plains", "Kandapola", "Ramboda"],
  Ratnapura: ["Gem Market", "Kalu Ganga", "Pelmadulla", "Kuruwita", "Eheliyagoda", "Balangoda", "Sinharaja Edge", "Bopath Ella"],
  Sigiriya: ["Lion Rock", "Pidurangala", "Habarana", "Dambulla", "Kandalama", "Minneriya", "Inamaluwa", "Rangirigama"],
  Yala: ["Palatupana", "Kirinda", "Tissamaharama", "Kataragama", "Yala Gate", "Sithulpawwa", "Bundala", "Weerawila"],
};

const TYPES = [
  { key: "Hotel", category: "Stay", domain: "stay", names: ["Garden Guesthouse", "Village Lodge", "Heritage Inn", "Courtyard Hotel", "View Hotel", "Boutique Retreat", "Grand Resort", "Signature Suites"], prices: [22, 35, 48, 62, 85, 120, 185, 260], stars: [2, 2, 3, 3, 4, 4, 5, 5], unit: "per night" },
  { key: "Restaurant", category: "Restaurant", domain: "food_dining", names: ["Rice & Curry Kitchen", "Spice Garden Table", "Village Hopper House", "Ceylon Seafood Kitchen", "Hill Country Cafe", "Family Curry House", "Heritage Dining Room", "Chef's Tasting Table"], prices: [8, 12, 10, 19, 14, 11, 27, 42], unit: "per person" },
  { key: "Night Club", category: "ClubOrPub", domain: "food_dining", names: ["Lantern Night Club", "Moonlight Dance Lounge", "After Dark Music Club", "Starlight DJ Lounge", "Rhythm Night Club", "Twilight Dance Floor", "Pulse Music Lounge", "Midnight Beats Club"], prices: [12, 15, 18, 20, 14, 16, 22, 24], unit: "per person" },
  { key: "Pub", category: "ClubOrPub", domain: "food_dining", names: ["Courtyard Pub", "Heritage Tavern", "Sunset Social Pub", "Old Road Tavern", "Riverside Pub", "Garden Social House", "Hilltop Tavern", "Lantern Pub"], prices: [10, 12, 14, 11, 13, 15, 16, 18], unit: "per person" },
  { key: "Show", category: "ShowOrEvent", domain: "culture_heritage", names: ["Kandyan Dance Showcase", "Drum & Fire Performance", "Folk Theatre Evening", "Heritage Music Recital", "Baila Music Night", "Mask Dance Showcase", "Acoustic Storytelling Show", "Classical Dance Evening"], prices: [14, 18, 12, 16, 13, 17, 11, 20], unit: "per ticket" },
] as const;

function fixtureId(city: string, type: string, index: number): string {
  const bytes = createHash("sha256").update(`trip-lanka:venue:v1:${city}:${type}:${index}`).digest();
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function seedVenues(): Promise<void> {
  const cities = await db.cities.findMany({ select: { Name: true } });
  const actual = new Set(cities.map((city) => city.Name));
  const missing = Object.keys(PLACES).filter((name) => !actual.has(name));
  if (missing.length) throw new Error(`Venue seed requires cities: ${missing.join(", ")}`);

  const supplier = await db.suppliers.findFirst({
    where: { VerificationStatus: 3, AgreementStatus: "APPROVED" },
    orderBy: { SupplierCode: "asc" }, select: { Id: true },
  });
  if (!supplier) throw new Error("Venue seed requires an approved, verified supplier; no verification status is fabricated.");

  const timestamp = new Date();
  for (const [city, places] of Object.entries(PLACES)) {
    for (const type of TYPES) {
      for (let index = 0; index < 8; index++) {
        const title = `${places[index]} ${type.names[index]}`;
        const category = categories.indexOf(type.category);
        const data = {
          SupplierId: supplier.Id, Title: title, Category: category, Destination: city,
          StarRating: "stars" in type ? type.stars[index] : null,
          BasePriceUsd: type.prices[index], PricingUnit: type.unit,
          RequiresManualCheck: true, AllowsDeposit: false,
          CancellationPolicyText: "Availability and supplier confirmation required before booking.",
          FreeCancellationDaysBefore: null, IsPublished: true, IsVisible: true,
          DomainKey: type.domain, ImageUrl: venuePhoto(type.key, city, index),
          Description: `Sample ${type.key.toLowerCase()} listing for ${city}. The venue name, availability, price, and partner authorization require confirmation before a real booking.`,
          UpdatedAtUtc: timestamp,
        };
        await db.listings.upsert({
          where: { Id: fixtureId(city, type.key, index) },
          create: { Id: fixtureId(city, type.key, index), ...data, CreatedAtUtc: timestamp },
          update: data,
        });
      }
    }
  }
  console.log("Seeded 400 visible sample venue listings across 10 cities and 5 venue types.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedVenues().catch((error: unknown) => { console.error(error); process.exitCode = 1; })
    .finally(() => db.$disconnect());
}
