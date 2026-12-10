import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { auditData } from "../lib/audit";
import { categories, csv, id, param, parseJsonArray, route } from "../lib/core";
import { orderRoute, routeResponse } from "../services/expertRoutingService";
import { sendInquiry, smtpConfigured } from "../services/mailService";
import { arrivalDaySummary, parseArrivalDay } from "../services/arrivalDay";
import { assessRoute } from "../utils/routeFeasibility";
import { parseDepartureDay } from "../services/departureDay";
import { domainForCategory, isDomainKey, publicCityNames, visibleDomainKeys } from "../lib/domainVisibility";
import { publicAgencyIds } from "../lib/publicAgencies";

export const modelARoutes = Router();

async function verifiedAgency(supplierId: string) {
  if (!publicAgencyIds.includes(supplierId.toLowerCase())) return null;
  const role = await db.aspNetRoles.findFirst({ where: { NormalizedName: "AGENCY" } });
  const ownerIds = role ? (await db.aspNetUserRoles.findMany({ where: { RoleId: role.Id }, select: { UserId: true } })).map((r) => r.UserId) : [];
  return db.suppliers.findFirst({ where: { Id: supplierId.toLowerCase(), VerificationStatus: 3, OR: [
    { OwnerUserId: { in: ownerIds } }, { BusinessName: { contains: "travel agency", mode: "insensitive" } },
    { BusinessName: { contains: "tours", mode: "insensitive" } },
  ] } });
}

modelARoutes.post("/optimize-route", route(async (req, res) => {
  const input = req.body as { tripDraftId?: string; agencySupplierId?: string;
    destinations?: { cityId: string; stayNights: number; stayPriority: number }[]; interests?: string[] };
  const destinations = input.destinations ?? [];
  if (!destinations.length) { res.status(400).json({ message: "Choose at least one destination." }); return; }
  if (destinations.some((stop) => stop.stayNights < 1)) { res.status(400).json({ message: "Each selected destination needs at least one night." }); return; }
  if (destinations.some((stop) => stop.stayPriority < 1 || stop.stayPriority > 3)) { res.status(400).json({ message: "StayPriority must be 1, 2, or 3." }); return; }
  if (new Set(destinations.map((stop) => stop.cityId)).size !== destinations.length) { res.status(400).json({ message: "Choose each city only once." }); return; }
  if (destinations.reduce((sum, stop) => sum + stop.stayNights, 0) > 30) { res.status(400).json({ message: "A route can contain at most 30 nights." }); return; }
  const draft = await db.tripDrafts.findUnique({ where: { Id: input.tripDraftId } });
  if (!draft) { res.status(404).json({ message: "Trip draft not found." }); return; }
  const arrivalDay = parseArrivalDay({
    arrivalDayPreference: req.body?.arrivalDayPreference ?? draft.ArrivalDayPreference,
    arrivalColomboActivities: req.body?.arrivalColomboActivities ?? JSON.parse(draft.ArrivalColomboActivitiesJson),
  });
  if (!arrivalDay) { res.status(400).json({ message: "Choose a valid arrival-day preference and Colombo activities." }); return; }
  if (arrivalDay.arrivalDayPreference === "visit" && !arrivalDay.arrivalColomboActivities.length) {
    res.status(400).json({ message: "Choose at least one Colombo attraction for arrival day." }); return;
  }
  if (draft.SelectedPath !== 2) { res.status(400).json({ message: "This route is for a Model A agency draft." }); return; }
  if (await db.bookings.findFirst({ where: { TripDraftId: draft.Id } })) { res.status(409).json({ message: "A paid trip route cannot be changed." }); return; }
  const agency = await verifiedAgency(String(input.agencySupplierId ?? ""));
  if (!agency) { res.status(400).json({ message: "Choose a verified travel agency." }); return; }
  const [cityRows, publicNames, visible] = await Promise.all([
    db.cities.findMany({ where: { Id: { in: destinations.map((stop) => stop.cityId) }, IsVisible: true }, include: { CityActivities: { where: { IsVisible: true } } } }),
    publicCityNames(), visibleDomainKeys(),
  ]);
  const cities = cityRows.filter((city) => publicNames.has(city.Name.toLowerCase()))
    .map((city) => ({ ...city, CityActivities: city.CityActivities.filter((activity) => visible.has(activity.DomainKey && isDomainKey(activity.DomainKey) ? activity.DomainKey : domainForCategory(activity.Category, activity.Name))) }));
  if (cities.length !== destinations.length) { res.status(400).json({ message: "One or more selected cities do not exist." }); return; }
  const totalDays = destinations.reduce((sum, stop) => sum + stop.stayNights, 0) + 1;
  if (totalDays > 3 && destinations.some((stop) => stop.stayNights < 2)) {
    res.status(400).json({ message: "Trips longer than 3 days need at least 2 nights per destination." }); return;
  }
  const feasibility = assessRoute(cities.map((city) => ({ id: city.Id, name: city.Name,
    lat: city.Latitude, lng: city.Longitude })), totalDays);
  if (feasibility.errors.length) { res.status(400).json({ message: feasibility.errors.join(" "),
    maxDestinations: feasibility.maxDestinations, driveLegs: feasibility.legs }); return; }
  const departureDay = parseDepartureDay({
    departureDayPreference: req.body?.departureDayPreference ?? draft.DepartureDayPreference,
    departureTime: req.body?.departureTime ?? draft.DepartureTime ?? "",
    departureActivities: req.body?.departureActivities ?? JSON.parse(draft.DepartureActivitiesJson),
  }, feasibility.ordered.at(-1)?.name ?? "Colombo", true);
  if (departureDay.error) { res.status(400).json({ message: departureDay.error }); return; }
  const byId = new Map(cities.map((city) => [city.Id, city]));
  const timestamp = new Date();
  const stops = destinations.map((stop) => ({ Id: id(), TripDraftId: draft.Id, CityId: stop.cityId,
    StayNights: stop.stayNights, StayPriority: stop.stayPriority, SortOrder: 0,
    CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp, Cities: byId.get(stop.cityId)! }));
  const interests = (input.interests ?? []).map((term) => term.trim()).filter(Boolean);
  const ordered = orderRoute(stops, interests);
  const previous = await db.tripDestinations.findMany({ where: { TripDraftId: draft.Id } });
  await db.$transaction(async (tx) => {
    await tx.tripDestinations.deleteMany({ where: { TripDraftId: draft.Id } });
    for (const old of previous) await tx.auditLogs.create({ data: auditData("Deleted", "TripDestination", old.Id, old, null) });
    for (const stop of ordered) {
      const created = await tx.tripDestinations.create({ data: {
      Id: stop.Id, TripDraftId: stop.TripDraftId, CityId: stop.CityId, StayNights: stop.StayNights,
      StayPriority: stop.StayPriority, SortOrder: stop.SortOrder, CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp,
    } });
      await tx.auditLogs.create({ data: auditData("Added", "TripDestination", created.Id, null, created) });
    }
    const updated = await tx.tripDrafts.update({ where: { Id: draft.Id }, data: {
      DestinationsCsv: ordered.map((stop) => stop.Cities.Name).join(", "), Nights: ordered.reduce((sum, stop) => sum + stop.StayNights, 0),
      InterestsJson: JSON.stringify(interests), AssignedStaffOrAgencyId: agency.Id, AgencyInquirySubmittedAtUtc: null, UpdatedAtUtc: timestamp,
      ArrivalDayPreference: arrivalDay.arrivalDayPreference, ArrivalColomboActivitiesJson: JSON.stringify(arrivalDay.arrivalColomboActivities),
      DepartureDayPreference: departureDay.choice.departureDayPreference, DepartureTime: departureDay.choice.departureTime || null,
      DepartureActivitiesJson: JSON.stringify(departureDay.choice.departureActivities),
    } });
    await tx.auditLogs.create({ data: auditData("Modified", "TripDraft", draft.Id, draft, updated) });
  });
  res.json(routeResponse(draft.Id, ordered, interests, arrivalDay, departureDay.choice));
}));

modelARoutes.get("/:tripId/route", route(async (req, res) => {
  const tripId = param(req.params.tripId);
  const draft = await db.tripDrafts.findUnique({ where: { Id: tripId } });
  if (!draft) { res.sendStatus(404); return; }
  const stops = await db.tripDestinations.findMany({ where: { TripDraftId: tripId }, include: { Cities: { include: { CityActivities: true } } }, orderBy: { SortOrder: "asc" } });
  if (!stops.length) { res.status(404).json({ message: "Optimize the route first." }); return; }
  res.json(routeResponse(tripId, stops, parseJsonArray(draft.InterestsJson), {
    arrivalDayPreference: draft.ArrivalDayPreference as "visit" | "rest" | "decide_later",
    arrivalColomboActivities: JSON.parse(draft.ArrivalColomboActivitiesJson),
  }, { departureDayPreference: draft.DepartureDayPreference as "visit" | "airport_direct" | "decide_later",
    departureTime: draft.DepartureTime ?? "", departureActivities: JSON.parse(draft.DepartureActivitiesJson) }));
}));

modelARoutes.post("/:tripId/submit-inquiry", route(async (req, res) => {
  const contact = z.object({
    preferredContactChannel: z.enum(["whatsapp", "email", "social_media"]).default("whatsapp"),
    socialMediaPlatform: z.enum(["Instagram", "LinkedIn", "Facebook"]).nullish(),
    socialMediaHandle: z.string().trim().min(1).max(320).nullish(),
  }).safeParse(req.body ?? {});
  if (!contact.success || (contact.data.preferredContactChannel === "social_media" && (!contact.data.socialMediaPlatform || !contact.data.socialMediaHandle))) {
    res.status(400).json({ message: "Choose a valid contact preference and complete the social media details when selected." }); return;
  }
  const tripId = param(req.params.tripId);
  const draft = await db.tripDrafts.findUnique({ where: { Id: tripId } });
  if (!draft) { res.sendStatus(404); return; }
  if (draft.SelectedPath !== 2 || !draft.AssignedStaffOrAgencyId) { res.status(400).json({ message: "Select an agency and optimize the route first." }); return; }
  if (draft.AgencyInquirySubmittedAtUtc) { res.status(409).json({ message: "This inquiry has already been submitted." }); return; }
  if (!draft.StartDate) { res.status(400).json({ message: "Choose valid travel dates before submitting an inquiry." }); return; }
  const departureDate = new Date(draft.StartDate.getTime() + draft.Nights * 86_400_000);
  const agency = await verifiedAgency(draft.AssignedStaffOrAgencyId);
  if (!agency?.ContactEmail) { res.status(400).json({ message: "The selected agency has no verified contact email." }); return; }
  const stops = await db.tripDestinations.findMany({ where: { TripDraftId: tripId }, include: { Cities: { include: { CityActivities: true } } }, orderBy: { SortOrder: "asc" } });
  if (!stops.length) { res.status(400).json({ message: "Optimize a route first." }); return; }
  if (!smtpConfigured) { res.status(503).json({ message: "Inquiry email is unavailable until SMTP settings are configured." }); return; }
  const arrivalDay = { arrivalDayPreference: draft.ArrivalDayPreference as "visit" | "rest" | "decide_later",
    arrivalColomboActivities: JSON.parse(draft.ArrivalColomboActivitiesJson) as string[] };
  const departureDay = { departureDayPreference: draft.DepartureDayPreference as "visit" | "airport_direct" | "decide_later",
    departureTime: draft.DepartureTime ?? "", departureActivities: JSON.parse(draft.DepartureActivitiesJson) as string[] };
  const routeData = routeResponse(tripId, stops, parseJsonArray(draft.InterestsJson), arrivalDay, departureDay);
  const summary = ["Colombo (arrival)", ...stops.filter((stop) => stop.Cities.Name !== "Colombo")
    .map((stop) => `${stop.Cities.Name} (${stop.StayNights} nights, priority ${stop.StayPriority})`)].join(" -> ");
  const hotels = await db.itineraryItems.findMany({ where: { TripDraftId: tripId, Category: 0 }, include: { Listings: true } });
  const help = Boolean(req.body?.hotelCheckAssistanceRequested);
  const body = `Model A agency inquiry ${draft.ReferenceCode}\nTraveler: ${draft.LeadFullName}\nEmail: ${draft.LeadEmail}\nPhone: ${draft.LeadPhone}\nPreferred contact: ${contact.data.preferredContactChannel}\n${contact.data.preferredContactChannel === "social_media" ? `Social media platform: ${contact.data.socialMediaPlatform}\nUsername or profile link: ${contact.data.socialMediaHandle}\n` : ""}Agency: ${agency.BusinessName}\nArrival-day preference: ${arrivalDay.arrivalDayPreference}\nColombo activities: ${arrivalDay.arrivalColomboActivities.join(", ") || "None"}\nDeparture-day preference: ${departureDay.departureDayPreference}\nDeparture flight: ${departureDay.departureTime || "Not provided"}\nDeparture activities: ${departureDay.departureActivities.join(", ") || "None"}\nHotel check assistance requested: ${help ? "Yes" : "No"}\nRoute: ${summary}\nSelected hotels: ${hotels.length ? hotels.map((hotel) => hotel.Listings?.Title ?? hotel.CustomTitle).join(", ") : "None selected"}\n${routeData.days.map((day) => day.summary).join("\n")}`;
  const sent = await sendInquiry(agency.ContactEmail, `Lanka Trip Studio agency inquiry ${draft.ReferenceCode}`, body);
  if (!sent.agencySent || !sent.operationsSent) { res.status(503).json({ message: "Inquiry email delivery failed. Please retry.", agencyEmailSent: sent.agencySent, operationsEmailSent: sent.operationsSent }); return; }
  const submitted = new Date();
  await db.$transaction(async (tx) => {
  await tx.bookingInquiry.create({ data: {
    agencyId: agency.Id, tripId, fullName: draft.LeadFullName, email: draft.LeadEmail, phone: draft.LeadPhone,
    arrivalDate: draft.StartDate!, departureDate, travelExperience: "Medium",
    preferredContactChannel: contact.data.preferredContactChannel,
    socialMediaPlatform: contact.data.preferredContactChannel === "social_media" ? contact.data.socialMediaPlatform : null,
    socialMediaHandle: contact.data.preferredContactChannel === "social_media" ? contact.data.socialMediaHandle : null,
    notes: body,
  } });
  const updated = await tx.tripDrafts.update({ where: { Id: tripId }, data: {
    AgencyHotelCheckAssistanceRequested: help, AgencyInquirySubmittedAtUtc: submitted, Status: 1, UpdatedAtUtc: submitted,
  } });
  await tx.auditLogs.create({ data: auditData("Modified", "TripDraft", tripId, draft, updated) });
  });
  res.json({ tripDraftId: tripId, agencySupplierId: agency.Id, hotelCheckAssistanceRequested: help,
    submittedAtUtc: submitted, routeSummary: summary, agencyEmailSent: true, operationsEmailSent: true });
}));
