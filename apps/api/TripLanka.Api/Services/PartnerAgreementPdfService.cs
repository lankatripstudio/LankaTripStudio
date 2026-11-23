using System.Net;
using System.Net.Mail;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using TripLanka.Domain.Entities;

namespace TripLanka.Api.Services;

public class PartnerAgreementPdfService
{
    private readonly IConfiguration _config;

    public PartnerAgreementPdfService(IConfiguration config)
    {
        _config = config;
    }

    public byte[] GenerateAgreementPdf(PartnerAgreement agreement)
    {
        byte[]? signatureBytes = null;
        if (!string.IsNullOrWhiteSpace(agreement.SignatureDataUrl) &&
            agreement.SignatureDataUrl.Contains(","))
        {
            var base64 = agreement.SignatureDataUrl.Split(',')[1];
            signatureBytes = Convert.FromBase64String(base64);
        }

        var isAgency = agreement.PartnerRole.Equals("Agency", StringComparison.OrdinalIgnoreCase);
        var commissionPct = (agreement.CommissionRate * 100m).ToString("0.0");

        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(40);
                page.DefaultTextStyle(x => x.FontSize(10).FontColor("#0c0f12"));

                page.Header().Row(row =>
                {
                    row.RelativeItem().Column(col =>
                    {
                        col.Item().Text("LANKA TRIP STUDIO").Bold().FontSize(14).FontColor("#123a4a");
                        col.Item().Text($"Commercial {agreement.PartnerRole} Partnership Agreement ({agreement.AgreementVersion})")
                            .FontSize(9).FontColor("#46636c");
                    });
                    row.ConstantItem(140).AlignRight().Text($"Ref: {agreement.Id.ToString()[..8].ToUpper()}")
                        .Bold().FontSize(9);
                });

                page.Content().PaddingVertical(20).Column(col =>
                {
                    col.Spacing(12);

                    col.Item().Text("1. Contracting Parties").Bold().FontSize(11);
                    col.Item().Text(
                        $"This Commercial Partner Agreement is entered into between Lanka Trip Studio (Pvt) Ltd (\"Platform\") and " +
                        $"{agreement.BusinessName} (\"Partner\"), registered under SLTDA License No. {agreement.SltdaLicenseNumber} " +
                        $"and operating under the {agreement.PartnerRole} Portal.");

                    col.Item().Text("2. Commercial Terms & Commission Structure").Bold().FontSize(11);
                    col.Item().Text(isAgency
                        ? $"• Deposit & Balance Split: Partner Agency collects 30% booking deposit upon proposal approval and 70% balance prior to guest arrival.\n" +
                          $"• Platform Fee: {commissionPct}% platform service fee applies to confirmed matched trip briefs.\n" +
                          $"• Service Delivery: Partner Agency commits to assigned chauffeur-guided itinerary delivery, online traveller briefings, and SLTDA compliance."
                        : $"• Net Settlement Split: Platform retains {commissionPct}% commission on confirmed bookings and settles {(100m - agreement.CommissionRate * 100m):0.0}% net to Partner's registered bank account.\n" +
                          $"• 4-Hour SLA: Partner commits to confirming or declining non-instant availability requests within 4 hours.\n" +
                          $"• Cancellation Policy Integrity: Partner agrees to honor the exact cancellation snapshot disclosed at checkout.");

                    col.Item().Text("3. Digital Execution & Sign-Off").Bold().FontSize(11);
                    col.Item().Border(1).BorderColor("#d8e3e2").Padding(14).Column(sigCol =>
                    {
                        sigCol.Spacing(6);
                        sigCol.Item().Text($"Authorized Signatory: {agreement.SignatoryName} ({agreement.SignatoryTitle})").Bold();
                        sigCol.Item().Text($"Registered Email: {agreement.ContactEmail}");
                        sigCol.Item().Text($"Executed Timestamp (UTC): {agreement.SignedAtUtc:yyyy-MM-dd HH:mm:ss} UTC");

                        if (signatureBytes is { Length: > 0 })
                        {
                            sigCol.Item().PaddingTop(6).Height(55).Image(signatureBytes).FitArea();
                        }
                    });
                });

                page.Footer().AlignCenter().Text("Lanka Trip Studio • Digitally Signed Partner Record").FontSize(8).FontColor("#46636c");
            });
        }).GeneratePdf();
    }

    public async Task<bool> SendAgreementEmailAsync(PartnerAgreement agreement, byte[] pdfBytes)
    {
        var smtpHost = _config["Smtp:Host"];
        var smtpUser = _config["Smtp:User"];
        var smtpPass = _config["Smtp:Password"];
        var fromEmail = _config["Smtp:From"] ?? smtpUser;

        if (string.IsNullOrWhiteSpace(smtpHost) || string.IsNullOrWhiteSpace(fromEmail))
            return false;

        var port = int.TryParse(_config["Smtp:Port"], out var p) ? p : 587;

        using var client = new SmtpClient(smtpHost, port)
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(smtpUser, smtpPass)
        };

        using var mail = new MailMessage(fromEmail, agreement.ContactEmail)
        {
            Subject = $"Lanka Trip Studio — Signed {agreement.PartnerRole} Agreement ({agreement.AgreementVersion})",
            Body =
                $"Dear {agreement.SignatoryName},\n\n" +
                $"Thank you for executing your Lanka Trip Studio {agreement.PartnerRole} Commercial Agreement for {agreement.BusinessName}.\n" +
                $"Please find your signed PDF copy attached for your records. You can also download it anytime from your dashboard.\n\n" +
                $"Best regards,\nLanka Trip Studio Operations"
        };

        using var pdfStream = new MemoryStream(pdfBytes);
        mail.Attachments.Add(new Attachment(pdfStream, $"LankaTripStudio-{agreement.PartnerRole}-Agreement.pdf", "application/pdf"));

        await client.SendMailAsync(mail);
        return true;
    }
}