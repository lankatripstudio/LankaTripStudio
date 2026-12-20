import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { route } from "../lib/core";
import { sendMail } from "../services/mailService";
import {
  COLOMBO_TIME_ZONE, colomboSlots, dateTimeLabel, parseDateOnly, slotDto, validTimeZone,
} from "../services/consultationSlots";

export const consultationRoutes = Router();
const conflictMessage = "This slot was just booked. Please select another time.";
const bookingInput = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.email().max(320),
  phone: z.string().trim().min(5).max(40),
  arrivalDate: z.string(),
  departureDate: z.string(),
  timeZone: z.string(),
  consultationDate: z.string(),
  slotStartUtc: z.string(),
});

consultationRoutes.get("/slots", route(async (req, res) => {
  const date = req.query.date;
  const timeZone = req.query.timeZone;
  if (typeof date !== "string" || !parseDateOnly(date) || !validTimeZone(timeZone)) {
    res.status(400).json({ message: "Provide a valid date and IANA time zone." }); return;
  }
  const slots = colomboSlots(date);
  const booked = await db.consultationBooking.findMany({
    where: {
      status: { not: "CANCELLED" },
      slotStartUtc: { gte: slots[0], lt: new Date(slots[slots.length - 1].getTime() + 30 * 60_000) },
    },
    select: { slotStartUtc: true },
  });
  const taken = new Set(booked.map((booking) => booking.slotStartUtc.getTime()));
  const currentTime = Date.now();
  res.json(slots.filter((slot) => slot.getTime() > currentTime && !taken.has(slot.getTime()))
    .map((slot) => slotDto(slot, timeZone)));
}));

consultationRoutes.post("/book", route(async (req, res) => {
  const input = bookingInput.safeParse(req.body);
  if (!input.success) { res.status(400).json({ message: "Complete all required booking fields with valid values." }); return; }
  const data = input.data;
  const arrivalDate = parseDateOnly(data.arrivalDate);
  const departureDate = parseDateOnly(data.departureDate);
  const consultationDate = parseDateOnly(data.consultationDate);
  const slot = new Date(data.slotStartUtc);
  if (!arrivalDate || !departureDate || departureDate < arrivalDate || !consultationDate ||
      !validTimeZone(data.timeZone) || Number.isNaN(slot.getTime()) ||
      !colomboSlots(data.consultationDate).some((candidate) => candidate.getTime() === slot.getTime())) {
    res.status(400).json({ message: "Select valid trip dates, a time zone, and an available Sri Lanka consultation slot." }); return;
  }
  if (slot.getTime() <= Date.now()) {
    res.status(400).json({ message: "This consultation slot is in the past. Choose another time." }); return;
  }

  let booking;
  try {
    booking = await db.$transaction(async (tx) => {
      const existing = await tx.consultationBooking.findFirst({
        where: { slotStartUtc: slot, status: { not: "CANCELLED" } },
        select: { id: true },
      });
      if (existing) return null;
      return tx.consultationBooking.create({ data: {
        fullName: data.fullName, email: data.email, phone: data.phone,
        arrivalDate, departureDate, timeZone: data.timeZone,
        consultationDate: data.consultationDate, slotStartUtc: slot,
      } });
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      res.status(409).json({ message: conflictMessage }); return;
    }
    throw error;
  }
  if (!booking) { res.status(409).json({ message: conflictMessage }); return; }

  const local = dateTimeLabel(slot, data.timeZone);
  const colombo = dateTimeLabel(slot, COLOMBO_TIME_ZONE);
  const emailSent = await sendMail(data.email, "Your Lanka Trip Studio planning call is confirmed",
    `Hello ${data.fullName},\n\nYour free Sri Lanka planning call is confirmed.\n\nYour time: ${local} (${data.timeZone})\nSri Lanka team time: ${colombo} (${COLOMBO_TIME_ZONE})\nTrip dates: ${data.arrivalDate} to ${data.departureDate}\n\nWe look forward to speaking with you.\n\nLanka Trip Studio`);

  res.status(201).json({ id: booking.id, status: booking.status, ...slotDto(slot, data.timeZone), emailSent });
}));
