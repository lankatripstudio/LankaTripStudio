using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TripLanka.Api.Services;
using TripLanka.Application.DTOs;
using TripLanka.Domain.Entities;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/partner/agreement")]
[Authorize(Roles = "Supplier,Agency,Admin")]
public class PartnerAgreementController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly PartnerAgreementPdfService _pdfService;

    public PartnerAgreementController(ApplicationDbContext db, PartnerAgreementPdfService pdfService)
    {
        _db = db;
        _pdfService = pdfService;
    }

    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<ActionResult<PartnerAgreementDto?>> GetMyAgreement([FromQuery] string role = "Supplier")
    {
        var item = await _db.PartnerAgreements
            .Where(a => a.UserId == CurrentUserId && a.PartnerRole == role)
            .OrderByDescending(a => a.SignedAtUtc)
            .FirstOrDefaultAsync();

        if (item == null) return Ok(null);

        return Ok(new PartnerAgreementDto(
            item.Id, item.PartnerRole, item.BusinessName, item.ContactEmail,
            item.SltdaLicenseNumber, item.CommissionRate, item.AgreementVersion,
            item.SignatoryName, item.SignatoryTitle, item.SignatureDataUrl,
            item.SignedAtUtc, item.EmailSent));
    }

    [HttpPost("sign")]
    public async Task<ActionResult<PartnerAgreementDto>> SignAgreement([FromBody] SignPartnerAgreementRequest req)
    {
        if (req.PartnerRole is not ("Supplier" or "Agency"))
            return BadRequest(new { message = "Partner role must be Supplier or Agency." });

        if (!User.IsInRole("Admin") && !User.IsInRole(req.PartnerRole))
            return Forbid();

        if (string.IsNullOrWhiteSpace(req.SignatoryName) || string.IsNullOrWhiteSpace(req.SignatureDataUrl))
            return BadRequest(new { message = "Signatory name and drawn signature are required." });

        var supplier = await _db.Suppliers.FirstOrDefaultAsync(s => s.OwnerUserId == CurrentUserId);
        var commission = req.PartnerRole == "Supplier" ? supplier?.CommissionRate ?? 0.12m : 0.15m;

        var agreement = new PartnerAgreement
        {
            UserId = CurrentUserId,
            PartnerRole = req.PartnerRole,
            BusinessName = req.BusinessName.Trim(),
            ContactEmail = req.ContactEmail.Trim(),
            SltdaLicenseNumber = req.SltdaLicenseNumber.Trim(),
            CommissionRate = commission,
            SignatoryName = req.SignatoryName.Trim(),
            SignatoryTitle = req.SignatoryTitle.Trim(),
            SignatureDataUrl = req.SignatureDataUrl,
            SignedAtUtc = DateTime.UtcNow
        };

        var pdfBytes = _pdfService.GenerateAgreementPdf(agreement);
        try
        {
            agreement.EmailSent = await _pdfService.SendAgreementEmailAsync(agreement, pdfBytes);
        }
        catch
        {
            agreement.EmailSent = false;
        }

        _db.PartnerAgreements.Add(agreement);
        await _db.SaveChangesAsync();

        return Ok(new PartnerAgreementDto(
            agreement.Id, agreement.PartnerRole, agreement.BusinessName, agreement.ContactEmail,
            agreement.SltdaLicenseNumber, agreement.CommissionRate, agreement.AgreementVersion,
            agreement.SignatoryName, agreement.SignatoryTitle, agreement.SignatureDataUrl,
            agreement.SignedAtUtc, agreement.EmailSent));
    }

    [HttpGet("{id:guid}/pdf")]
    public async Task<IActionResult> DownloadPdf(Guid id)
    {
        var agreement = await _db.PartnerAgreements.FirstOrDefaultAsync(a => a.Id == id);
        if (agreement == null) return NotFound();

        if (!User.IsInRole("Admin") && agreement.UserId != CurrentUserId)
            return Forbid();

        var pdfBytes = _pdfService.GenerateAgreementPdf(agreement);
        return File(pdfBytes, "application/pdf", $"LankaTripStudio-{agreement.PartnerRole}-Agreement.pdf");
    }
}
