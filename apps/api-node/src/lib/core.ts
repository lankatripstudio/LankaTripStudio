import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import type { Prisma } from "../generated/prisma/client";

export const roles = ["Traveler", "Planner", "Agency", "Supplier", "Admin", "Finance"] as const;
export const bookingPaths = ["SelfService", "InHousePlanner", "PartnerAgency"] as const;
export const tripStatuses = ["Draft", "Checking", "ReadyToBook", "Confirmed", "InProgress", "Completed", "Changed", "Canceled"] as const;
export const supplierStatuses = ["EstimateOnly", "Checking", "Confirmed", "Declined", "NeedsReplacement"] as const;
export const paymentStatuses = ["Unpaid", "DepositPaid", "PaidInFull", "RefundPending", "PartiallyRefunded", "Refunded", "Disputed", "PartiallyPaid"] as const;
export const categories = ["Stay", "Restaurant", "ClubOrPub", "Activity", "ShowOrEvent", "CarRental", "LocalTransport", "Gem and Jewelleries"] as const;
export const verificationStatuses = ["Pending", "InReview", "MissingDocuments", "Verified", "Suspended"] as const;

export type EnumValues = readonly string[];
export function enumName(values: EnumValues, index: number): string { return values[index] ?? values[0]; }
export function enumIndex(values: EnumValues, value: unknown, fallback = 0): number {
  const index = values.findIndex((item) => item.toLowerCase() === String(value ?? "").toLowerCase());
  return index < 0 ? fallback : index;
}
export function hasEnum(values: EnumValues, value: unknown): boolean { return enumIndex(values, value, -1) >= 0; }
export function money(value: Prisma.Decimal | number | string | null | undefined): number { return Number(value ?? 0); }
export function roundMoney(value: number): number { return Math.round((value + Number.EPSILON) * 100) / 100; }
export function dateOnly(value: Date | null | undefined): string | null { return value ? value.toISOString().slice(0, 10) : null; }
export function parseDate(value: unknown): Date | null {
  if (!value || typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
export function now(): Date { return new Date(); }
export function id(): string { return randomUUID(); }
export function reference(): string { return `TL-${Math.floor(10000 + Math.random() * 89999)}`; }
export function error(status: number, message: string): never { throw Object.assign(new Error(message), { status }); }
export function route(handler: (req: Request, res: Response) => Promise<unknown> | unknown) {
  return (req: Request, res: Response, next: NextFunction) => Promise.resolve(handler(req, res)).catch(next);
}
export function csv(value: unknown): string[] { return String(value ?? "").split(",").map((item) => item.trim()).filter(Boolean); }
export function parseJsonArray(value: string): string[] {
  try { const parsed: unknown = JSON.parse(value); return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []; }
  catch { return []; }
}
export function param(value: string | string[] | undefined): string { return Array.isArray(value) ? value[0] ?? "" : value ?? ""; }
