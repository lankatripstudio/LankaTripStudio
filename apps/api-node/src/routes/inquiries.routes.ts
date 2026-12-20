import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "../generated/prisma/client";
import { db } from "../db";
import { publicCityNames } from "../lib/domainVisibility";
import { route } from "../lib/core";
import { requireRole } from "../middleware/auth";
import { parseDateOnly } from "../services/consultationSlots";
import { sendMail } from "../services/mailService";
import { arrivalDaySummary, parseArrivalDay } from "../services/arrivalDay";
import { departureDaySummary, parseDepartureDay } from "../services/departureDay";
import { assessRoute } from "../utils/routeFeasibility";
import { generatedPlanSchema } from "./planning.routes";

export const inquiryRoutes = Router();

// These IDs are the curated agency cards shown on /agencies. Never accept a recipient address from the browser.
const curatedAgencies: Record<string, { name: string; email: string }> = {
  "agency-lanka-vacation": { name: "Lanka Vacation", email: "inquiries@lankavacation.lk" },
  "agency-amja-travels": { name: "AMJA Travels", email: "safari@amjatravels.lk" },
  "agency-al-musafir": { name: "Al Musafir Travels", email: "contact@almusafirtravels.lk" },
};

const inputSchema = z.object({
  agencyId: z.string().trim().min(1).max(120).optional().nullable(),
  tripId: z.uuid().optional().nullable(),
  fullName: z.string().trim().min(2).max(120).nullish(),
  arrivalDate: z.string(),
  departureDate: z.string(),
  phone: z.string().trim().min(5).max(40).nullish(),
  email: z.email().max(320).nullish(),
  travelExperience: z.enum(["Budget", "Medium", "Luxury"]),
  preferredContactChannel: z.enum(["whatsapp", "email", "social_media"]).default("whatsapp"),
  socialMediaPlatform: z.enum(["Instagram", "LinkedIn", "Facebook"]).nullish(),
  socialMediaHandle: z.string().trim().min(1).max(320).nullish(),
  notes: z.string().trim().max(6000).optional().nullable(),
  arrivalDayPreference: z.enum(["visit", "rest", "decide_later"]).optional(),
  arrivalColomboActivities: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  departureDayPreference: z.enum(["visit", "airport_direct", "decide_later"]).optional(),
  departureTime: z.string().optional(),
  departureActivities: z.array(z.string().trim().min(1).max(120)).max(12).optional(),
  finalCity: z.string().trim().min(1).max(80).optional(),
  generatedPlan: generatedPlanSchema.optional(),
  planDetails: z.object({
    interests: z.array(z.string().trim().min(1).max(80)).max(12),
    activities: z.array(z.string().trim().min(1).max(120)).max(30),
    cities: z.array(z.string().trim().min(1).max(80)).max(10),
    days: z.array(z.object({
      dayNumber: z.number().int().min(1).max(31),
      date: z.iso.date(),
      city: z.string().trim().min(1).max(80),
      morning: z.string().trim().max(4000),
      afternoon: z.string().trim().max(4000),
      evening: z.string().trim().max(4000),
    })).max(31),
  }).optional(),
});

inquiryRoutes.post("/", route(async (req, res) => {
  const parsed = inputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Complete all required fields and choose Budget, Medium, or Luxury." }); return;
  }
  const input = parsed.data;
  if (input.generatedPlan && (input.generatedPlan.arrivalDate !== input.arrivalDate ||
    input.generatedPlan.departureDate !== input.departureDate || input.generatedPlan.tier !== input.travelExperience)) {
    res.status(400).json({ message: "Inquiry details must match the generated itinerary." }); return;
  }
  if (input.preferredContactChannel === "whatsapp" && (!input.fullName || !input.phone)) {
    res.status(400).json({ message: "Enter your name and WhatsApp phone number." }); return;
  }
  if (input.preferredContactChannel === "email" && (!input.fullName || !input.email)) {
    res.status(400).json({ message: "Enter your name and email address." }); return;
  }
  if (input.preferredContactChannel === "social_media" && (!input.socialMediaPlatform || !input.socialMediaHandle)) {
    res.status(400).json({ message: "Choose a social media platform and enter your username or profile link." }); return;
  }
  const arrivalDay = parseArrivalDay(input);
  if (!arrivalDay) { res.status(400).json({ message: "Choose a valid arrival-day preference and Colombo activities." }); return; }
  if (arrivalDay.arrivalDayPreference === "visit" && !arrivalDay.arrivalColomboActivities.length) {
    res.status(400).json({ message: "Choose at least one Colombo attraction for arrival day." }); return;
  }
  const publicNames = await publicCityNames();
  if (input.finalCity && !input.planDetails && (!publicNames.has(input.finalCity.toLowerCase()) || !await db.cities.findFirst({
    where: { Name: { equals: input.finalCity, mode: "insensitive" } }, select: { Id: true },
  }))) { res.status(400).json({ message: "Choose a final city from the Sri Lanka catalog." }); return; }
  const finalCity = input.planDetails?.days.at(-1)?.city || input.finalCity || "Colombo";
  const departureDay = parseDepartureDay(input, finalCity, true);
  if (departureDay.error) { res.status(400).json({ message: departureDay.error }); return; }
  const arrivalDate = parseDateOnly(input.arrivalDate);
  const departureDate = parseDateOnly(input.departureDate);
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  if (!arrivalDate || !departureDate || input.arrivalDate < localToday || departureDate < arrivalDate) {
    res.status(400).json({ message: "Choose an arrival date today or later and a departure date on or after arrival." }); return;
  }
  const totalDays = Math.round((departureDate.getTime() - arrivalDate.getTime()) / 86_400_000) + 1;
  if (totalDays > 31) { res.status(400).json({ message: "An inquiry can cover at most 31 days." }); return; }
  if (input.planDetails) {
    const plan = input.planDetails;
    if (plan.days.length !== totalDays || plan.days.some((day, index) => day.dayNumber !== index + 1 ||
      day.date !== new Date(arrivalDate.getTime() + index * 86_400_000).toISOString().slice(0, 10)) ||
      plan.days[0]?.city.toLowerCase() !== "colombo") {
      res.status(400).json({ message: "The itinerary days must match the arrival and departure dates and start in Colombo." }); return;
    }
    const catalog = (await db.cities.findMany({ where: { IsVisible: true }, select: { Id: true, Name: true, Latitude: true, Longitude: true } }))
      .filter((city) => publicNames.has(city.Name.toLowerCase()));
    const cities = plan.cities.map((name) => catalog.find((city) => city.Name.toLowerCase() === name.toLowerCase()));
    if (cities.some((city) => !city) || plan.days.some((day) => !plan.cities.some((name) => name.toLowerCase() === day.city.toLowerCase()))) {
      res.status(400).json({ message: "Choose itinerary cities from the Sri Lanka city catalog." }); return;
    }
    const feasibility = assessRoute(cities.filter((city): city is NonNullable<typeof city> => Boolean(city))
      .map((city) => ({ id: city.Id, name: city.Name, lat: city.Latitude, lng: city.Longitude })), totalDays);
    if (feasibility.errors.length) { res.status(400).json({ message: feasibility.errors.join(" ") }); return; }
  }

  let agencyName = "Lanka Trip Studio agency desk";
  let agencyEmail = process.env.SMTP_AGENCY_DESK_EMAIL || process.env.SMTP_OPERATIONS_EMAIL ||
    process.env.SMTP_FROM || process.env.SMTP_USER || "";
  if (input.agencyId) {
    const curated = curatedAgencies[input.agencyId];
    if (curated) {
      agencyName = curated.name;
      agencyEmail = curated.email;
    } else {
      if (!z.uuid().safeParse(input.agencyId).success) {
        res.status(400).json({ message: "Choose a valid travel agency." }); return;
      }
      const agency = await db.suppliers.findFirst({
        where: { Id: input.agencyId, VerificationStatus: 3 },
        select: { BusinessName: true, ContactEmail: true },
      });
      if (!agency) { res.status(400).json({ message: "Choose a valid travel agency." }); return; }
      agencyName = agency.BusinessName;
      agencyEmail = agency.ContactEmail;
    }
  }
  if (input.tripId && !await db.tripDrafts.findUnique({ where: { Id: input.tripId }, select: { Id: true } })) {
    res.status(400).json({ message: "The selected trip plan was not found." }); return;
  }

  const planNotes = input.planDetails && !input.generatedPlan ? [
    `Selected interests: ${input.planDetails.interests.join(", ")}`,
    `Selected activities: ${input.planDetails.activities.join(", ")}`,
    `Route cities: ${input.planDetails.cities.join(" -> ")}`,
    ...input.planDetails.days.map((day) =>
      `Day ${day.dayNumber} (${day.date}, ${day.city}): Morning: ${day.morning} Afternoon: ${day.afternoon} Evening: ${day.evening}`),
  ].join("\n") : "";
  const notes = [input.notes, arrivalDaySummary(arrivalDay), departureDaySummary(departureDay.choice), planNotes].filter(Boolean).join("\n\n") || null;
  const inquiry = await db.bookingInquiry.create({ data: {
    agencyId: input.agencyId || null,
    tripId: input.tripId || null,
    fullName: input.fullName ?? null,
    arrivalDate, departureDate,
    phone: input.phone ?? null, email: input.email ?? null,
    travelExperience: input.travelExperience,
    preferredContactChannel: input.preferredContactChannel,
    socialMediaPlatform: input.preferredContactChannel === "social_media" ? input.socialMediaPlatform : null,
    socialMediaHandle: input.preferredContactChannel === "social_media" ? input.socialMediaHandle : null,
    planData: input.generatedPlan as Prisma.InputJsonValue | undefined,
    arrivalDayPreference: arrivalDay.arrivalDayPreference,
    arrivalColomboActivitiesJson: JSON.stringify(arrivalDay.arrivalColomboActivities),
    departureDayPreference: departureDay.choice.departureDayPreference,
    departureTime: departureDay.choice.departureTime || null,
    departureActivitiesJson: JSON.stringify(departureDay.choice.departureActivities),
    notes,
  } });
  const generatedPlan = input.generatedPlan;
  let stopIndex = 0;
  const completePlanLines = generatedPlan ? [
    "Complete generated itinerary:",
    `Model: ${generatedPlan.model}`,
    `Guests: ${generatedPlan.guestsSummary.adults} adults, ${generatedPlan.guestsSummary.children} children`,
    `Children ages: ${generatedPlan.guestsSummary.childrenAges.join(", ") || "None"}`,
    `Tier: ${generatedPlan.tier || "Not selected"}`,
    "Route stops in order:",
    ...generatedPlan.destinations.map((stop, index) => `  ${index + 1}. ${stop.city} - ${stop.stayNights} nights`),
    `Arrival day: ${generatedPlan.itineraryData.arrivalDayPreference}; Colombo attractions: ${generatedPlan.itineraryData.arrivalColomboActivities.join(", ") || "None"}`,
    "Day-by-day plan:",
    ...generatedPlan.itineraryData.days.flatMap((day, index, days) => {
      if (index && day.city !== days[index - 1].city) stopIndex++;
      const hotels = generatedPlan.itineraryData.bookedHotels.filter((hotel) => hotel.stopIndex === stopIndex);
      return [
        `Day ${day.dayNumber} (${day.date}) - ${day.city}: ${day.title}`,
        `  Plan: ${day.description}`,
        `  Places: ${day.places.map((place) => place.name).join(", ") || "None"}`,
        `  Activities: ${day.suggestedActivities.join(", ") || "None"}`,
        `  Hotels: ${hotels.map((hotel) => `${hotel.title} (${hotel.tier})`).join(", ") || "None"}`,
      ];
    }),
    `Departure day: ${generatedPlan.itineraryData.departureDayPreference}; flight time: ${generatedPlan.itineraryData.departureTime || "Not provided"}; activities: ${generatedPlan.itineraryData.departureActivities.join(", ") || "None"}`,
  ] : [];
  const message = [
    `Booking inquiry ${inquiry.id}`,
    `Agency: ${agencyName}`,
    `Traveler: ${inquiry.fullName || "Name not provided"}`,
    ...(inquiry.email ? [`Email: ${inquiry.email}`] : []),
    ...(inquiry.phone ? [`Phone: ${inquiry.phone}`] : []),
    `Preferred contact: ${inquiry.preferredContactChannel === "social_media" ? "Social Media" : inquiry.preferredContactChannel === "whatsapp" ? "WhatsApp" : "Email"}`,
    ...(inquiry.preferredContactChannel === "social_media" ? [`Social media platform: ${inquiry.socialMediaPlatform}`, `Username or profile link: ${inquiry.socialMediaHandle}`] : []),
    `Arrival: ${input.arrivalDate}`,
    `Departure: ${input.departureDate}`,
    `Travel experience: ${inquiry.travelExperience}`,
    `Arrival-day preference: ${arrivalDay.arrivalDayPreference}`,
    `Colombo activities: ${arrivalDay.arrivalColomboActivities.join(", ") || "None"}`,
    `Departure-day preference: ${departureDay.choice.departureDayPreference}`,
    `Departure flight time: ${departureDay.choice.departureTime || "Not provided"}`,
    `Departure activities: ${departureDay.choice.departureActivities.join(", ") || "None"}`,
    ...completePlanLines,
    ...(input.tripId ? [`Trip plan: ${input.tripId}`] : []),
    ...(inquiry.notes ? [`Notes: ${inquiry.notes}`] : []),
  ].join("\n");
  const operationsEmail = process.env.SMTP_OPERATIONS_EMAIL || process.env.SMTP_FROM || process.env.SMTP_USER || "";
  const [agencyEmailSent, operationsEmailSent] = await Promise.all([
    agencyEmail ? sendMail(agencyEmail, "New Lanka Trip Studio booking inquiry", message) : Promise.resolve(false),
    operationsEmail ? sendMail(operationsEmail, "Lanka Trip Studio booking inquiry copy", message) : Promise.resolve(false),
  ]);
  res.status(201).json({ id: inquiry.id, status: inquiry.status, agencyEmailSent, operationsEmailSent });
}));

inquiryRoutes.get("/", requireRole("Admin", "Agency"), route(async (req, res) => {
  const isAdmin = req.user!.roles.includes("Admin");
  let agencyIds: string[] = [];
  if (!isAdmin) {
    const suppliers = await db.suppliers.findMany({ where: { OwnerUserId: req.user!.id, VerificationStatus: 3 },
      select: { Id: true, ContactEmail: true } });
    agencyIds = suppliers.map((supplier) => supplier.Id);
    agencyIds.push(...Object.entries(curatedAgencies)
      .filter(([, agency]) => suppliers.some((supplier) =>
        supplier.ContactEmail.toLowerCase() === agency.email.toLowerCase()))
      .map(([agencyId]) => agencyId));
  }
  const inquiries = await db.bookingInquiry.findMany({
    where: isAdmin ? {} : { agencyId: { in: agencyIds } },
    orderBy: { createdAt: "desc" },
  });
  res.json(inquiries.map((inquiry) => ({
    ...inquiry,
    arrivalColomboActivities: JSON.parse(inquiry.arrivalColomboActivitiesJson ?? "[]"),
    departureActivities: JSON.parse(inquiry.departureActivitiesJson ?? "[]"),
    arrivalDate: inquiry.arrivalDate.toISOString().slice(0, 10),
    departureDate: inquiry.departureDate.toISOString().slice(0, 10),
  })));
}));
