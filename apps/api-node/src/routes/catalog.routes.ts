import { Router } from "express";
import { db } from "../db";
import { categories, csv, enumIndex, enumName, money, param, route } from "../lib/core";
import { sriLankaImageForLocation } from "../lib/catalogImages";
import { requireRole } from "../middleware/auth";
import { handleUpload, saveImage } from "../middleware/upload";
import { domainForCategory, domainForListing, domainsForPackage, isDomainKey, MAIN_DOMAINS, publicCityNames, visibleDomainKeys } from "../lib/domainVisibility";

export const catalogRoutes = Router();
export const listingRoutes = Router();

catalogRoutes.get("/domains", route(async (_req, res) => {
  const visible = await visibleDomainKeys();
  res.json(MAIN_DOMAINS.filter((domain) => visible.has(domain.domainKey)));
}));

export function listingSummary(l: Awaited<ReturnType<typeof db.listings.findFirst>> & { Suppliers: Awaited<ReturnType<typeof db.suppliers.findFirst>> }) {
  return { id: l.Id, title: l.Title, description: l.Description, destination: l.Destination,
    category: enumName(categories, l.Category), starRating: l.StarRating, basePriceUsd: money(l.BasePriceUsd),
    pricingUnit: l.PricingUnit, allowsDeposit: l.AllowsDeposit, cancellationPolicyText: l.CancellationPolicyText,
    freeCancellationDaysBefore: l.FreeCancellationDaysBefore, supplierName: l.Suppliers?.BusinessName ?? "Lanka Trip Studio Partner",
    isVerifiedSupplier: l.Suppliers?.VerificationStatus === 3, requiresManualCheck: l.RequiresManualCheck,
    imageUrl: l.ImageUrl.trim() || sriLankaImageForLocation(l.Destination || l.Title),
    vehicleType: l.VehicleType, vehicleCapacity: l.VehicleCapacity,
    driverName: l.DriverName, driverStatus: l.DriverStatus };
}

const splitList = (value: string) => value.split(/[;,|]/).map((item) => item.trim()).filter(Boolean);

function mapCity(city: Awaited<ReturnType<typeof db.cities.findFirst>> & { CityActivities: Awaited<ReturnType<typeof db.cityActivities.findMany>> }) {
  return { id: city.Id, name: city.Name, province: city.Province, latitude: city.Latitude, longitude: city.Longitude,
    description: city.Description, imageUrl: city.ImageUrl.trim(),
    interests: splitList(city.Interests), minNights: city.MinNights, idealNights: city.IdealNights, maxNights: city.MaxNights,
    popularity: city.Popularity, isFeatured: city.IsFeatured, sortOrder: city.SortOrder,
    activities: [...city.CityActivities].filter((activity) => activity.IsVisible)
      .sort((a, b) => a.Rank - b.Rank || a.Name.localeCompare(b.Name)).map(publicActivity) };
}

/** Public view of an activity. The affiliate tracking link is never included. */
function publicActivity(activity: Awaited<ReturnType<typeof db.cityActivities.findFirstOrThrow>>) {
  return { id: activity.Id, name: activity.Name, category: activity.Category, durationHours: activity.DurationHours,
    estimatedPriceUsd: money(activity.EstimatedPriceUsd), description: activity.Description, imageUrl: activity.ImageUrl,
    latitude: activity.Latitude, longitude: activity.Longitude, locationVerified: activity.LocationVerified,
    tags: splitList(activity.Tags), provider: activity.Provider, partnerUrl: activity.PartnerUrl,
    whyChosen: activity.WhyChosen, rank: activity.Rank };
}
type CityRow = NonNullable<Awaited<ReturnType<typeof db.cities.findFirst>>> & { CityActivities: Awaited<ReturnType<typeof db.cityActivities.findMany>> };
const matchCount = (city: CityRow, terms: string[]) => city.CityActivities.filter((activity) => terms.some((term) =>
  activity.Name.toLowerCase().includes(term.toLowerCase()) || activity.Category.toLowerCase().includes(term.toLowerCase()))).length;

catalogRoutes.get("/cities", route(async (_req, res) => {
  const [cities, visible] = await Promise.all([
    db.cities.findMany({ where: { IsVisible: true }, include: { CityActivities: { where: { IsVisible: true } } }, orderBy: [{ SortOrder: "asc" }, { Name: "asc" }] }),
    visibleDomainKeys(),
  ]);
  const publicNames = await publicCityNames(visible);
  res.json(cities.filter((city) => publicNames.has(city.Name.toLowerCase()))
    .map((city) => ({ ...city, CityActivities: city.CityActivities.filter((activity) => visible.has(activity.DomainKey && isDomainKey(activity.DomainKey) ? activity.DomainKey : domainForCategory(activity.Category, activity.Name))) }))
    .map((city) => mapCity(city)));
}));

catalogRoutes.get("/cities/by-activities", route(async (req, res) => {
  const terms = [...new Set(csv(req.query.activities).map((term) => term.toLowerCase()))];
  if (!terms.length) { res.status(400).json({ message: "Choose at least one activity." }); return; }
  const [cities, visible] = await Promise.all([db.cities.findMany({ where: { IsVisible: true }, include: { CityActivities: { where: { IsVisible: true } } } }), visibleDomainKeys()]);
  const publicNames = await publicCityNames(visible);
  res.json(cities.map((city) => ({ ...city, CityActivities: city.CityActivities.filter((activity) => visible.has(activity.DomainKey && isDomainKey(activity.DomainKey) ? activity.DomainKey : domainForCategory(activity.Category, activity.Name))) }))
    .filter((city) => publicNames.has(city.Name.toLowerCase()) && matchCount(city, terms) > 0)
    .sort((a, b) => matchCount(b, terms) - matchCount(a, terms) || a.Name.localeCompare(b.Name)).map((city) => mapCity(city)));
}));

catalogRoutes.get("/activities", route(async (_req, res) => {
  const [activities, visible] = await Promise.all([db.cityActivities.findMany({ where: { IsVisible: true, Cities: { IsVisible: true } },
    include: { Cities: true }, orderBy: [{ Rank: "asc" }, { Name: "asc" }] }), visibleDomainKeys()]);
  const publicNames = await publicCityNames(visible);
  res.json(activities.filter((a) => publicNames.has(a.Cities.Name.toLowerCase()) && visible.has(a.DomainKey && isDomainKey(a.DomainKey) ? a.DomainKey : domainForCategory(a.Category, a.Name)))
    .map((a) => ({ ...publicActivity(a), title: a.Name, cityId: a.CityId, city: a.Cities.Name, priceUsd: money(a.EstimatedPriceUsd),
      imageUrl: a.ImageUrl.trim() || a.Cities.ImageUrl.trim() })));
}));

/** Interests for the planner and filters: visible ones that at least one public activity uses. */
catalogRoutes.get("/interests", route(async (_req, res) => {
  const [interests, activities, visible] = await Promise.all([
    db.interest.findMany({ where: { isVisible: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.cityActivities.findMany({ where: { IsVisible: true, Cities: { IsVisible: true } }, select: { Category: true, DomainKey: true, Name: true } }),
    visibleDomainKeys(),
  ]);
  const used = new Map<string, number>();
  for (const activity of activities) {
    const domain = activity.DomainKey && isDomainKey(activity.DomainKey) ? activity.DomainKey : domainForCategory(activity.Category, activity.Name);
    if (visible.has(domain)) used.set(activity.Category.toLowerCase(), (used.get(activity.Category.toLowerCase()) ?? 0) + 1);
  }
  res.json(interests.filter((item) => used.has(item.name.toLowerCase())).map((item) => ({ id: item.id, name: item.name,
    description: item.description, imageUrl: item.imageUrl, activityCount: used.get(item.name.toLowerCase()) ?? 0 })));
}));

catalogRoutes.get("/partners", route(async (_req, res) => {
  const partners = await db.partner.findMany({ where: { isVisible: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  res.json(partners.map((item) => ({ id: item.id, name: item.name, role: item.role, website: item.website,
    logoUrl: item.logoUrl, description: item.description })));
}));

catalogRoutes.get("/packages", route(async (_req, res) => {
  const [cityNames, visible, allCities] = await Promise.all([publicCityNames(), visibleDomainKeys(), db.cities.findMany({ select: { Name: true } })]);
  const hidden = new Set(allCities.map((city) => city.Name.toLowerCase()).filter((name) => !cityNames.has(name)));
  const packages = await db.agencyPackages.findMany({ where: { IsActive: true, IsVisible: true,
    Suppliers: { VerificationStatus: 3 } }, include: { Suppliers: true }, orderBy: { Title: "asc" } });
  res.json(packages.filter((item) => domainsForPackage(item.Title, item.HighlightsJson, item.DomainKey).every((key) => visible.has(key)) && !item.DestinationsCsv.split(",").some((name) => hidden.has(name.trim().toLowerCase())))
    .map((item) => ({ id: item.Id, supplierId: item.SupplierId, supplierName: item.Suppliers.BusinessName,
      title: item.Title, durationNights: item.DurationNights, destinationsCsv: item.DestinationsCsv,
      priceFromUsd: money(item.PriceFromUsd), highlights: parseHighlights(item.HighlightsJson) })));
}));

catalogRoutes.get("/agencies/:supplierId/packages", route(async (req, res) => {
  const supplier = await db.suppliers.findFirst({ where: { Id: param(req.params.supplierId), VerificationStatus: 3 } });
  if (!supplier) { res.sendStatus(404); return; }
  const packages = await db.agencyPackages.findMany({ where: { SupplierId: supplier.Id, IsActive: true, IsVisible: true }, orderBy: { PriceFromUsd: "asc" } });
  const [cityNames, visible, allCities] = await Promise.all([publicCityNames(), visibleDomainKeys(), db.cities.findMany({ select: { Name: true } })]);
  const hidden = new Set(allCities.map((city) => city.Name.toLowerCase()).filter((name) => !cityNames.has(name)));
  res.json(packages.filter((p) => domainsForPackage(p.Title, p.HighlightsJson, p.DomainKey).every((key) => visible.has(key)) && !p.DestinationsCsv.split(",").some((name) => hidden.has(name.trim().toLowerCase()))).map((p) => ({ id: p.Id, supplierId: p.SupplierId, title: p.Title, durationNights: p.DurationNights,
    destinationsCsv: p.DestinationsCsv, priceFromUsd: money(p.PriceFromUsd), highlights: parseHighlights(p.HighlightsJson) })));
}));

catalogRoutes.post("/upload-image", requireRole("Supplier", "Agency", "Planner", "Admin"), handleUpload,
  route(async (req, res) => { res.json({ imageUrl: await saveImage(req.file) }); }));

function parseHighlights(value: string): string[] {
  try { const parsed: unknown = JSON.parse(value); return Array.isArray(parsed) ? parsed.map(String) : []; }
  catch { return []; }
}

catalogRoutes.get("/agencies", route(async (_req, res) => {
  const [cityNames, visible, allCities] = await Promise.all([publicCityNames(), visibleDomainKeys(), db.cities.findMany({ select: { Name: true } })]);
  const hidden = new Set(allCities.map((city) => city.Name.toLowerCase()).filter((name) => !cityNames.has(name)));
  const agencyRole = await db.aspNetRoles.findFirst({ where: { NormalizedName: "AGENCY" } });
  const owners = agencyRole ? await db.aspNetUserRoles.findMany({ where: { RoleId: agencyRole.Id }, select: { UserId: true } }) : [];
  const ownerIds = owners.map((owner) => owner.UserId);
  const suppliers = await db.suppliers.findMany({ where: { VerificationStatus: 3, OR: [
    { OwnerUserId: { in: ownerIds } }, { BusinessName: { contains: "travel agency", mode: "insensitive" } },
    { BusinessName: { contains: "tours", mode: "insensitive" } },
  ] }, include: { AgencyPackages: { where: { IsActive: true, IsVisible: true } } }, orderBy: { BusinessName: "asc" } });
  res.json(suppliers.map((s) => ({ id: s.Id, businessName: s.BusinessName, cityDistrict: s.CityDistrict,
    sltdaLicenseNumber: s.SltdaLicenseNumber, isVerified: true,
    summary: `Verified Sri Lankan travel agency based in ${s.CityDistrict}.`,
    packages: s.AgencyPackages.filter((p) => domainsForPackage(p.Title, p.HighlightsJson, p.DomainKey).every((key) => visible.has(key)) && !p.DestinationsCsv.split(",").some((name) => hidden.has(name.trim().toLowerCase())))
      .map((p) => ({ packageId: p.Id, title: p.Title, durationNights: p.DurationNights,
      destinationsCsv: p.DestinationsCsv, priceFromUsd: money(p.PriceFromUsd), highlights: parseHighlights(p.HighlightsJson).join(", ") })) })).filter((agency) => agency.packages.length > 0 || visible.has("stay")));
}));

const aliases: Record<string, string> = {
  stays: "Stay", hotels: "Stay", food: "Restaurant", restaurants: "Restaurant",
  "night clubs": "ClubOrPub", pubs: "ClubOrPub", adventures: "Activity", shows: "ShowOrEvent",
  transport: "LocalTransport",
};
export const listListings = route(async (req, res) => {
  const requested = String(req.query.category ?? "All");
  const category = aliases[requested.toLowerCase()] ?? requested;
  const categoryIndex = enumIndex(categories, category, -1);
  if (requested.toLowerCase() !== "all" && categoryIndex < 0) { res.status(400).json({ message: "Unknown listing category." }); return; }
  const destination = String(req.query.destination ?? "");
  const q = String(req.query.q ?? req.query.search ?? "");
  const starRating = req.query.starRating == null ? undefined : Number(req.query.starRating);
  const minPrice = req.query.minPriceUsd == null ? undefined : Number(req.query.minPriceUsd);
  const maxPrice = req.query.maxPriceUsd == null ? undefined : Number(req.query.maxPriceUsd);
  const deposit = req.query.allowsDeposit == null ? undefined : String(req.query.allowsDeposit).toLowerCase() === "true";
  const policy = String(req.query.cancellationPolicy ?? "");
  const [visible, allCities] = await Promise.all([visibleDomainKeys(), db.cities.findMany({ select: { Name: true } })]);
  const publicNames = await publicCityNames(visible);
  const hiddenCities = allCities.filter((city) => !publicNames.has(city.Name.toLowerCase()));
  const listings = await db.listings.findMany({ where: {
    IsPublished: true, IsVisible: true,
    ...(categoryIndex >= 0 ? { Category: categoryIndex } : {}),
    ...(destination && destination.toLowerCase() !== "all" ? { Destination: { equals: destination.trim(), mode: "insensitive" as const } } : {}),
    ...(Number.isFinite(starRating) ? { StarRating: starRating } : {}),
    ...(Number.isFinite(minPrice) ? { BasePriceUsd: { gte: minPrice } } : {}),
    ...(Number.isFinite(maxPrice) ? { BasePriceUsd: { lte: maxPrice } } : {}),
    ...(deposit === undefined ? {} : { AllowsDeposit: deposit }),
    ...(policy ? { CancellationPolicyText: { contains: policy.trim(), mode: "insensitive" as const } } : {}),
    ...(q ? { OR: [{ Title: { contains: q.trim(), mode: "insensitive" as const } },
      { Destination: { contains: q.trim(), mode: "insensitive" as const } }] } : {}),
  }, include: { Suppliers: true }, orderBy: [{ Destination: "asc" }, { Title: "asc" }] });
  const hidden = new Set(hiddenCities.map((city) => city.Name.toLowerCase()));
  res.json(listings.filter((listing) => !hidden.has(listing.Destination.toLowerCase()) && visible.has(domainForListing(listing.Category, listing.Title, listing.DomainKey))).map(listingSummary));
});
listingRoutes.get("/", listListings);
catalogRoutes.get("/listings", listListings);

const listingDetail = route(async (req, res) => {
  const listing = await db.listings.findUnique({ where: { Id: param(req.params.id) }, include: { Suppliers: true } });
  const visible = await visibleDomainKeys();
  const city = listing && await db.cities.findFirst({ where: { Name: { equals: listing.Destination, mode: "insensitive" } }, select: { Name: true } });
  const publicNames = await publicCityNames(visible);
  if (!listing || !listing.IsPublished || !listing.IsVisible || (city && !publicNames.has(city.Name.toLowerCase())) || !visible.has(domainForListing(listing.Category, listing.Title, listing.DomainKey))) { res.sendStatus(404); return; }
  res.json(listingSummary(listing));
});
listingRoutes.get("/:id", listingDetail);
catalogRoutes.get("/listings/:id", listingDetail);
