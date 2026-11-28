import { db } from "../db";
import { categories } from "./core";

export const MAIN_DOMAINS = [
  { domainKey: "stay", label: "Hotels & Stays" },
  { domainKey: "food_dining", label: "Food & Dining" },
  { domainKey: "local_transport", label: "Local Transport" },
  { domainKey: "car_rentals", label: "Car Rentals" },
  { domainKey: "adventure_wildlife", label: "Adventure & Wildlife" },
  { domainKey: "culture_heritage", label: "Culture & Heritage" },
  { domainKey: "beaches_water", label: "Beaches & Water Sports" },
  { domainKey: "gem_jewelleries", label: "Gem and Jewelleries" },
] as const;

export type DomainKey = (typeof MAIN_DOMAINS)[number]["domainKey"];
const keys = new Set<string>(MAIN_DOMAINS.map((domain) => domain.domainKey));
export const isDomainKey = (value: string): value is DomainKey => keys.has(value);

export function domainForCategory(category: string, title = ""): DomainKey {
  const categoryName = category.toLowerCase();
  if (/gem|jewel/.test(categoryName)) return "gem_jewelleries";
  if (/beach|water/.test(categoryName)) return "beaches_water";
  if (/heritage|culture|show|event/.test(categoryName)) return "culture_heritage";
  if (/wildlife|adventure|nature/.test(categoryName)) return "adventure_wildlife";
  if (/car.?rental/.test(categoryName)) return "car_rentals";
  if (/local.?transport/.test(categoryName)) return "local_transport";
  if (/food|dining|restaurant|culinary|club|pub/.test(categoryName)) return "food_dining";
  if (/stay|hotel|luxury/.test(categoryName)) return "stay";
  const value = title.toLowerCase();
  if (/gem|jewel|sapphire|ratnapura/.test(value)) return "gem_jewelleries";
  if (/beach|water|surf|diving|snorkel|coast/.test(value)) return "beaches_water";
  if (/heritage|culture|temple|museum|history|historic|show|event/.test(value)) return "culture_heritage";
  if (/wildlife|adventure|nature|safari|hiking|trek|forest|activity/.test(value)) return "adventure_wildlife";
  if (/car.?rental|self.?drive/.test(value)) return "car_rentals";
  if (/local.?transport|transfer|taxi|train|bus/.test(value)) return "local_transport";
  if (/food|dining|restaurant|culinary|club|pub|cafe/.test(value)) return "food_dining";
  if (categoryName.includes("activity")) return "adventure_wildlife";
  return "stay";
}

export function domainForListing(category: number, title: string, domainKey?: string | null): DomainKey {
  return domainKey && isDomainKey(domainKey) ? domainKey : domainForCategory(categories[category] ?? "Activity", title);
}

export function domainsForPackage(title: string, highlights: string, domainKey?: string | null): DomainKey[] {
  if (domainKey && isDomainKey(domainKey)) return [domainKey];
  const text = `${title} ${highlights}`.toLowerCase();
  const associated: DomainKey[] = [];
  if (/gem|jewel|sapphire/.test(text)) associated.push("gem_jewelleries");
  if (/beach|water|surf|coast/.test(text)) associated.push("beaches_water");
  if (/heritage|culture|temple|history/.test(text)) associated.push("culture_heritage");
  if (/wildlife|adventure|safari|nature|hiking/.test(text)) associated.push("adventure_wildlife");
  if (/food|dining|culinary/.test(text)) associated.push("food_dining");
  return associated.length ? associated : ["stay"];
}

export async function visibleDomainKeys(): Promise<Set<DomainKey>> {
  const records = await db.domainVisibility.findMany();
  const hidden = new Set(records.filter((record) => !record.isVisible).map((record) => record.domainKey));
  return new Set(MAIN_DOMAINS.filter((domain) => !hidden.has(domain.domainKey)).map((domain) => domain.domainKey));
}

export async function publicCityNames(visible?: Set<DomainKey>): Promise<Set<string>> {
  visible ??= await visibleDomainKeys();
  const [cities, listings] = await Promise.all([
    db.cities.findMany({ where: { IsVisible: true }, include: { CityActivities: { where: { IsVisible: true } } } }),
    db.listings.findMany({ where: { IsVisible: true, IsPublished: true }, select: { Destination: true, Category: true, Title: true, DomainKey: true } }),
  ]);
  return new Set(cities.filter((city) => city.DomainKey && isDomainKey(city.DomainKey) ? visible.has(city.DomainKey) : visible.size === 8
    || city.CityActivities.some((activity) => visible.has(activity.DomainKey && isDomainKey(activity.DomainKey) ? activity.DomainKey : domainForCategory(activity.Category, activity.Name)))
    || listings.some((listing) => listing.Destination.toLowerCase() === city.Name.toLowerCase() && visible.has(domainForListing(listing.Category, listing.Title, listing.DomainKey)))
    || (city.CityActivities.length === 0 && !listings.some((listing) => listing.Destination.toLowerCase() === city.Name.toLowerCase()) && visible.has("stay")))
    .map((city) => city.Name.toLowerCase()));
}
