import { Router } from "express";
import { db } from "../db";
import { id, money, param, route } from "../lib/core";
import { requireRole } from "../middleware/auth";
import { generateAgreementPdf, sendAgreementEmail } from "../services/agreementService";

export const agreementRoutes = Router();
agreementRoutes.use(requireRole("Supplier", "Agency", "Admin"));

function dto(item: Awaited<ReturnType<typeof db.partnerAgreements.findFirst>> & object) {
  return { id: item.Id, partnerRole: item.PartnerRole, businessName: item.BusinessName,
    contactEmail: item.ContactEmail, sltdaLicenseNumber: item.SltdaLicenseNumber,
    commissionRate: money(item.CommissionRate), agreementVersion: item.AgreementVersion,
    signatoryName: item.SignatoryName, signatoryTitle: item.SignatoryTitle,
    signatureDataUrl: item.SignatureDataUrl, signedAtUtc: item.SignedAtUtc, emailSent: item.EmailSent,
    status: item.Status, agreementPdfUrl: item.AgreementPdfUrl, hasApprovedPdf: item.Status === "APPROVED" && !!item.AgreementPdfData };
}

agreementRoutes.get("/", route(async (req, res) => {
  const item = await db.partnerAgreements.findFirst({ where: {
    UserId: req.user!.id, PartnerRole: String(req.query.role ?? "Supplier"),
  }, orderBy: { SignedAtUtc: "desc" } });
  res.json(item ? dto(item) : null);
}));

agreementRoutes.post("/sign", route(async (req, res) => {
  const input = req.body as Record<string, unknown>;
  const role = String(input.partnerRole ?? "");
  if (role !== "Supplier" && role !== "Agency") { res.status(400).json({ message: "Partner role must be Supplier or Agency." }); return; }
  if (!req.user!.roles.includes("Admin") && !req.user!.roles.includes(role)) { res.sendStatus(403); return; }
  if (!String(input.signatoryName ?? "").trim() || !String(input.signatureDataUrl ?? "").trim()) {
    res.status(400).json({ message: "Signatory name and drawn signature are required." }); return;
  }
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(String(input.signatureDataUrl))) {
    res.status(400).json({ message: "A valid PNG signature is required." }); return;
  }
  const supplier = await db.suppliers.findFirst({ where: { OwnerUserId: req.user!.id } });
  const timestamp = new Date();
  const agreement = {
    Id: id(), UserId: req.user!.id, PartnerRole: role, BusinessName: String(input.businessName ?? "").trim(),
    ContactEmail: String(input.contactEmail ?? "").trim(), SltdaLicenseNumber: String(input.sltdaLicenseNumber ?? "").trim(),
    CommissionRate: role === "Supplier" ? supplier?.CommissionRate ?? .12 : .15, AgreementVersion: "v2026.1",
    SignatoryName: String(input.signatoryName).trim(), SignatoryTitle: String(input.signatoryTitle ?? "").trim(),
    SignatureDataUrl: String(input.signatureDataUrl), SignedAtUtc: timestamp,
    Status: "PENDING",
  };
  let pdf: Buffer;
  try { pdf = await generateAgreementPdf(agreement); }
  catch { res.status(400).json({ message: "A valid PNG signature is required." }); return; }
  const emailSent = await sendAgreementEmail(agreement, pdf);
  const saved = await db.$transaction(async (tx) => {
    const item = await tx.partnerAgreements.create({ data: { ...agreement, EmailSent: emailSent } });
    if (supplier && role === "Supplier") await tx.suppliers.update({ where: { Id: supplier.Id }, data: {
      AgreementStatus: "PENDING", AgreementPdfUrl: null, AgreementPdfData: null, UpdatedAtUtc: timestamp } });
    return item;
  });
  res.json(dto(saved));
}));

agreementRoutes.get("/:id/pdf", route(async (req, res) => {
  const agreement = await db.partnerAgreements.findUnique({ where: { Id: param(req.params.id) } });
  if (!agreement) { res.sendStatus(404); return; }
  if (!req.user!.roles.includes("Admin") && agreement.UserId !== req.user!.id) { res.sendStatus(403); return; }
  const pdf = agreement.AgreementPdfData ? Buffer.from(agreement.AgreementPdfData) : await generateAgreementPdf(agreement);
  res.type("application/pdf").attachment(`LankaTripStudio-${agreement.PartnerRole}-Agreement.pdf`).send(pdf);
}));
