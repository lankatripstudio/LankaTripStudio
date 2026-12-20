using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TripLanka.Application.DTOs;
using TripLanka.Domain.Entities;
using TripLanka.Domain.Enums;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public class AdminOpsController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;

    public AdminOpsController(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet("suppliers")]
    public async Task<ActionResult<IEnumerable<AdminSupplierItemDto>>> GetSuppliers()
    {
        var suppliers = await _dbContext.Suppliers
            .Include(s => s.Listings)
            .OrderByDescending(s => s.CreatedAtUtc)
            .Select(s => new AdminSupplierItemDto(
                s.Id,
                s.SupplierCode,
                s.BusinessName,
                s.PrimaryCategory.ToString(),
                s.CityDistrict,
                s.ContactEmail,
                s.ContactPhone,
                s.SltdaLicenseNumber,
                s.LicenseExpiryDate,
                s.VerificationStatus.ToString(),
                s.CommissionRate,
                s.Listings.Count,
                s.CreatedAtUtc
            ))
            .ToListAsync();

        return Ok(suppliers);
    }

    [HttpPatch("suppliers/{supplierId:guid}/verification")]
    public async Task<IActionResult> UpdateSupplierVerification(
        Guid supplierId,
        [FromBody] UpdateSupplierVerificationRequest request)
    {
        var supplier = await _dbContext.Suppliers.FindAsync(supplierId);
        if (supplier is null)
            return NotFound(new { message = "Supplier not found." });

        if (!Enum.TryParse<VerificationStatus>(request.VerificationStatus, ignoreCase: true, out var status))
            return BadRequest(new { message = "Invalid verification status." });

        var previousStatus = supplier.VerificationStatus.ToString();
        supplier.VerificationStatus = status;

        if (request.CommissionRate.HasValue && request.CommissionRate.Value >= 0 && request.CommissionRate.Value <= 0.50m)
        {
            supplier.CommissionRate = request.CommissionRate.Value;
        }

        supplier.UpdatedAtUtc = DateTime.UtcNow;

        _dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin",
            ActorRole = "Admin",
            Action = $"SupplierVerification_{status}",
            EntityName = nameof(Supplier),
            EntityId = supplier.Id.ToString(),
            BeforeJson = $"{{\"verificationStatus\":\"{previousStatus}\"}}",
            AfterJson = $"{{\"verificationStatus\":\"{status}\",\"commissionRate\":{supplier.CommissionRate}}}",
            Source = "Admin console"
        });

        await _dbContext.SaveChangesAsync();
        return Ok(new { message = $"Supplier {supplier.SupplierCode} updated to {status}." });
    }

    [HttpGet("audit-logs")]
    public async Task<ActionResult<IEnumerable<AuditLogDto>>> GetAuditLogs([FromQuery] int take = 50)
    {
        var logs = await _dbContext.AuditLogs
            .OrderByDescending(a => a.TimestampUtc)
            .Take(Math.Clamp(take, 1, 200))
            .Select(a => new AuditLogDto(
                a.Id,
                a.TimestampUtc,
                a.ActorUserId,
                a.ActorRole,
                a.Action,
                a.EntityName,
                a.EntityId,
                a.AfterJson,
                a.Source
            ))
            .ToListAsync();

        return Ok(logs);
    }
}