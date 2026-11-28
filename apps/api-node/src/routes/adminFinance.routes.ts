import { Router } from "express";
import { z } from "zod";
import { createHash } from "node:crypto";
import { db } from "../db";
import { categories, dateOnly, enumIndex, enumName, id, money, now, param, paymentStatuses, route, tripStatuses, verificationStatuses } from "../lib/core";
import { requireRole } from "../middleware/auth";
import { generateAgreementPdf, generateSupplierAgreementPreviewPdf, saveApprovedAgreementFile } from "../services/agreementService";

export const adminRoutes = Router();
export const financeRoutes = Router();
adminRoutes.use(requireRole("Admin"));
financeRoutes.use(requireRole("Finance", "Admin"));

const disputeInput = z.object({ bookingReference: z.string().trim().min(2).max(100),
  travelerName: z.string().trim().min(2).max(150), item: z.string().trim().min(2).max(200),
  requestedUsd: z.coerce.number().positive().max(1_000_000), policy: z.string().trim().min(2).max(2000) });

financeRoutes.get("/disputes", route(async (_req, res) => {
  const cases = await db.financeDispute.findMany({ orderBy: { createdAt: "desc" } });
  res.json(cases.map((item) => ({ ...item, requestedUsd: money(item.requestedUsd) })));
}));

financeRoutes.post("/disputes", route(async (req, res) => {
  const parsed = disputeInput.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: parsed.error.issues[0]?.message ?? "Invalid dispute case." }); return; }
  const item = await db.financeDispute.create({ data: parsed.data });
  res.status(201).json({ ...item, requestedUsd: money(item.requestedUsd) });
}));

financeRoutes.patch("/disputes/:id", route(async (req, res) => {
  const caseId = param(req.params.id);
  const status = String(req.body?.status ?? "");
  const note = String(req.body?.decisionNote ?? "").trim();
  if (!z.uuid().safeParse(caseId).success || !["APPROVED", "DENIED", "ESCALATED"].includes(status) || !note) {
    res.status(400).json({ message: "Choose a valid case, decision, and decision note." }); return;
  }
  const original = await db.financeDispute.findUnique({ where: { id: caseId } });
  if (!original) { res.sendStatus(404); return; }
  const updated = await db.$transaction(async (tx) => {
    const item = await tx.financeDispute.update({ where: { id: caseId }, data: { status, decisionNote: note } });
    await tx.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: req.user!.id,
      ActorRole: req.user!.roles[0] ?? "Finance", Action: `Dispute_${status}`, EntityName: "FinanceDispute", EntityId: caseId,
      BeforeJson: JSON.stringify({ status: original.status }), AfterJson: JSON.stringify({ status, decisionNote: note }),
      Source: "Finance console" } });
    return item;
  });
  res.json({ ...updated, requestedUsd: money(updated.requestedUsd) });
}));

financeRoutes.get("/payout-batches", route(async (_req, res) => {
  const batches = await db.financePayoutBatch.findMany({ orderBy: { approvedAt: "desc" } });
  res.json(batches.map((batch) => ({ ...batch, netAmountUsd: money(batch.netAmountUsd) })));
}));

financeRoutes.post("/payout-batches", route(async (req, res) => {
  const [entries, batches] = await Promise.all([
    db.paymentLedgers.findMany({ where: { IsSettled: true }, orderBy: { CreatedAtUtc: "asc" } }),
    db.financePayoutBatch.findMany({ select: { ledgerIds: true } }),
  ]);
  const batched = new Set(batches.flatMap((batch) => Array.isArray(batch.ledgerIds) ? batch.ledgerIds.map(String) : []));
  const fresh = entries.filter((entry) => !batched.has(entry.Id));
  const netAmountUsd = fresh.reduce((sum, entry) => sum + money(entry.Amount) - money(entry.GatewayFee), 0);
  if (!fresh.length || netAmountUsd <= 0) { res.status(409).json({ message: "No positive settled balance is ready for a new payout batch." }); return; }
  const ledgerIds = fresh.map((entry) => entry.Id);
  const ledgerFingerprint = createHash("sha256").update(ledgerIds.join(",")).digest("hex");
  const created = await db.$transaction(async (tx) => {
    const batch = await tx.financePayoutBatch.create({ data: { ledgerFingerprint, ledgerIds,
      netAmountUsd, approvedByUserId: req.user!.id } });
    await tx.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: req.user!.id,
      ActorRole: req.user!.roles[0] ?? "Finance", Action: "PayoutBatchApproved", EntityName: "FinancePayoutBatch", EntityId: batch.id,
      AfterJson: JSON.stringify({ ledgerIds, netAmountUsd }), Source: "Finance console" } });
    return batch;
  });
  res.status(201).json({ ...created, netAmountUsd: money(created.netAmountUsd) });
}));

adminRoutes.get("/suppliers", route(async (_req, res) => {
  const suppliers = await db.suppliers.findMany({ include: { _count: { select: { Listings: true } } }, orderBy: { CreatedAtUtc: "desc" } });
  const agreements = await db.partnerAgreements.findMany({ where: { PartnerRole: "Supplier", UserId: { in: suppliers.map((s) => s.OwnerUserId) } },
    orderBy: { SignedAtUtc: "desc" } });
  const agreementByOwner = new Map<string, (typeof agreements)[number]>();
  for (const agreement of agreements) if (!agreementByOwner.has(agreement.UserId)) agreementByOwner.set(agreement.UserId, agreement);
  res.json(suppliers.map((s) => ({ id: s.Id, supplierCode: s.SupplierCode, businessName: s.BusinessName,
    primaryCategory: enumName(categories, s.PrimaryCategory), cityDistrict: s.CityDistrict,
    contactEmail: s.ContactEmail, contactPhone: s.ContactPhone, sltdaLicenseNumber: s.SltdaLicenseNumber,
    licenseExpiryDate: dateOnly(s.LicenseExpiryDate), verificationStatus: enumName(verificationStatuses, s.VerificationStatus),
    commissionRate: money(s.CommissionRate), listingsCount: s._count.Listings, createdAtUtc: s.CreatedAtUtc,
    agreementStatus: s.AgreementStatus, hasSignedAgreement: agreementByOwner.has(s.OwnerUserId) })));
}));

adminRoutes.patch("/suppliers/:supplierId/verification", route(async (req, res) => {
  const supplier = await db.suppliers.findUnique({ where: { Id: param(req.params.supplierId) } });
  if (!supplier) { res.status(404).json({ message: "Supplier not found." }); return; }
  const status = enumIndex(verificationStatuses, req.body?.verificationStatus, -1);
  if (status < 0) { res.status(400).json({ message: "Invalid verification status." }); return; }
  const rate = req.body?.commissionRate == null ? null : Number(req.body.commissionRate);
  const commission = rate != null && rate >= 0 && rate <= .5 ? rate : money(supplier.CommissionRate);
  const agreementStatus = status === 3 ? "APPROVED" : "PENDING";
  const agreement = await db.partnerAgreements.findFirst({ where: { UserId: supplier.OwnerUserId, PartnerRole: "Supplier" }, orderBy: { SignedAtUtc: "desc" } });
  if (status === 3 && !agreement) { res.status(409).json({ message: "The supplier must sign a Partner Agreement before approval." }); return; }
  const approvedPdf = status === 3 && agreement ? await generateAgreementPdf({ ...agreement, Status: "APPROVED", CommissionRate: commission }) : null;
  if (approvedPdf && agreement) await saveApprovedAgreementFile(agreement.Id, approvedPdf);
  await db.$transaction(async (tx) => {
    await tx.suppliers.update({ where: { Id: supplier.Id }, data: { VerificationStatus: status, AgreementStatus: agreementStatus,
      AgreementPdfUrl: approvedPdf && agreement ? `/api/partner/agreement/${agreement.Id}/pdf` : null,
      AgreementPdfData: approvedPdf ? new Uint8Array(approvedPdf) : null,
      CommissionRate: commission, UpdatedAtUtc: now() } });
    await tx.partnerAgreements.updateMany({ where: { UserId: supplier.OwnerUserId, PartnerRole: "Supplier" },
      data: { Status: agreementStatus, AgreementPdfUrl: null, AgreementPdfData: null } });
    if (approvedPdf && agreement) await tx.partnerAgreements.update({ where: { Id: agreement.Id },
      data: { Status: "APPROVED", CommissionRate: commission, AgreementPdfUrl: `/api/partner/agreement/${agreement.Id}/pdf`,
        AgreementPdfData: new Uint8Array(approvedPdf) } });
    await tx.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: req.user!.id,
      ActorRole: "Admin", Action: `SupplierVerification_${enumName(verificationStatuses, status)}`,
      EntityName: "Supplier", EntityId: supplier.Id,
      BeforeJson: JSON.stringify({ verificationStatus: enumName(verificationStatuses, supplier.VerificationStatus) }),
      AfterJson: JSON.stringify({ verificationStatus: enumName(verificationStatuses, status), commissionRate: commission }),
      Source: "Admin console" } });
  });
  res.json({ message: `Supplier ${supplier.SupplierCode} updated to ${enumName(verificationStatuses, status)}.` });
}));

adminRoutes.get("/suppliers/:supplierId/agreement-pdf", route(async (req, res) => {
  const supplier = await db.suppliers.findUnique({ where: { Id: param(req.params.supplierId) } });
  if (!supplier) { res.sendStatus(404); return; }
  const agreement = await db.partnerAgreements.findFirst({ where: { UserId: supplier.OwnerUserId, PartnerRole: "Supplier" },
    orderBy: { SignedAtUtc: "desc" } });
  const pdf = supplier.AgreementPdfData ? Buffer.from(supplier.AgreementPdfData)
    : agreement?.AgreementPdfData ? Buffer.from(agreement.AgreementPdfData)
    : agreement ? await generateAgreementPdf({ ...agreement, Status: supplier.AgreementStatus })
    : await generateSupplierAgreementPreviewPdf(supplier);
  res.type("application/pdf").attachment(`LankaTripStudio-${supplier.SupplierCode}-Agreement.pdf`).send(pdf);
}));

adminRoutes.get("/audit-logs", route(async (req, res) => {
  const take = Math.max(1, Math.min(200, Number(req.query.take ?? 50)));
  const logs = await db.auditLogs.findMany({ orderBy: { TimestampUtc: "desc" }, take });
  res.json(logs.map((log) => ({ id: log.Id, timestampUtc: log.TimestampUtc,
    actorUserId: log.ActorUserId, actorRole: log.ActorRole, action: log.Action,
    entityName: log.EntityName, entityId: log.EntityId, afterJson: log.AfterJson, source: log.Source })));
}));

adminRoutes.patch("/bookings/:bookingId/override", route(async (req, res) => {
  const booking = await db.bookings.findUnique({ where: { Id: param(req.params.bookingId) } });
  if (!booking) { res.status(404).json({ message: "Booking not found." }); return; }
  const status = enumIndex(tripStatuses, req.body?.operationalStatus, -1);
  if (status < 0) { res.status(400).json({ message: "Invalid operational status." }); return; }
  await db.$transaction(async (tx) => {
    await tx.bookings.update({ where: { Id: booking.Id }, data: { OperationalStatus: status, UpdatedAtUtc: now() } });
    await tx.auditLogs.create({ data: { Id: id(), TimestampUtc: now(), ActorUserId: req.user!.id,
      ActorRole: "Admin", Action: "BookingStatusOverride", EntityName: "Booking", EntityId: booking.Id,
      BeforeJson: JSON.stringify({ operationalStatus: enumName(tripStatuses, booking.OperationalStatus) }),
      AfterJson: JSON.stringify({ operationalStatus: enumName(tripStatuses, status) }), Source: "Admin console" } });
  });
  res.json({ message: `Booking ${booking.BookingReference} updated to ${enumName(tripStatuses, status)}.` });
}));

financeRoutes.get("/overview", route(async (_req, res) => {
  const entries = await db.paymentLedgers.findMany({ include: { Bookings: true }, orderBy: { CreatedAtUtc: "desc" } });
  const charges = entries.filter((entry) => entry.EntryType !== "Refund");
  const refunds = entries.filter((entry) => entry.EntryType === "Refund");
  const gross = charges.reduce((sum, entry) => sum + money(entry.Amount), 0);
  const fees = charges.reduce((sum, entry) => sum + money(entry.GatewayFee), 0);
  const refunded = refunds.reduce((sum, entry) => sum + Math.abs(money(entry.Amount)), 0);
  const netSettled = charges.filter((entry) => entry.IsSettled).reduce((sum, entry) => sum + money(entry.Amount) - money(entry.GatewayFee), 0) - refunded;
  const pending = charges.filter((entry) => !entry.IsSettled).reduce((sum, entry) => sum + money(entry.Amount) - money(entry.GatewayFee), 0);
  res.json({ grossCollectedUsd: gross, totalGatewayFeesUsd: fees, netSettledUsd: Math.max(0, netSettled),
    pendingSettlementUsd: pending, totalRefundedUsd: refunded,
    ledgerEntries: entries.map((entry) => ({ id: entry.Id, bookingId: entry.BookingId,
      bookingReference: entry.Bookings.BookingReference, gatewayProvider: entry.GatewayProvider,
      gatewayTransactionRef: entry.GatewayTransactionRef, entryType: entry.EntryType,
      amount: money(entry.Amount), currency: entry.Currency, gatewayFee: money(entry.GatewayFee),
      netAmount: money(entry.Amount) - money(entry.GatewayFee), isSettled: entry.IsSettled,
      maskedCardLast4: entry.MaskedCardLast4, bookingPaymentStatus: enumName(paymentStatuses, entry.Bookings.PaymentStatus),
      createdAtUtc: entry.CreatedAtUtc })) });
}));

financeRoutes.post("/ledger/:ledgerId/toggle-settled", route(async (req, res) => {
  const entry = await db.paymentLedgers.findUnique({ where: { Id: param(req.params.ledgerId) } });
  if (!entry) { res.status(404).json({ message: "Ledger entry not found." }); return; }
  await db.paymentLedgers.update({ where: { Id: entry.Id }, data: { IsSettled: !entry.IsSettled, UpdatedAtUtc: now() } });
  res.json({ message: `Transaction ${entry.GatewayTransactionRef} settled = ${String(!entry.IsSettled)}.` });
}));

financeRoutes.post("/bookings/:bookingId/refund", route(async (req, res) => {
  const booking = await db.bookings.findUnique({ where: { Id: param(req.params.bookingId) } });
  if (!booking) { res.status(404).json({ message: "Booking not found." }); return; }
  const amount = Number(req.body?.refundAmountUsd ?? 0);
  if (amount <= 0 || amount > money(booking.PaidAmountUsd)) {
    res.status(400).json({ message: "Refund amount must be positive and cannot exceed paid amount." }); return;
  }
  const ref = `REFUND-${id().replaceAll("-", "").slice(0, 10).toUpperCase()}`;
  const paid = money(booking.PaidAmountUsd) - amount, timestamp = now();
  await db.$transaction(async (tx) => {
    await tx.bookings.update({ where: { Id: booking.Id }, data: { PaidAmountUsd: paid, PaymentStatus: paid <= 0 ? 5 : 4, UpdatedAtUtc: timestamp } });
    await tx.paymentLedgers.create({ data: { Id: id(), BookingId: booking.Id, GatewayProvider: "TreasuryRefund",
      GatewayTransactionRef: ref, EntryType: "Refund", Amount: -Math.abs(amount), Currency: booking.Currency,
      GatewayFee: 0, IsSettled: true, CreatedAtUtc: timestamp, UpdatedAtUtc: timestamp } });
    await tx.auditLogs.create({ data: { Id: id(), TimestampUtc: timestamp, ActorUserId: req.user!.id,
      ActorRole: req.user!.roles[0] ?? "Finance", Action: "RefundIssued", EntityName: "Booking", EntityId: booking.Id,
      AfterJson: JSON.stringify({ reference: booking.BookingReference, refundUsd: amount, reason: req.body?.reason }),
      Source: "Finance console" } });
  });
  res.json({ message: `Refund ${ref} of $${amount.toFixed(2)} recorded.` });
}));
