import { Router } from "express";
import { db } from "../db";
import { categories, csv, enumIndex, enumName, money, param, route } from "../lib/core";
import { sriLankaImageForLocation } from "../lib/catalogImages";
import { requireRole } from "../middleware/auth";
import { handleUpload, saveImage } from "../middleware/upload";
import { publicAgencyIds } from "../lib/publicAgencies";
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

function mapCity(city: Awaited<ReturnType<typeof db.cities.findFirst>> & { CityActivities: Awaited<ReturnType<typeof db.cityActivities.findMany>> }) {
  return { id: city.Id, name: city.Name, province: city.Province, latitude: city.Latitude, longitude: city.Longitude,
    description: city.Description, imageUrl: city.ImageUrl.trim() || sriLankaImageForLocation(city.Name),
    activities: [...city.CityActivities].filter((activity) => activity.IsVisible).sort((a, b) => a.Name.localeCompare(b.Name)).map((activity) => ({
      id: activity.Id, name: activity.Name, category: activity.Category, durationHours: activity.DurationHours,
      estimatedPriceUsd: money(activity.EstimatedPriceUsd), description: activity.Description, imageUrl: activity.ImageUrl,
    })) };
}
type CityRow = NonNullable<Awaited<ReturnType<typeof db.cities.findFirst>>> & { CityActivities: Awaited<ReturnType<typeof db.cityActivities.findMany>> };
const matchCount = (city: CityRow, terms: string[]) => city.CityActivities.filter((activity) => terms.some((term) =>
  activity.Name.toLowerCase().includes(term.toLowerCase()) || activity.Category.toLowerCase().includes(term.toLowerCase()))).length;

catalogRoutes.get("/cities", route(async (_req, res) => {
  const [cities, visible] = await Promise.all([
    db.cities.findMany({ where: { IsVisible: true }, include: { CityActivities: { where: { IsVisible: true } } }, orderBy: { Name: "asc" } }),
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
    include: { Cities: true }, orderBy: { Name: "asc" } }), visibleDomainKeys()]);
  const publicNames = await publicCityNames(visible);
  res.json(activities.filter((a) => publicNames.has(a.Cities.Name.toLowerCase()) && visible.has(a.DomainKey && isDomainKey(a.DomainKey) ? a.DomainKey : domainForCategory(a.Category, a.Name))).map((a) => ({ id: a.Id, title: a.Name, cityId: a.CityId, city: a.Cities.Name,
    category: a.Category, durationHours: a.DurationHours, priceUsd: money(a.EstimatedPriceUsd),
    description: a.Description, imageUrl: a.ImageUrl.trim() || sriLankaImageForLocation(a.Cities.Name) })));
}));

catalogRoutes.get("/packages", route(async (_req, res) => {
  const [cityNames, visible, allCities] = await Promise.all([publicCityNames(), visibleDomainKeys(), db.cities.findMany({ select: { Name: true } })]);
  const hidden = new Set(allCities.map((city) => city.Name.toLowerCase()).filter((name) => !cityNames.has(name)));
  const packages = await db.agencyPackages.findMany({ where: { IsActive: true, IsVisible: true,
    Suppliers: { Id: { in: publicAgencyIds }, VerificationStatus: 3 } }, include: { Suppliers: true }, orderBy: { Title: "asc" } });
  res.json(packages.filter((item) => domainsForPackage(item.Title, item.HighlightsJson, item.DomainKey).every((key) => visible.has(key)) && !item.DestinationsCsv.split(",").some((name) => hidden.has(name.trim().toLowerCase())))
    .map((item) => ({ id: item.Id, supplierId: item.SupplierId, supplierName: item.Suppliers.BusinessName,
      title: item.Title, durationNights: item.DurationNights, destinationsCsv: item.DestinationsCsv,
      priceFromUsd: money(item.PriceFromUsd), highlights: parseHighlights(item.HighlightsJson) })));
}));

catalogRoutes.get("/agencies/:supplierId/packages", route(async (req, res) => {
  const supplierId = param(req.params.supplierId).toLowerCase();
  if (!publicAgencyIds.includes(supplierId)) { res.sendStatus(404); return; }
  const supplier = await db.suppliers.findFirst({ where: { Id: supplierId, VerificationStatus: 3 } });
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
  const suppliers = await db.suppliers.findMany({ where: { Id: { in: publicAgencyIds }, VerificationStatus: 3, OR: [
    { OwnerUserId: { in: ownerIds } }, { BusinessName: { contains: "travel agency", mode: "insensitive" } },
    { BusinessName: { contains: "tours", mode: "insensitive" } },
  ] }, include: { AgencyPackages: { where: { IsActive: true, IsVisible: true } } }, orderBy: { BusinessName: "asc" } });
  res.json(suppliers.map((s) => ({ id: s.Id, businessName: s.BusinessName, cityDistrict: s.CityDistrict,
    sltdaLicenseNumber: null, isVerified: true,
    summary: `Travel agency based in ${s.CityDistrict}.`,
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
