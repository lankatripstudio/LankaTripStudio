import PDFDocument from "pdfkit";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { sendMail } from "./mailService";

export interface AgreementRecord {
  Id: string; PartnerRole: string; BusinessName: string; ContactEmail: string; SltdaLicenseNumber: string;
  CommissionRate: { toString(): string }; AgreementVersion: string; SignatoryName: string;
  SignatoryTitle: string; SignatureDataUrl: string; SignedAtUtc: Date;
  Status?: string;
}

export async function generateAgreementPdf(agreement: AgreementRecord): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({ size: "A4", margin: 40 });
    const chunks: Buffer[] = [];
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
    pdf.on("error", reject);
    const pct = (Number(agreement.CommissionRate) * 100).toFixed(1);
    pdf.fillColor("#123a4a").fontSize(14).text("LANKA TRIP STUDIO", { continued: false });
    pdf.fillColor("#46636c").fontSize(9).text(`Commercial ${agreement.PartnerRole} Partnership Agreement (${agreement.AgreementVersion})`);
    if (agreement.Status === "APPROVED") pdf.fillColor("#087c50").fontSize(18).text("APPROVED", { align: "right" });
    pdf.text(`Ref: ${agreement.Id.slice(0, 8).toUpperCase()}`, { align: "right" }).moveDown(2);
    pdf.fillColor("#0c0f12").fontSize(11).text("1. Contracting Parties").moveDown(.4);
    pdf.fontSize(10).text(`This Commercial Partner Agreement is entered into between Lanka Trip Studio (Pvt) Ltd ("Platform") and ${agreement.BusinessName} ("Partner"), registered under SLTDA License No. ${agreement.SltdaLicenseNumber} and operating under the ${agreement.PartnerRole} Portal.`).moveDown();
    pdf.fontSize(11).text("2. Commercial Terms & Commission Structure").moveDown(.4);
    pdf.fontSize(10);
    if (agreement.PartnerRole === "Agency") {
      pdf.text("• Deposit & Balance Split: Partner Agency collects 30% booking deposit upon proposal approval and 70% balance prior to guest arrival.");
      pdf.text(`• Platform Fee: ${pct}% platform service fee applies to confirmed matched trip briefs.`);
      pdf.text("• Service Delivery: Partner Agency commits to assigned chauffeur-guided itinerary delivery, online traveller briefings, and SLTDA compliance.");
    } else {
      pdf.text(`• Net Settlement Split: Platform retains ${pct}% commission on confirmed bookings and settles ${(100 - Number(agreement.CommissionRate) * 100).toFixed(1)}% net to Partner's registered bank account.`);
      pdf.text("• 4-Hour SLA: Partner commits to confirming or declining non-instant availability requests within 4 hours.");
      pdf.text("• Cancellation Policy Integrity: Partner agrees to honor the exact cancellation snapshot disclosed at checkout.");
    }
    pdf.moveDown().fontSize(11).text("3. Digital Execution & Sign-Off").moveDown(.4);
    pdf.fontSize(10).text(`Authorized Signatory: ${agreement.SignatoryName} (${agreement.SignatoryTitle})`);
    pdf.text(`Registered Email: ${agreement.ContactEmail}`);
    pdf.text(`Executed Timestamp (UTC): ${agreement.SignedAtUtc.toISOString().replace("T", " ").slice(0, 19)} UTC`);
    const signature = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(agreement.SignatureDataUrl);
    if (signature) {
      try { pdf.moveDown(.5).image(Buffer.from(signature[1], "base64"), { fit: [220, 55] }); }
      catch (error) { reject(error); pdf.destroy(); return; }
    }
    pdf.fontSize(8).fillColor("#46636c").text("Lanka Trip Studio • Digitally Signed Partner Record", 40, 790, { align: "center" });
    pdf.end();
  });
}

export async function saveApprovedAgreementFile(agreementId: string, pdf: Buffer): Promise<void> {
  const directory = path.resolve(process.cwd(), "storage/agreements");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, `${agreementId}.pdf`), pdf);
}

export async function generateSupplierAgreementPreviewPdf(supplier: { SupplierCode: string; BusinessName: string;
  ContactEmail: string; SltdaLicenseNumber: string | null; CommissionRate: { toString(): string }; AgreementStatus: string }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({ size: "A4", margin: 42 });
    const chunks: Buffer[] = [];
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
    pdf.on("error", reject);
    pdf.fillColor("#123a4a").fontSize(16).text("LANKA TRIP STUDIO");
    pdf.fontSize(12).text("Supplier Partner Agreement - record preview").moveDown();
    pdf.fillColor("#0c0f12").fontSize(10);
    pdf.text(`Supplier: ${supplier.BusinessName} (${supplier.SupplierCode})`);
    pdf.text(`Contact email: ${supplier.ContactEmail}`);
    pdf.text(`SLTDA license: ${supplier.SltdaLicenseNumber || "Not provided"}`);
    pdf.text(`Commission rate: ${(Number(supplier.CommissionRate) * 100).toFixed(1)}%`);
    pdf.moveDown().text("Signature metadata: No signed Partner Agreement is on file.");
    pdf.text("This preview is not a signed agreement.");
    pdf.moveDown().fillColor(supplier.AgreementStatus === "APPROVED" ? "#087c50" : "#9a6700")
      .fontSize(18).text(supplier.AgreementStatus === "APPROVED" ? "APPROVED" : "PENDING", { align: "right" });
    pdf.end();
  });
}

export async function sendAgreementEmail(agreement: AgreementRecord, pdf: Buffer): Promise<boolean> {
  return sendMail(agreement.ContactEmail,
    `Lanka Trip Studio — Signed ${agreement.PartnerRole} Agreement (${agreement.AgreementVersion})`,
    `Dear ${agreement.SignatoryName},\n\nThank you for executing your Lanka Trip Studio ${agreement.PartnerRole} Commercial Agreement for ${agreement.BusinessName}.\nPlease find your signed PDF copy attached for your records. You can also download it anytime from your dashboard.\n\nBest regards,\nLanka Trip Studio Operations`,
    { filename: `LankaTripStudio-${agreement.PartnerRole}-Agreement.pdf`, content: pdf });
}
