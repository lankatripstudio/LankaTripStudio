import { Router } from "express";
import { db } from "../db";
import { bookingPaths, dateOnly, enumName, id, money, now, param, roundMoney, route, tripStatuses } from "../lib/core";
import { requireRole } from "../middleware/auth";
import { bookingDto } from "./checkout.routes";
import { listingSummary } from "./catalog.routes";
import { domainForListing, publicCityNames, visibleDomainKeys } from "../lib/domainVisibility";

export const agencyRoutes = Router();
export const modelBRoutes = Router();
agencyRoutes.use(requireRole("Agency", "Admin"));

agencyRoutes.get("/briefs", route(async (req, res) => {
  const supplier = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
  const drafts = await db.tripDrafts.findMany({ where: { SelectedPath: 2,
    ...(!req.user!.roles.includes("Admin") ? { AssignedStaffOrAgencyId: supplier?.Id ?? "00000000-0000-0000-0000-000000000000" } : {}),
  }, include: { ItineraryItems: true }, orderBy: { UpdatedAtUtc: "desc" } });
  res.json(drafts.map((draft) => ({ id: draft.Id, referenceCode: draft.ReferenceCode,
    leadFullName: draft.LeadFullName, leadEmail: draft.LeadEmail, destinationsCsv: draft.DestinationsCsv,
    startDate: dateOnly(draft.StartDate), nights: draft.Nights, adults: draft.Adults, children: draft.Children,
    selectedPath: enumName(bookingPaths, draft.SelectedPath), status: enumName(tripStatuses, draft.Status),
    assignedStaffOrAgencyId: draft.AssignedStaffOrAgencyId, itemsCount: draft.ItineraryItems.length,
    estimatedTotalUsd: draft.ItineraryItems.reduce((sum, item) => sum + money(item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd) * item.Quantity, 0) })));
}));

agencyRoutes.post("/briefs/:draftId/proposals", route(async (req, res) => {
  const supplier = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
  const draft = await db.tripDrafts.findUnique({ where: { Id: param(req.params.draftId) }, include: {
    ItineraryItems: { include: { Listings: { include: { Suppliers: true } } } }, Quotes: true,
  } });
  if (!draft) { res.status(404).json({ message: "Trip draft not found." }); return; }
  if (draft.SelectedPath !== 2 || (!req.user!.roles.includes("Admin") && draft.AssignedStaffOrAgencyId !== supplier?.Id)) {
    res.sendStatus(403); return;
  }
  if (!draft.ItineraryItems.length) { res.status(400).json({ message: "Add at least one itinerary item before generating a quote." }); return; }
  const subtotal = draft.ItineraryItems.reduce((sum, item) => sum + money(item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd) * item.Quantity, 0);
  const taxes = roundMoney(subtotal * .10), fee = roundMoney(subtotal * .03);
  const disclosed = roundMoney(draft.ItineraryItems.reduce((sum, item) => sum + money(item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd)
    * item.Quantity * money(item.Listings?.Suppliers.CommissionRate ?? .12), 0));
  const total = subtotal + taxes + fee;
  const deposit = draft.ItineraryItems.some((item) => item.Listings?.AllowsDeposit) ? roundMoney(total * .25) : null;
  const version = Math.max(0, ...draft.Quotes.map((quote) => quote.Version)) + 1;
  const timestamp = now();
  const quote = await db.quotes.create({ data: { Id: id(), TripDraftId: draft.Id, Version: version,
    ItemsSubtotalUsd: subtotal, TaxesUsd: taxes, ServiceFeeUsd: fee, PlatformCommissionDisclosedUsd: disclosed,
    TotalUsd: total, EligibleDepositUsd: deposit, ExpiresAtUtc: new Date(timestamp.getTime() + 24 * 3_600_000),
    IsAccepted: false, CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } });
  res.json({ id: quote.Id, tripDraftId: draft.Id, referenceCode: draft.ReferenceCode, version,
    itemsSubtotalUsd: subtotal, taxesUsd: taxes, serviceFeeUsd: fee,
    platformCommissionDisclosedUsd: disclosed, totalUsd: total, eligibleDepositUsd: deposit,
    expiresAtUtc: quote.ExpiresAtUtc, isAccepted: false });
}));

agencyRoutes.post("/briefs/:draftId/confirm", route(async (req, res) => {
  const supplier = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
  const draft = await db.tripDrafts.findUnique({ where: { Id: param(req.params.draftId) } });
  if (!draft) { res.status(404).json({ message: "Trip draft not found." }); return; }
  if (draft.SelectedPath !== 2 || (!req.user!.roles.includes("Admin") && draft.AssignedStaffOrAgencyId !== supplier?.Id)) {
    res.sendStatus(403); return;
  }
  const booking = await db.bookings.findFirst({ where: { TripDraftId: draft.Id } });
  if (!booking) { res.status(400).json({ message: "The traveler must complete checkout before booking confirmation." }); return; }
  await db.$transaction(async (tx) => {
    await tx.bookings.update({ where: { Id: booking.Id }, data: { OperationalStatus: 3, UpdatedAtUtc: now() } });
    await tx.tripDrafts.update({ where: { Id: draft.Id }, data: { Status: 3, UpdatedAtUtc: now() } });
  });
  res.json(await bookingDto(booking.Id));
}));

modelBRoutes.get("/recommendations", route(async (req, res) => {
  const destination = String(req.query.destination ?? "").trim();
  const [publicCities, visible, allCities] = await Promise.all([publicCityNames(), visibleDomainKeys(), db.cities.findMany({ select: { Name: true } })]);
  const hidden = new Set(allCities.map((city) => city.Name.toLowerCase()).filter((name) => !publicCities.has(name)));
  const listings = await db.listings.findMany({ where: { IsPublished: true, IsVisible: true,
    ...(destination ? { Destination: { equals: destination, mode: "insensitive" as const } } : {}),
    Suppliers: { VerificationStatus: 3 },
  }, include: { Suppliers: true }, orderBy: { BasePriceUsd: "asc" } });
  const eligible = listings.filter((listing) => !hidden.has(listing.Destination.toLowerCase()) && visible.has(domainForListing(listing.Category, listing.Title, listing.DomainKey)) && listing.Suppliers.SltdaLicenseNumber &&
    listing.Suppliers.LicenseExpiryDate && listing.Suppliers.LicenseExpiryDate >= now() &&
    listing.ImageUrl && listing.Title && listing.Description && money(listing.BasePriceUsd) > 0 &&
    listing.CancellationPolicyText && listing.FreeCancellationDaysBefore != null &&
    (listing.Category !== 0 || listing.StarRating === 3 || listing.StarRating === 5) &&
    (listing.Category !== 5 && listing.Category !== 6 || listing.VehicleType && (listing.VehicleCapacity ?? 0) > 0));
  res.json({ hotels3Star: eligible.filter((listing) => listing.Category === 0 && listing.StarRating === 3).map(listingSummary),
    hotels5Star: eligible.filter((listing) => listing.Category === 0 && listing.StarRating === 5).map(listingSummary),
    transport: eligible.filter((listing) => listing.Category === 5 || listing.Category === 6).map(listingSummary) });
}));
