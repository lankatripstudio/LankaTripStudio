import { Router } from "express";
import PDFDocument from "pdfkit";
import { z } from "zod";
import type { Prisma } from "../generated/prisma/client";
import { db } from "../db";
import { domainForListing, publicCityNames, visibleDomainKeys } from "../lib/domainVisibility";
import { auditData } from "../lib/audit";
import { parseArrivalDay } from "../services/arrivalDay";
import { parseDepartureDay } from "../services/departureDay";
import { assessRoute } from "../utils/routeFeasibility";
import { parseDateOnly } from "../services/consultationSlots";
import { bookingPaths, categories, dateOnly, enumIndex, enumName, id, money, now, param, parseDate, paymentStatuses, reference, roundMoney, route, supplierStatuses, tripStatuses } from "../lib/core";

export const draftRoutes = Router();
export const basketRoutes = Router();
export const generatedPlanningRoutes = Router();

export const generatedPlanSchema = z.object({
  model: z.enum(["A", "B"]),
  arrivalDate: z.iso.date(),
  departureDate: z.iso.date(),
  guestsSummary: z.object({ adults: z.number().int().min(1).max(30), children: z.number().int().min(0).max(30),
    childrenAges: z.array(z.number().int().min(0).max(12)).max(30) }),
  tier: z.enum(["Budget", "Medium", "Luxury"]).nullable(),
  destinations: z.array(z.object({ city: z.string().min(1).max(80), stayNights: z.number().int().min(0).max(31) })).min(1).max(31),
  itineraryData: z.object({
    days: z.array(z.object({ dayNumber: z.number().int().min(1).max(31), date: z.iso.date(),
      city: z.string().min(1).max(80), title: z.string().max(300), description: z.string().max(5000),
      places: z.array(z.object({ name: z.string().max(150), category: z.string().max(100).optional() }).passthrough()).max(30).default([]),
      suggestedActivities: z.array(z.string().max(300)).max(30).default([]) }).passthrough()).min(1).max(31),
    arrivalDayPreference: z.string().max(40), arrivalColomboActivities: z.array(z.string().max(150)).max(30),
    departureDayPreference: z.string().max(40), departureTime: z.string().max(20),
    departureActivities: z.array(z.string().max(150)).max(30),
    bookedHotels: z.array(z.object({ listingId: z.string().max(100), title: z.string().max(200),
      city: z.string().max(80), tier: z.enum(["Normal", "Budget", "Luxury"]),
      stopIndex: z.number().int().min(0).max(30), basePriceUsd: z.number().nonnegative().nullable() })).max(100),
  }),
}).refine((plan) => {
  const start = Date.parse(`${plan.arrivalDate}T00:00:00Z`);
  const end = Date.parse(`${plan.departureDate}T00:00:00Z`);
  const totalDays = Math.round((end - start) / 86_400_000) + 1;
  return totalDays >= 1 && totalDays <= 31 && plan.itineraryData.days.length === totalDays &&
    plan.guestsSummary.childrenAges.length === plan.guestsSummary.children &&
    plan.destinations.reduce((nights, stop) => nights + stop.stayNights, 0) === totalDays - 1 &&
    plan.itineraryData.days.every((day, index) => day.dayNumber === index + 1 &&
      day.date === new Date(start + index * 86_400_000).toISOString().slice(0, 10));
},
{ message: "Itinerary days must match the selected travel dates." });

generatedPlanningRoutes.post("/save-generated", route(async (req, res) => {
  const parsed = generatedPlanSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Provide a complete generated itinerary with valid travel dates." }); return; }
  const plan = parsed.data;
  const saved = await db.generatedItinerary.create({ data: {
    model: plan.model, userId: req.user?.id ?? null,
    arrivalDate: plan.arrivalDate, departureDate: plan.departureDate,
    guestsSummary: plan.guestsSummary, tier: plan.tier,
    destinations: plan.destinations, itineraryData: plan.itineraryData as Prisma.InputJsonValue,
  } });
  res.status(201).json({ id: saved.id, createdAt: saved.createdAt });
}));

generatedPlanningRoutes.post("/itinerary-pdf", route(async (req, res) => {
  const parsed = generatedPlanSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: "Generate a valid itinerary before downloading the PDF." }); return; }
  const plan = parsed.data;
  const pdf = new PDFDocument({ size: "A4", margin: 48, bufferPages: true });
  const chunks: Buffer[] = [];
  const pdfBuffer = new Promise<Buffer>((resolve, reject) => {
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
    pdf.on("error", reject);
  });
  const section = (title: string) => { pdf.moveDown(0.8).fillColor("#0d2b2a").font("Helvetica-Bold").fontSize(13).text(title).moveDown(0.25); };
  const line = (label: string, value: string) => { pdf.fillColor("#243b43").font("Helvetica").fontSize(10).text(`${label}: ${value || "None"}`, { lineGap: 3 }); };
  pdf.fillColor("#0d2b2a").font("Helvetica-Bold").fontSize(20).text("Lanka Trip Studio", { align: "center" });
  pdf.fillColor("#46636c").font("Helvetica").fontSize(12).text("Your Sri Lanka itinerary", { align: "center" });
  section("Traveller and trip details");
  line("Dates", `${plan.arrivalDate} to ${plan.departureDate}`);
  line("Guests", `${plan.guestsSummary.adults} adults, ${plan.guestsSummary.children} children`);
  line("Children ages", plan.guestsSummary.childrenAges.join(", ") || "None");
  line("Travel tier", plan.tier ?? "Not selected");
  section("Route in order");
  plan.destinations.forEach((stop, index) => line(`Stop ${index + 1}`, `${stop.city} - ${stop.stayNights} ${stop.stayNights === 1 ? "night" : "nights"}`));
  section("Arrival day in Colombo");
  line("Preference", plan.itineraryData.arrivalDayPreference);
  line("Selected attractions", plan.itineraryData.arrivalColomboActivities.join(", "));
  section("Day-by-day itinerary");
  for (const day of plan.itineraryData.days) {
    pdf.moveDown(0.65).fillColor("#0d2b2a").font("Helvetica-Bold").fontSize(11)
      .text(`Day ${day.dayNumber} - ${day.date} - ${day.city}: ${day.title}`);
    line("Plan", day.description);
    line("Places", day.places.map((place) => place.name).join(", "));
    line("Activities", day.suggestedActivities.join(", "));
  }
  section("Hotels added to the plan");
  if (!plan.itineraryData.bookedHotels.length) line("Hotels", "None added");
  plan.itineraryData.bookedHotels.forEach((hotel) => line(hotel.city,
    `${hotel.title} (${hotel.tier}, stop ${hotel.stopIndex + 1})${hotel.basePriceUsd == null ? "" : ` - from $${hotel.basePriceUsd}/night`}`));
  section("Departure day");
  line("Preference", plan.itineraryData.departureDayPreference);
  line("Flight time", plan.itineraryData.departureTime || "Not provided");
  line("Selected activities", plan.itineraryData.departureActivities.join(", "));
  pdf.end();
  const buffer = await pdfBuffer;
  res.type("application/pdf").attachment("LankaTripStudio-Itinerary.pdf").send(buffer);
}));

async function draftRouteError(destinationsCsv: string, totalDays: number): Promise<string | null> {
  const names = [...new Set(destinationsCsv.split(",").map((name) => name.trim()).filter(Boolean))];
  if (!names.length) return "Choose at least Colombo as your arrival location.";
  const publicNames = await publicCityNames();
  const catalog = (await db.cities.findMany({ where: { IsVisible: true },
    select: { Id: true, Name: true, Latitude: true, Longitude: true } }))
    .filter((city) => publicNames.has(city.Name.toLowerCase()));
  const cities = names.map((name) => catalog.find((city) => city.Name.toLowerCase() === name.toLowerCase()));
  if (cities.some((city) => !city)) return "Choose destinations from the Sri Lanka city catalog so driving time can be checked.";
  const assessment = assessRoute(cities.filter((city): city is NonNullable<typeof city> => Boolean(city))
    .map((city) => ({ id: city.Id, name: city.Name, lat: city.Latitude, lng: city.Longitude })), totalDays);
  return assessment.errors.join(" ") || null;
}

/**
 * Trip drafts belong to whoever created them. A signed-in traveller's draft can only be opened by
 * that traveller (or an admin); a guest draft is opened by its unguessable id, as before.
 */
export async function draftAccess(req: import("express").Request, res: import("express").Response, next: import("express").NextFunction, draftId: string) {
  try {
    const draft = await db.tripDrafts.findUnique({ where: { Id: String(draftId) }, select: { TravelerUserId: true } });
    if (draft?.TravelerUserId && draft.TravelerUserId !== req.user?.id && !req.user?.roles.includes("Admin")) {
      res.status(404).json({ message: "Trip draft not found." }); return;
    }
    next();
  } catch (err) { next(err); }
}

export async function draftResponse(draftId: string) {
  const draft = await db.tripDrafts.findUnique({ where: { Id: draftId }, include: {
    ItineraryItems: { include: { Listings: true }, orderBy: [{ DayNumber: "asc" }, { SortOrder: "asc" }] },
  } });
  if (!draft) return null;
  const arrivalDay = parseArrivalDay({ arrivalDayPreference: draft.ArrivalDayPreference,
    arrivalColomboActivities: JSON.parse(draft.ArrivalColomboActivitiesJson) });
  const departureDay = parseDepartureDay({ departureDayPreference: draft.DepartureDayPreference,
    departureTime: draft.DepartureTime ?? "", departureActivities: JSON.parse(draft.DepartureActivitiesJson) },
    draft.DestinationsCsv.split(",").at(-1)?.trim() || "Colombo").choice;
  const items = draft.ItineraryItems.map((item) => {
    const unit = money(item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd);
    return { id: item.Id, listingId: item.ListingId, title: item.Listings?.Title ?? item.CustomTitle,
      destination: item.Listings?.Destination ?? "Sri Lanka", category: enumName(categories, item.Category),
      dayNumber: item.DayNumber, sortOrder: item.SortOrder, serviceDate: dateOnly(item.ServiceDate), quantity: item.Quantity,
      unitPriceUsd: unit, lineTotalUsd: unit * item.Quantity, supplierStatus: enumName(supplierStatuses, item.SupplierStatus),
      policySnapshot: item.PolicySnapshot };
  });
  return { id: draft.Id, referenceCode: draft.ReferenceCode, travelerUserId: draft.TravelerUserId,
    leadFullName: draft.LeadFullName, leadEmail: draft.LeadEmail, leadPhone: draft.LeadPhone, leadCountry: draft.LeadCountry,
    destinationsCsv: draft.DestinationsCsv, startDate: dateOnly(draft.StartDate),
    departureDate: draft.StartDate ? new Date(draft.StartDate.getTime() + draft.Nights * 86_400_000).toISOString().slice(0, 10) : null,
    totalDays: draft.Nights + 1, nights: draft.Nights,
    datesFlexible: draft.DatesFlexible, adults: draft.Adults, children: draft.Children, pace: draft.Pace,
    selectedPath: enumName(bookingPaths, draft.SelectedPath), status: enumName(tripStatuses, draft.Status),
    estimatedTotalUsd: items.reduce((sum, item) => sum + item.lineTotalUsd, 0), items,
    interestsJson: draft.InterestsJson, specialRequests: draft.SpecialRequests,
    arrivalDayPreference: arrivalDay?.arrivalDayPreference ?? "decide_later",
    arrivalColomboActivities: arrivalDay?.arrivalColomboActivities ?? [],
    ...departureDay,
    assignedStaffOrAgencyId: draft.AssignedStaffOrAgencyId,
    agencyHotelCheckAssistanceRequested: draft.AgencyHotelCheckAssistanceRequested,
    agencyInquirySubmittedAtUtc: draft.AgencyInquirySubmittedAtUtc };
}

draftRoutes.post("/", route(async (req, res) => {
  const input = req.body as Record<string, unknown>;
  const arrivalDate = parseDateOnly(input.startDate);
  const departureDate = parseDateOnly(input.departureDate);
  const nights = Number(input.nights);
  if (typeof input.leadFullName !== "string" || input.leadFullName.trim().length < 2 ||
    typeof input.leadEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.leadEmail) ||
    typeof input.leadPhone !== "string" || input.leadPhone.trim().length < 5 ||
    !arrivalDate || !departureDate || !Number.isInteger(nights) || nights < 1 || nights > 30 ||
    departureDate.getTime() - arrivalDate.getTime() !== nights * 86_400_000) {
    res.status(400).json({ message: "Add your name, email, phone, and valid arrival/departure dates matching the trip nights." }); return;
  }
  const arrivalDay = parseArrivalDay(input);
  if (!arrivalDay) { res.status(400).json({ message: "Choose a valid arrival-day preference and Colombo activities." }); return; }
  if (arrivalDay.arrivalDayPreference === "visit" && !arrivalDay.arrivalColomboActivities.length) {
    res.status(400).json({ message: "Choose at least one Colombo attraction for arrival day." }); return;
  }
  const routeError = await draftRouteError(String(input.destinationsCsv ?? ""), nights + 1);
  if (routeError) { res.status(400).json({ message: routeError }); return; }
  const departureDay = parseDepartureDay(input, String(input.destinationsCsv ?? "").split(",").at(-1)?.trim() || "Colombo");
  if (departureDay.error) { res.status(400).json({ message: departureDay.error }); return; }
  const draftId = id();
  let code = reference();
  while (await db.tripDrafts.findFirst({ where: { ReferenceCode: code }, select: { Id: true } })) code = reference();
  const timestamp = now();
  const data = {
    Id: draftId, ReferenceCode: code, TravelerUserId: req.user?.id ?? null,
    LeadFullName: String(input.leadFullName ?? "").trim(), LeadEmail: String(input.leadEmail ?? "").trim(),
    LeadPhone: String(input.leadPhone ?? "").trim(), LeadCountry: String(input.leadCountry ?? "").trim(),
    DestinationsCsv: String(input.destinationsCsv ?? "").trim(), StartDate: arrivalDate,
    Nights: nights, DatesFlexible: Boolean(input.datesFlexible),
    Adults: Math.max(1, Number(input.adults ?? 2)), Children: Math.max(0, Number(input.children ?? 0)),
    Pace: String(input.pace || "Balanced").trim(), InterestsJson: String(input.interestsJson || "[]"),
    ArrivalDayPreference: arrivalDay.arrivalDayPreference,
    ArrivalColomboActivitiesJson: JSON.stringify(arrivalDay.arrivalColomboActivities),
    DepartureDayPreference: departureDay.choice.departureDayPreference,
    DepartureTime: departureDay.choice.departureTime || null,
    DepartureActivitiesJson: JSON.stringify(departureDay.choice.departureActivities),
    SpecialRequests: input.specialRequests == null ? null : String(input.specialRequests).trim(),
    SelectedPath: enumIndex(bookingPaths, input.selectedPath), Status: 0, Version: 1,
    AgencyHotelCheckAssistanceRequested: false, CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp,
  };
  await db.$transaction(async (tx) => {
    const created = await tx.tripDrafts.create({ data });
    await tx.auditLogs.create({ data: auditData("Added", "TripDraft", created.Id, null, created) });
  });
  res.status(201).location(`/api/trip-drafts/${draftId}`).json(await draftResponse(draftId));
}));

draftRoutes.param("id", draftAccess);
basketRoutes.param("id", draftAccess);

draftRoutes.get("/:id", route(async (req, res) => {
  const draft = await draftResponse(param(req.params.id));
  if (!draft) { res.status(404).json({ message: "Trip draft not found." }); return; }
  res.json(draft);
}));

draftRoutes.patch("/:id", route(async (req, res) => {
  const draftId = param(req.params.id);
  const original = await db.tripDrafts.findUnique({ where: { Id: draftId } });
  if (!original) { res.status(404).json({ message: "Trip draft not found." }); return; }
  const input = req.body as Record<string, unknown>;
  if (input.leadFullName !== undefined && (typeof input.leadFullName !== "string" || input.leadFullName.trim().length < 2) ||
    input.leadEmail !== undefined && (typeof input.leadEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.leadEmail)) ||
    input.leadPhone !== undefined && (typeof input.leadPhone !== "string" || input.leadPhone.trim().length < 5)) {
    res.status(400).json({ message: "Enter a valid traveller name, email, and phone." }); return;
  }
  if (input.startDate !== undefined || input.departureDate !== undefined || input.nights !== undefined) {
    const arrivalDate = parseDateOnly(input.startDate ?? dateOnly(original.StartDate));
    const departureDate = parseDateOnly(input.departureDate ?? (arrivalDate
      ? new Date(arrivalDate.getTime() + Number(input.nights ?? original.Nights) * 86_400_000).toISOString().slice(0, 10) : null));
    const nights = Number(input.nights ?? original.Nights);
    if (!arrivalDate || !departureDate || !Number.isInteger(nights) || nights < 1 || nights > 30 ||
      departureDate.getTime() - arrivalDate.getTime() !== nights * 86_400_000) {
      res.status(400).json({ message: "Arrival and departure dates must match the trip nights." }); return;
    }
  }
  if (input.destinationsCsv !== undefined || input.nights !== undefined) {
    const routeError = await draftRouteError(String(input.destinationsCsv ?? original.DestinationsCsv), Number(input.nights ?? original.Nights) + 1);
    if (routeError) { res.status(400).json({ message: routeError }); return; }
  }
  const arrivalDay = parseArrivalDay({
    arrivalDayPreference: input.arrivalDayPreference ?? original.ArrivalDayPreference,
    arrivalColomboActivities: input.arrivalColomboActivities ?? JSON.parse(original.ArrivalColomboActivitiesJson),
  });
  if (!arrivalDay) { res.status(400).json({ message: "Choose a valid arrival-day preference and Colombo activities." }); return; }
  if (arrivalDay.arrivalDayPreference === "visit" && !arrivalDay.arrivalColomboActivities.length) {
    res.status(400).json({ message: "Choose at least one Colombo attraction for arrival day." }); return;
  }
  const departureDay = parseDepartureDay({
    departureDayPreference: input.departureDayPreference ?? original.DepartureDayPreference,
    departureTime: input.departureTime ?? original.DepartureTime ?? "",
    departureActivities: input.departureActivities ?? JSON.parse(original.DepartureActivitiesJson),
  }, String(input.destinationsCsv ?? original.DestinationsCsv).split(",").at(-1)?.trim() || "Colombo");
  if (departureDay.error) { res.status(400).json({ message: departureDay.error }); return; }
  const changes = {
    ...(input.leadFullName !== undefined ? { LeadFullName: String(input.leadFullName).trim() } : {}),
    ...(input.leadEmail !== undefined ? { LeadEmail: String(input.leadEmail).trim() } : {}),
    ...(input.leadPhone !== undefined ? { LeadPhone: String(input.leadPhone).trim() } : {}),
    ...(input.leadCountry !== undefined ? { LeadCountry: String(input.leadCountry).trim() } : {}),
    ...(input.destinationsCsv !== undefined ? { DestinationsCsv: String(input.destinationsCsv).trim() } : {}),
    ...(input.startDate !== undefined ? { StartDate: parseDate(input.startDate) } : {}),
    ...(input.nights !== undefined ? { Nights: Math.max(1, Number(input.nights)) } : {}),
    ...(input.datesFlexible !== undefined ? { DatesFlexible: Boolean(input.datesFlexible) } : {}),
    ...(input.adults !== undefined ? { Adults: Math.max(1, Number(input.adults)) } : {}),
    ...(input.children !== undefined ? { Children: Math.max(0, Number(input.children)) } : {}),
    ...(input.pace !== undefined ? { Pace: String(input.pace).trim() } : {}),
    ...(input.interestsJson !== undefined ? { InterestsJson: String(input.interestsJson) } : {}),
    ArrivalDayPreference: arrivalDay.arrivalDayPreference,
    ArrivalColomboActivitiesJson: JSON.stringify(arrivalDay.arrivalColomboActivities),
    DepartureDayPreference: departureDay.choice.departureDayPreference,
    DepartureTime: departureDay.choice.departureTime || null,
    DepartureActivitiesJson: JSON.stringify(departureDay.choice.departureActivities),
    ...(input.specialRequests !== undefined ? { SpecialRequests: input.specialRequests == null ? null : String(input.specialRequests).trim() } : {}),
    UpdatedAtUtc: now(),
  };
  await db.$transaction(async (tx) => {
    const updated = await tx.tripDrafts.update({ where: { Id: draftId }, data: changes });
    await tx.auditLogs.create({ data: auditData("Modified", "TripDraft", draftId, original, updated) });
  });
  res.json(await draftResponse(draftId));
}));

draftRoutes.post("/:id/items", route(async (req, res) => {
  const draftId = param(req.params.id);
  const draft = await db.tripDrafts.findUnique({ where: { Id: draftId }, include: { ItineraryItems: true } });
  if (!draft) { res.status(404).json({ message: "Trip draft not found." }); return; }
  const listing = await db.listings.findUnique({ where: { Id: String(req.body?.listingId ?? "") } });
  if (!listing) { res.status(400).json({ message: "Selected listing does not exist." }); return; }
  const visible = await visibleDomainKeys();
  if (!listing.IsPublished || !listing.IsVisible || !visible.has(domainForListing(listing.Category, listing.Title, listing.DomainKey))) {
    res.status(400).json({ message: "This listing is currently hidden from travelers." }); return;
  }
  const day = Number(req.body.dayNumber);
  if (!Number.isInteger(day) || day < 1 || day > draft.Nights + 1 || !draft.StartDate) {
    res.status(400).json({ message: "Choose a valid itinerary day within the saved trip dates." }); return;
  }
  const expectedDate = new Date(draft.StartDate.getTime() + (day - 1) * 86_400_000);
  const serviceDate = req.body.serviceDate === undefined ? expectedDate : parseDateOnly(req.body.serviceDate);
  if (!serviceDate || serviceDate.getTime() !== expectedDate.getTime()) {
    res.status(400).json({ message: "The listing service date must match its itinerary day." }); return;
  }
  const cityCatalog = await db.cities.findMany({ select: { Name: true } });
  const listingCity = cityCatalog.find((city) => city.Name.toLowerCase() === listing.Destination.toLowerCase());
  const plannedCities = draft.DestinationsCsv.split(",").map((city) => city.trim().toLowerCase());
  if (listingCity && listingCity.Name.toLowerCase() !== "colombo" && !plannedCities.includes(listingCity.Name.toLowerCase())) {
    res.status(400).json({ message: `Add ${listingCity.Name} to the feasible trip route before booking there.` }); return;
  }
  if (day === draft.Nights + 1 && draft.DepartureDayPreference === "airport_direct" &&
    !["Stay", "CarRental", "LocalTransport"].includes(enumName(categories, listing.Category))) {
    res.status(400).json({ message: "Direct airport departure does not include sightseeing on the final day." }); return;
  }
  const timestamp = now();
  await db.$transaction(async (tx) => {
  const created = await tx.itineraryItems.create({ data: {
    Id: id(), TripDraftId: draftId, ListingId: listing.Id, DayNumber: day,
    SortOrder: draft.ItineraryItems.filter((item) => item.DayNumber === day).length + 1,
    ServiceDate: serviceDate, CustomTitle: listing.Title, Category: listing.Category,
    Quantity: Math.max(1, Number(req.body.quantity ?? 1)), EstimatedPriceUsd: listing.BasePriceUsd,
    SupplierStatus: listing.RequiresManualCheck ? 0 : 2,
    SupplierReplyDeadlineUtc: listing.RequiresManualCheck ? new Date(Date.now() + 4 * 3_600_000) : null,
    PolicySnapshot: listing.CancellationPolicyText, CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp,
  } });
  const updated = await tx.tripDrafts.update({ where: { Id: draftId }, data: { UpdatedAtUtc: timestamp } });
  await tx.auditLogs.create({ data: auditData("Added", "ItineraryItem", created.Id, null, created) });
  await tx.auditLogs.create({ data: auditData("Modified", "TripDraft", draftId, draft, updated) });
  });
  res.json(await draftResponse(draftId));
}));

draftRoutes.delete("/:id/items/:itemId", route(async (req, res) => {
  const draftId = param(req.params.id), itemId = param(req.params.itemId);
  const item = await db.itineraryItems.findFirst({ where: { Id: itemId, TripDraftId: draftId } });
  if (!item) { res.status(404).json({ message: "Itinerary item not found." }); return; }
  if (await db.vouchers.findFirst({ where: { ItineraryItemId: itemId } })) {
    res.status(409).json({ message: "This item is already paid. Contact support to request a cancellation under its policy." }); return;
  }
  const booking = await db.bookings.findFirst({ where: { TripDraftId: draftId } });
  const remaining = await db.itineraryItems.findMany({ where: { TripDraftId: draftId, Id: { not: itemId } } });
  const subtotal = remaining.reduce((sum, entry) => sum + money(entry.ConfirmedPriceUsd ?? entry.EstimatedPriceUsd) * entry.Quantity, 0);
  const total = subtotal + roundMoney(subtotal * .10) + roundMoney(subtotal * .03);
  if (booking && money(booking.PaidAmountUsd) > total) {
    res.status(409).json({ message: "Removing this item would make the paid amount exceed the revised total. Contact support." }); return;
  }
  await db.$transaction(async (tx) => {
    if (booking) {
      const updated = await tx.bookings.update({ where: { Id: booking.Id }, data: {
        TotalAmountUsd: total, PaymentStatus: money(booking.PaidAmountUsd) >= total ? 2 : 7, UpdatedAtUtc: now(),
      } });
      await tx.auditLogs.create({ data: auditData("Modified", "Booking", booking.Id, booking, updated) });
    }
    await tx.itineraryItems.delete({ where: { Id: itemId } });
    await tx.auditLogs.create({ data: auditData("Deleted", "ItineraryItem", itemId, item, null) });
  });
  res.json(await draftResponse(draftId));
}));

basketRoutes.get("/:id", route(async (req, res) => {
  const draft = await draftResponse(param(req.params.id));
  if (!draft) { res.status(404).json({ message: "Trip draft not found." }); return; }
  res.json(draft);
}));
