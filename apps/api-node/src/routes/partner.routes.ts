import { Router } from "express";
import { db } from "../db";
import type { Suppliers, Listings } from "../generated/prisma/client";
import { categories, dateOnly, enumIndex, enumName, hasEnum, id, money, now, param, parseDate, route, supplierStatuses, tripStatuses, bookingPaths, verificationStatuses } from "../lib/core";
import { sriLankaImageForLocation } from "../lib/catalogImages";
import { requireRole } from "../middleware/auth";

export const supplierRoutes = Router();
export const plannerRoutes = Router();
supplierRoutes.use(requireRole("Supplier", "Admin"));
plannerRoutes.use(requireRole("Planner", "Agency", "Admin"));

function profileDto(s: Suppliers) { return {
  id: s.Id, supplierCode: s.SupplierCode, ownerUserId: s.OwnerUserId, businessName: s.BusinessName,
  primaryCategory: enumName(categories, s.PrimaryCategory), cityDistrict: s.CityDistrict,
  contactEmail: s.ContactEmail, contactPhone: s.ContactPhone, sltdaLicenseNumber: s.SltdaLicenseNumber,
  licenseExpiryDate: dateOnly(s.LicenseExpiryDate), verificationStatus: enumName(verificationStatuses, s.VerificationStatus),
  commissionRate: money(s.CommissionRate), bankAccountMasked: s.BankAccountMasked,
  agreementStatus: s.AgreementStatus, hasApprovedAgreementPdf: s.AgreementStatus === "APPROVED" && !!s.AgreementPdfData,
}; }
function listingDto(l: Listings) { return {
  id: l.Id, title: l.Title, description: l.Description, category: enumName(categories, l.Category),
  destination: l.Destination, starRating: l.StarRating, basePriceUsd: money(l.BasePriceUsd), pricingUnit: l.PricingUnit,
  requiresManualCheck: l.RequiresManualCheck, allowsDeposit: l.AllowsDeposit,
  cancellationPolicyText: l.CancellationPolicyText, freeCancellationDaysBefore: l.FreeCancellationDaysBefore,
  isPublished: l.IsPublished,
  imageUrl: l.ImageUrl.trim() || sriLankaImageForLocation(l.Destination || l.Title),
  vehicleType: l.VehicleType,
  vehicleCapacity: l.VehicleCapacity, driverName: l.DriverName, driverStatus: l.DriverStatus,
}; }
function imageUrlValid(value: unknown): boolean {
  if (typeof value !== "string" || !value.trim() || value.length > 2048) return false;
  if (value.startsWith("/images/") || value.startsWith("/uploads/")) return !value.includes("..");
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
function isTransport(category: number): boolean { return category === 5 || category === 6; }
function validateListing(input: Record<string, unknown>, supplier: Suppliers, category: number): string | null {
  if (supplier.VerificationStatus !== 3 || !supplier.SltdaLicenseNumber || !supplier.LicenseExpiryDate || supplier.LicenseExpiryDate < now())
    return "A verified supplier profile with a current SLTDA licence is required before publishing.";
  if (!String(input.title ?? "").trim() || !String(input.destination ?? "").trim() || Number(input.basePriceUsd) <= 0)
    return "Title, destination, and a positive price are required.";
  if (!String(input.description ?? "").trim() || String(input.description).length > 2000)
    return "Description is required and must be 2000 characters or fewer.";
  if (category === 0 && input.starRating !== 3 && input.starRating !== 5)
    return "Hotel listings must select the 3-star or 5-star tier.";
  if (!String(input.cancellationPolicyText ?? "").trim() || input.freeCancellationDaysBefore == null ||
      Number(input.freeCancellationDaysBefore) < 0 || Number(input.freeCancellationDaysBefore) > 365)
    return "A cancellation policy and valid free-cancellation days are required.";
  if (isTransport(category) && (!String(input.vehicleType ?? "").trim() || Number(input.vehicleCapacity ?? 0) < 1))
    return "Transport listings need a vehicle type and capacity.";
  return null;
}
function listingData(input: Record<string, unknown>, category: number) { return {
  Title: String(input.title ?? "").trim(), Description: String(input.description ?? "").trim(),
  Category: category, Destination: String(input.destination ?? "").trim(),
  StarRating: input.starRating == null ? null : Number(input.starRating), BasePriceUsd: Number(input.basePriceUsd ?? 0),
  PricingUnit: String(input.pricingUnit || "person").trim(), RequiresManualCheck: Boolean(input.requiresManualCheck),
  AllowsDeposit: Boolean(input.allowsDeposit), CancellationPolicyText: String(input.cancellationPolicyText ?? "").trim(),
  FreeCancellationDaysBefore: input.freeCancellationDaysBefore == null ? null : Number(input.freeCancellationDaysBefore),
  ImageUrl: String(input.imageUrl).trim(), VehicleType: isTransport(category) ? String(input.vehicleType ?? "").trim() : "",
  VehicleCapacity: isTransport(category) ? Number(input.vehicleCapacity) : null,
  DriverName: isTransport(category) ? String(input.driverName ?? "").trim() : "",
  DriverStatus: isTransport(category) ? String(input.driverStatus || "Pending assignment").trim() : "",
}; }

supplierRoutes.get("/profile", route(async (req, res) => {
  const supplier = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
  if (!supplier) { res.status(404).json({ message: "Supplier profile not configured yet." }); return; }
  res.json(profileDto(supplier));
}));

supplierRoutes.post("/profile", route(async (req, res) => {
  const input = req.body as Record<string, unknown>;
  const category = enumIndex(categories, input.primaryCategory, 3);
  const existing = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
  const timestamp = now();
  const data = {
    BusinessName: String(input.businessName ?? "").trim(), PrimaryCategory: category,
    CityDistrict: String(input.cityDistrict ?? "").trim(), ContactEmail: String(input.contactEmail ?? "").trim(),
    ContactPhone: String(input.contactPhone ?? "").trim(),
    SltdaLicenseNumber: input.sltdaLicenseNumber == null ? null : String(input.sltdaLicenseNumber).trim(),
    LicenseExpiryDate: parseDate(input.licenseExpiryDate),
    BankAccountMasked: input.bankAccountMasked == null ? null : String(input.bankAccountMasked).trim(), UpdatedAtUtc: timestamp,
  };
  let supplier: Suppliers;
  if (existing) supplier = await db.suppliers.update({ where: { Id: existing.Id }, data });
  else {
    let code = `S-${Math.floor(1000 + Math.random() * 8999)}`;
    while (await db.suppliers.findFirst({ where: { SupplierCode: code } })) code = `S-${Math.floor(1000 + Math.random() * 8999)}`;
    supplier = await db.suppliers.create({ data: { Id: id(), SupplierCode: code, OwnerUserId: req.user!.id,
      ...data, VerificationStatus: 1, CommissionRate: category === 0 ? .12 : .15, CreatedAtUtc: timestamp } });
  }
  res.json(profileDto(supplier));
}));

supplierRoutes.get("/listings", route(async (req, res) => {
  const supplier = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
  if (!supplier) { res.json([]); return; }
  const listings = await db.listings.findMany({ where: { SupplierId: supplier.Id }, orderBy: { CreatedAtUtc: "desc" } });
  res.json(listings.map(listingDto));
}));

supplierRoutes.post("/listings", route(async (req, res) => {
  const supplier = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
  if (!supplier) { res.status(400).json({ message: "Complete your supplier profile before adding listings." }); return; }
  const input = req.body as Record<string, unknown>;
  if (!imageUrlValid(input.imageUrl)) { res.status(400).json({ message: "ImageUrl is required. Upload a photo or provide a valid HTTPS or local image URL." }); return; }
  if (!hasEnum(categories, input.category)) { res.status(400).json({ message: "Choose a valid supplier category." }); return; }
  const category = enumIndex(categories, input.category);
  const message = validateListing(input, supplier, category);
  if (message) { res.status(400).json({ message }); return; }
  const timestamp = now();
  const listing = await db.listings.create({ data: { Id: id(), SupplierId: supplier.Id, ...listingData(input, category),
    IsPublished: true, CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } });
  res.json(listingDto(listing));
}));

supplierRoutes.put("/listings/:listingId", route(async (req, res) => {
  const listing = await db.listings.findUnique({ where: { Id: param(req.params.listingId) }, include: { Suppliers: true } });
  if (!listing || listing.Suppliers.OwnerUserId !== req.user!.id) { res.sendStatus(404); return; }
  const input = req.body as Record<string, unknown>;
  if (!imageUrlValid(input.imageUrl)) { res.status(400).json({ message: "ImageUrl is required. Upload a photo or provide a valid HTTPS or local image URL." }); return; }
  if (!hasEnum(categories, input.category)) { res.status(400).json({ message: "Unknown listing category." }); return; }
  const category = enumIndex(categories, input.category);
  const message = validateListing(input, listing.Suppliers, category);
  if (message) { res.status(400).json({ message }); return; }
  const updated = await db.listings.update({ where: { Id: listing.Id }, data: { ...listingData(input, category), UpdatedAtUtc: now() } });
  res.json(listingDto(updated));
}));

supplierRoutes.get("/availability-requests", route(async (req, res) => {
  const supplier = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
  const isAdmin = req.user!.roles.includes("Admin");
  // Suppliers only ever see requests for their own listings; no profile means nothing to see.
  if (!isAdmin && !supplier) { res.json([]); return; }
  const items = await db.itineraryItems.findMany({ where: isAdmin ? {} : { Listings: { SupplierId: supplier!.Id } },
    include: { Listings: true, TripDrafts: true }, orderBy: { CreatedAtUtc: "desc" } });
  res.json(items.map((item) => ({ itineraryItemId: item.Id, tripReferenceCode: item.TripDrafts.ReferenceCode,
    leadFullName: item.TripDrafts.LeadFullName, listingTitle: item.Listings?.Title ?? item.CustomTitle,
    destination: item.Listings?.Destination ?? "Sri Lanka", serviceDate: dateOnly(item.ServiceDate), quantity: item.Quantity,
    estimatedPriceUsd: money(item.EstimatedPriceUsd), confirmedPriceUsd: item.ConfirmedPriceUsd == null ? null : money(item.ConfirmedPriceUsd),
    supplierStatus: enumName(supplierStatuses, item.SupplierStatus), supplierReplyDeadlineUtc: item.SupplierReplyDeadlineUtc })));
}));

supplierRoutes.post("/availability-requests/:itemId/respond", route(async (req, res) => {
  const item = await db.itineraryItems.findUnique({ where: { Id: param(req.params.itemId) }, include: { Listings: true } });
  if (!item) { res.status(404).json({ message: "Itinerary item not found." }); return; }
  if (!req.user!.roles.includes("Admin")) {
    const supplier = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
    if (!supplier || item.Listings?.SupplierId !== supplier.Id) { res.sendStatus(403); return; }
  }
  const status = enumIndex(supplierStatuses, req.body?.decision, -1);
  if (status < 0) { res.status(400).json({ message: "Invalid decision. Use Confirmed, Declined, or NeedsReplacement." }); return; }
  const price = Number(req.body?.confirmedPriceUsd ?? 0);
  const confirmed = price > 0 ? price : status === 2 && item.ConfirmedPriceUsd == null ? money(item.EstimatedPriceUsd) : item.ConfirmedPriceUsd;
  await db.$transaction(async (tx) => {
    await tx.itineraryItems.update({ where: { Id: item.Id }, data: { SupplierStatus: status, ConfirmedPriceUsd: confirmed, UpdatedAtUtc: now() } });
    await tx.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: req.user!.id,
      ActorRole: req.user!.roles[0] ?? "Supplier", Action: `SupplierAvailability_${enumName(supplierStatuses, status)}`,
      EntityName: "ItineraryItem", EntityId: item.Id,
      AfterJson: JSON.stringify({ status: enumName(supplierStatuses, status), confirmedPriceUsd: money(confirmed) }),
      Source: "Partner portal" } });
  });
  res.json({ message: `Item updated to ${enumName(supplierStatuses, status)}.` });
}));

plannerRoutes.get("/trips", route(async (_req, res) => {
  const drafts = await db.tripDrafts.findMany({ include: { ItineraryItems: true }, orderBy: { UpdatedAtUtc: "desc" } });
  res.json(drafts.map((draft) => ({ id: draft.Id, referenceCode: draft.ReferenceCode, leadFullName: draft.LeadFullName,
    leadEmail: draft.LeadEmail, destinationsCsv: draft.DestinationsCsv, startDate: dateOnly(draft.StartDate),
    nights: draft.Nights, adults: draft.Adults, children: draft.Children,
    selectedPath: enumName(bookingPaths, draft.SelectedPath), status: enumName(tripStatuses, draft.Status),
    assignedStaffOrAgencyId: draft.AssignedStaffOrAgencyId, itemsCount: draft.ItineraryItems.length,
    estimatedTotalUsd: draft.ItineraryItems.reduce((sum, item) => sum + money(item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd) * item.Quantity, 0) })));
}));

plannerRoutes.post("/trips/:draftId/claim", route(async (req, res) => {
  const draft = await db.tripDrafts.findUnique({ where: { Id: param(req.params.draftId) } });
  if (!draft) { res.status(404).json({ message: "Trip draft not found." }); return; }
  await db.tripDrafts.update({ where: { Id: draft.Id }, data: {
    AssignedStaffOrAgencyId: req.user!.id, Status: draft.Status === 0 ? 1 : draft.Status, UpdatedAtUtc: now(),
  } });
  res.json({ message: `Trip ${draft.ReferenceCode} assigned to your workspace.` });
}));

plannerRoutes.post("/trips/:draftId/dispatch-sla-checks", route(async (req, res) => {
  const draft = await db.tripDrafts.findUnique({ where: { Id: param(req.params.draftId) } });
  if (!draft) { res.status(404).json({ message: "Trip draft not found." }); return; }
  const timestamp = now();
  await db.$transaction(async (tx) => {
    await tx.itineraryItems.updateMany({ where: { TripDraftId: draft.Id, SupplierStatus: 0 }, data: {
      SupplierStatus: 1, SupplierReplyDeadlineUtc: new Date(Date.now() + 4 * 3_600_000), UpdatedAtUtc: timestamp,
    } });
    await tx.tripDrafts.update({ where: { Id: draft.Id }, data: { Status: 1, UpdatedAtUtc: timestamp } });
  });
  res.json({ message: "4-hour SLA availability checks dispatched to suppliers." });
}));

plannerRoutes.patch("/items/:itemId", route(async (req, res) => {
  const item = await db.itineraryItems.findUnique({ where: { Id: param(req.params.itemId) } });
  if (!item) { res.status(404).json({ message: "Itinerary item not found." }); return; }
  const status = enumIndex(supplierStatuses, req.body?.supplierStatus, -1);
  const price = Number(req.body?.confirmedPriceUsd ?? 0);
  await db.itineraryItems.update({ where: { Id: item.Id }, data: {
    ...(status >= 0 ? { SupplierStatus: status } : {}), ...(price > 0 ? { ConfirmedPriceUsd: price } : {}), UpdatedAtUtc: now(),
  } });
  res.json({ message: "Itinerary item updated." });
}));
