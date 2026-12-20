import { Router } from "express";
import { draftAccess } from "./planning.routes";
import { db } from "../db";
import { auditData } from "../lib/audit";
import type { Prisma } from "../generated/prisma/client";
import { categories, dateOnly, enumName, id, money, now, param, paymentStatuses, roundMoney, route, supplierStatuses, tripStatuses } from "../lib/core";
import { requireAuth } from "../middleware/auth";

export const quoteRoutes = Router();
export const bookingRoutes = Router();

function totalFor(items: { ConfirmedPriceUsd: Prisma.Decimal | null; EstimatedPriceUsd: Prisma.Decimal; Quantity: number }[]): number {
  const subtotal = items.reduce((sum, item) => sum + money(item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd) * item.Quantity, 0);
  return subtotal + roundMoney(subtotal * .10) + roundMoney(subtotal * .03);
}
async function quoteDto(quoteId: string) {
  const quote = await db.quotes.findUnique({ where: { Id: quoteId }, include: { TripDrafts: true } });
  if (!quote) return null;
  return { id: quote.Id, tripDraftId: quote.TripDraftId, referenceCode: quote.TripDrafts.ReferenceCode,
    version: quote.Version, itemsSubtotalUsd: money(quote.ItemsSubtotalUsd), taxesUsd: money(quote.TaxesUsd),
    serviceFeeUsd: money(quote.ServiceFeeUsd), platformCommissionDisclosedUsd: money(quote.PlatformCommissionDisclosedUsd),
    totalUsd: money(quote.TotalUsd), eligibleDepositUsd: quote.EligibleDepositUsd == null ? null : money(quote.EligibleDepositUsd),
    expiresAtUtc: quote.ExpiresAtUtc, isAccepted: quote.IsAccepted };
}
export async function bookingDto(bookingId: string) {
  const booking = await db.bookings.findUnique({ where: { Id: bookingId }, include: {
    PaymentLedgers: { orderBy: { CreatedAtUtc: "desc" } }, Vouchers: { orderBy: { VoucherCode: "asc" } },
    TripDrafts: { include: { ItineraryItems: { include: { Listings: true } } } },
  } });
  if (!booking) return null;
  const lookup = new Map(booking.TripDrafts.ItineraryItems.map((item) => [item.Id, item]));
  const requested = await db.auditLogs.findMany({ where: { Action: "ItemCancellationRequested", EntityName: "ItineraryItem",
    EntityId: { in: booking.Vouchers.map((voucher) => voucher.ItineraryItemId) } }, select: { EntityId: true } });
  return { id: booking.Id, bookingReference: booking.BookingReference, tripDraftId: booking.TripDraftId, quoteId: booking.QuoteId,
    operationalStatus: enumName(tripStatuses, booking.OperationalStatus), paymentStatus: enumName(paymentStatuses, booking.PaymentStatus),
    totalAmountUsd: money(booking.TotalAmountUsd), paidAmountUsd: money(booking.PaidAmountUsd),
    balanceDueUsd: Math.max(0, money(booking.TotalAmountUsd) - money(booking.PaidAmountUsd)), currency: booking.Currency,
    payments: booking.PaymentLedgers.map((p) => ({ id: p.Id, itineraryItemId: p.ItineraryItemId,
      gatewayProvider: p.GatewayProvider, gatewayTransactionRef: p.GatewayTransactionRef, entryType: p.EntryType,
      amount: money(p.Amount), currency: p.Currency, isSettled: p.IsSettled, maskedCardLast4: p.MaskedCardLast4,
      createdAtUtc: p.CreatedAtUtc })),
    vouchers: booking.Vouchers.map((v) => {
      const item = lookup.get(v.ItineraryItemId);
      return { id: v.Id, voucherCode: v.VoucherCode, itineraryItemId: v.ItineraryItemId,
        itemTitle: item?.Listings?.Title ?? item?.CustomTitle ?? "Confirmed Service",
        destination: item?.Listings?.Destination ?? "Sri Lanka", serviceDate: dateOnly(item?.ServiceDate ?? now()),
        quantity: item?.Quantity ?? 1, status: enumName(supplierStatuses, item?.SupplierStatus ?? 2),
        supplierConfirmationRef: v.SupplierConfirmationRef, issuedAtUtc: v.IssuedAtUtc };
    }),
    leadFullName: booking.TripDrafts.LeadFullName, leadEmail: booking.TripDrafts.LeadEmail,
    leadPhone: booking.TripDrafts.LeadPhone, destinationsCsv: booking.TripDrafts.DestinationsCsv,
    nights: booking.TripDrafts.Nights, adults: booking.TripDrafts.Adults,
    cancellationRequestedItemIds: requested.map((item) => item.EntityId) };
}

quoteRoutes.param("tripDraftId", draftAccess);

quoteRoutes.post("/generate/:tripDraftId", route(async (req, res) => {
  const draft = await db.tripDrafts.findUnique({ where: { Id: param(req.params.tripDraftId) }, include: {
    ItineraryItems: { include: { Listings: { include: { Suppliers: true } } } }, Quotes: true,
  } });
  if (!draft) { res.status(404).json({ message: "Trip draft not found." }); return; }
  if (!draft.ItineraryItems.length) { res.status(400).json({ message: "Add at least one itinerary item before generating a quote." }); return; }
  const subtotal = draft.ItineraryItems.reduce((sum, item) => sum + money(item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd) * item.Quantity, 0);
  const taxes = roundMoney(subtotal * .10), fee = roundMoney(subtotal * .03);
  const commission = roundMoney(draft.ItineraryItems.reduce((sum, item) => sum +
    money(item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd) * item.Quantity * money(item.Listings?.Suppliers.CommissionRate ?? .12), 0));
  const total = subtotal + taxes + fee;
  const deposit = draft.ItineraryItems.some((item) => item.Listings?.AllowsDeposit) ? roundMoney(total * .25) : null;
  const version = Math.max(0, ...draft.Quotes.map((quote) => quote.Version)) + 1;
  const timestamp = now(), quoteId = id();
  await db.$transaction(async (tx) => {
    const created = await tx.quotes.create({ data: { Id: quoteId, TripDraftId: draft.Id, Version: version,
      ItemsSubtotalUsd: subtotal, TaxesUsd: taxes, ServiceFeeUsd: fee, PlatformCommissionDisclosedUsd: commission,
      TotalUsd: total, EligibleDepositUsd: deposit, ExpiresAtUtc: new Date(timestamp.getTime() + 24 * 3_600_000),
      IsAccepted: false, CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } });
    await tx.auditLogs.create({ data: auditData("Added", "Quote", created.Id, null, created) });
    if (!await tx.bookings.findFirst({ where: { TripDraftId: draft.Id } })) {
      const updated = await tx.tripDrafts.update({ where: { Id: draft.Id }, data: { Status: 2, UpdatedAtUtc: timestamp } });
      await tx.auditLogs.create({ data: auditData("Modified", "TripDraft", draft.Id, draft, updated) });
    }
  });
  res.json(await quoteDto(quoteId));
}));

quoteRoutes.get("/by-draft/:tripDraftId", route(async (req, res) => {
  const quote = await db.quotes.findFirst({ where: { TripDraftId: param(req.params.tripDraftId) }, orderBy: { Version: "desc" } });
  if (!quote) { res.status(404).json({ message: "No quote generated for this draft yet." }); return; }
  res.json(await quoteDto(quote.Id));
}));

const ownsDraft = (req: { user?: { id: string; roles: string[] } }, owner: string | null) =>
  !owner || owner === req.user?.id || Boolean(req.user?.roles.includes("Admin"));
const paymentProvider = (value: unknown) => String(value || "Stripe").trim();
const transactionRef = (gateway: string) => `${gateway.toUpperCase()}-${id().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
const supplierRef = () => `SUP-${Math.floor(100000 + Math.random() * 899999)}`;
async function checkoutData(req: { body: Record<string, unknown>; user?: { id: string; roles: string[] } }, requireItem: boolean) {
  const tripId = String(req.body.tripDraftId ?? ""), quoteId = String(req.body.quoteId ?? "");
  const draft = await db.tripDrafts.findUnique({ where: { Id: tripId }, include: { ItineraryItems: true } });
  if (!draft || !ownsDraft(req, draft.TravelerUserId)) return { error: 404, message: "Trip draft not found." } as const;
  const quote = await db.quotes.findFirst({ where: { Id: quoteId, TripDraftId: draft.Id } });
  if (!quote) return { error: 400, message: requireItem ? "The basket changed. Refresh the quote before paying." : "Invalid quote for this trip draft." } as const;
  if (!draft.ItineraryItems.length || money(quote.TotalUsd) !== totalFor(draft.ItineraryItems))
    return { error: 400, message: "The basket changed. Refresh the quote before paying." } as const;
  return { draft, quote } as const;
}

bookingRoutes.post("/checkout", route(async (req, res) => {
  const data = await checkoutData(req, false);
  if (typeof data.error === "number") { res.status(data.error).json({ message: data.message }); return; }
  const { draft, quote } = data;
  const existing = await db.bookings.findFirst({ where: { TripDraftId: draft.Id }, include: { Vouchers: true } });
  if (existing && money(existing.PaidAmountUsd) >= money(quote.TotalUsd)) { res.json(await bookingDto(existing.Id)); return; }
  const deposit = String(req.body.paymentOption ?? "").toLowerCase() === "deposit" && quote.EligibleDepositUsd != null;
  const remaining = money(quote.TotalUsd) - money(existing?.PaidAmountUsd);
  const charge = existing ? deposit ? Math.min(remaining, money(quote.EligibleDepositUsd)) : remaining
    : deposit ? money(quote.EligibleDepositUsd) : money(quote.TotalUsd);
  const gateway = paymentProvider(req.body.gatewayProvider), timestamp = now();
  const bookingId = existing?.Id ?? id();
  const unpaid = [...draft.ItineraryItems].sort((a, b) => a.DayNumber - b.DayNumber || a.SortOrder - b.SortOrder)
    .filter((item) => !existing?.Vouchers.some((v) => v.ItineraryItemId === item.Id));
  await db.$transaction(async (tx) => {
    const savedBooking = existing ? await tx.bookings.update({ where: { Id: existing.Id }, data: {
      TotalAmountUsd: quote.TotalUsd, QuoteId: quote.Id, PaidAmountUsd: money(existing.PaidAmountUsd) + charge,
      PaymentStatus: money(existing.PaidAmountUsd) + charge >= money(quote.TotalUsd) ? 2 : 7, UpdatedAtUtc: timestamp,
    } }) : await tx.bookings.create({ data: { Id: bookingId, BookingReference: draft.ReferenceCode, TripDraftId: draft.Id,
      QuoteId: quote.Id, OperationalStatus: 3, PaymentStatus: deposit ? 1 : 2,
      TotalAmountUsd: quote.TotalUsd, PaidAmountUsd: charge, Currency: "USD", CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } });
    await tx.auditLogs.create({ data: auditData(existing ? "Modified" : "Added", "Booking", bookingId, existing, savedBooking) });
    const payment = await tx.paymentLedgers.create({ data: { Id: id(), BookingId: bookingId, GatewayProvider: gateway,
      GatewayTransactionRef: transactionRef(gateway), EntryType: deposit ? "Deposit" : "Charge", Amount: charge,
      Currency: "USD", GatewayFee: roundMoney(charge * .029), IsSettled: true,
      MaskedCardLast4: String(req.body.maskedCardLast4 || "4242"), CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } });
    await tx.auditLogs.create({ data: auditData("Added", "PaymentLedger", payment.Id, null, payment) });
    let number = (existing?.Vouchers.length ?? 0) + 1;
    for (const item of unpaid) {
      const updatedItem = await tx.itineraryItems.update({ where: { Id: item.Id }, data: { SupplierStatus: 2, ConfirmedPriceUsd: item.EstimatedPriceUsd, UpdatedAtUtc: timestamp } });
      await tx.auditLogs.create({ data: auditData("Modified", "ItineraryItem", item.Id, item, updatedItem) });
      const code = `${draft.ReferenceCode}-A${number++}`;
      const voucher = await tx.vouchers.create({ data: { Id: id(), VoucherCode: code, BookingId: bookingId,
        ItineraryItemId: item.Id, SupplierConfirmationRef: supplierRef(), PdfStoragePath: `/vouchers/${code}.pdf`,
        IssuedAtUtc: timestamp, CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } });
      await tx.auditLogs.create({ data: auditData("Added", "Voucher", voucher.Id, null, voucher) });
    }
    const updatedQuote = await tx.quotes.update({ where: { Id: quote.Id }, data: { IsAccepted: true, UpdatedAtUtc: timestamp } });
    const updatedDraft = await tx.tripDrafts.update({ where: { Id: draft.Id }, data: { Status: 3, UpdatedAtUtc: timestamp } });
    await tx.auditLogs.create({ data: auditData("Modified", "Quote", quote.Id, quote, updatedQuote) });
    await tx.auditLogs.create({ data: auditData("Modified", "TripDraft", draft.Id, draft, updatedDraft) });
    if (!existing) await tx.auditLogs.create({ data: { Id: id(), TimestampUtc: timestamp,
      ActorUserId: req.user?.id ?? "guest", ActorRole: req.user?.roles[0] ?? "Traveler",
      Action: "BookingConfirmedAndPaid", EntityName: "Booking", EntityId: bookingId,
      AfterJson: JSON.stringify({ reference: draft.ReferenceCode, paid: charge, gateway }), Source: "API" } });
  });
  res.json(await bookingDto(bookingId));
}));

bookingRoutes.post("/checkout-item", route(async (req, res) => {
  const data = await checkoutData(req, true);
  if (typeof data.error === "number") { res.status(data.error).json({ message: data.message }); return; }
  const { draft, quote } = data;
  const item = draft.ItineraryItems.find((row) => row.Id === req.body.itineraryItemId);
  if (!item) { res.status(400).json({ message: "Selected basket item does not exist." }); return; }
  const existing = await db.bookings.findFirst({ where: { TripDraftId: draft.Id }, include: { Vouchers: true } });
  if (existing?.Vouchers.some((v) => v.ItineraryItemId === item.Id)) { res.json(await bookingDto(existing.Id)); return; }
  const charge = Math.min(roundMoney(money(item.ConfirmedPriceUsd ?? item.EstimatedPriceUsd) * item.Quantity * 1.13),
    money(quote.TotalUsd) - money(existing?.PaidAmountUsd));
  if (charge <= 0) { res.status(400).json({ message: "This basket has no balance left to pay." }); return; }
  const gateway = paymentProvider(req.body.gatewayProvider), timestamp = now(), bookingId = existing?.Id ?? id();
  await db.$transaction(async (tx) => {
    const savedBooking = !existing ? await tx.bookings.create({ data: { Id: bookingId, BookingReference: draft.ReferenceCode,
      TripDraftId: draft.Id, QuoteId: quote.Id, OperationalStatus: 3, PaymentStatus: 7,
      TotalAmountUsd: quote.TotalUsd, PaidAmountUsd: charge, Currency: "USD", CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } })
      : await tx.bookings.update({ where: { Id: existing.Id }, data: { TotalAmountUsd: quote.TotalUsd, QuoteId: quote.Id,
      PaidAmountUsd: money(existing.PaidAmountUsd) + charge,
      PaymentStatus: money(existing.PaidAmountUsd) + charge >= money(quote.TotalUsd) ? 2 : 7, UpdatedAtUtc: timestamp } });
    await tx.auditLogs.create({ data: auditData(existing ? "Modified" : "Added", "Booking", bookingId, existing, savedBooking) });
    const payment = await tx.paymentLedgers.create({ data: { Id: id(), BookingId: bookingId, ItineraryItemId: item.Id,
      GatewayProvider: gateway, GatewayTransactionRef: transactionRef(gateway), EntryType: "ItemCharge", Amount: charge,
      Currency: "USD", GatewayFee: roundMoney(charge * .029), IsSettled: true,
      MaskedCardLast4: String(req.body.maskedCardLast4 || "4242"), CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } });
    await tx.auditLogs.create({ data: auditData("Added", "PaymentLedger", payment.Id, null, payment) });
    const code = `${draft.ReferenceCode}-A${(existing?.Vouchers.length ?? 0) + 1}`;
    const voucher = await tx.vouchers.create({ data: { Id: id(), BookingId: bookingId, ItineraryItemId: item.Id,
      VoucherCode: code, SupplierConfirmationRef: supplierRef(), PdfStoragePath: `/vouchers/${code}.pdf`,
      IssuedAtUtc: timestamp, CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } });
    await tx.auditLogs.create({ data: auditData("Added", "Voucher", voucher.Id, null, voucher) });
    const updatedItem = await tx.itineraryItems.update({ where: { Id: item.Id }, data: { SupplierStatus: 2, ConfirmedPriceUsd: item.EstimatedPriceUsd, UpdatedAtUtc: timestamp } });
    const updatedDraft = await tx.tripDrafts.update({ where: { Id: draft.Id }, data: { Status: 3, UpdatedAtUtc: timestamp } });
    const updatedQuote = await tx.quotes.update({ where: { Id: quote.Id }, data: { IsAccepted: true, UpdatedAtUtc: timestamp } });
    await tx.auditLogs.create({ data: auditData("Modified", "ItineraryItem", item.Id, item, updatedItem) });
    await tx.auditLogs.create({ data: auditData("Modified", "TripDraft", draft.Id, draft, updatedDraft) });
    await tx.auditLogs.create({ data: auditData("Modified", "Quote", quote.Id, quote, updatedQuote) });
  });
  res.json(await bookingDto(bookingId));
}));

bookingRoutes.get("/my", route(async (req, res) => {
  if (!req.user) { res.status(401).json({ message: "Sign in to view your bookings." }); return; }
  const bookings = await db.bookings.findMany({ where: { TripDrafts: { TravelerUserId: req.user.id } },
    orderBy: { CreatedAtUtc: "desc" }, select: { Id: true } });
  res.json(await Promise.all(bookings.map((booking) => bookingDto(booking.Id))));
}));

bookingRoutes.post("/:reference/items/:itemId/request-cancellation", requireAuth, route(async (req, res) => {
  const reference = param(req.params.reference).trim(), itemId = param(req.params.itemId);
  const booking = await db.bookings.findFirst({ where: { BookingReference: reference }, include: { TripDrafts: true, Vouchers: true } });
  if (!booking || !booking.Vouchers.some((voucher) => voucher.ItineraryItemId === itemId)) { res.status(404).json({ message: "Paid booking item not found." }); return; }
  const draft = booking.TripDrafts;
  if (draft.TravelerUserId !== req.user!.id && !(draft.TravelerUserId == null && draft.LeadEmail.toLowerCase() === req.user!.email.toLowerCase())) {
    res.sendStatus(403); return;
  }
  const item = await db.itineraryItems.findFirst({ where: { Id: itemId, TripDraftId: draft.Id } });
  if (!item) { res.status(404).json({ message: "Booking item not found." }); return; }
  if (!await db.auditLogs.findFirst({ where: { Action: "ItemCancellationRequested", EntityName: "ItineraryItem", EntityId: itemId } }))
    await db.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: req.user!.id,
      ActorRole: req.user!.roles[0] ?? "Traveler", Action: "ItemCancellationRequested", EntityName: "ItineraryItem",
      EntityId: itemId, AfterJson: JSON.stringify({ bookingReference: booking.BookingReference, itemId, policySnapshot: item.PolicySnapshot }),
      Source: "Basket" } });
  res.status(202).json({ message: "Cancellation request recorded. The booking team will review the item's policy and any refund." });
}));

/**
 * Look up one booking. References are easy to guess, so the lead traveller's email must match too
 * (unless you are signed in as that traveller, or an admin). The answer is the same "not found"
 * whether the reference or the email is wrong, so it can't be used to test references.
 */
bookingRoutes.get("/:reference", route(async (req, res) => {
  const booking = await db.bookings.findFirst({ where: { BookingReference: { equals: param(req.params.reference).trim().slice(0, 40), mode: "insensitive" } },
    include: { TripDrafts: { select: { TravelerUserId: true, LeadEmail: true } } } });
  const email = String(req.query.email ?? "").trim().toLowerCase();
  const allowed = booking && (
    (req.user && (booking.TripDrafts.TravelerUserId === req.user.id || req.user.roles.includes("Admin"))) ||
    (email.length > 3 && booking.TripDrafts.LeadEmail.trim().toLowerCase() === email));
  if (!booking || !allowed) { res.status(404).json({ message: "We couldn't find a booking with that reference and email." }); return; }
  res.json(await bookingDto(booking.Id));
}));
