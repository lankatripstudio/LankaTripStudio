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
[Route("api/finance")]
[Authorize(Roles = "Finance,Admin")]
public class FinanceOpsController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;

    public FinanceOpsController(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet("overview")]
    public async Task<ActionResult<FinanceOverviewDto>> GetOverview()
    {
        var entries = await _dbContext.PaymentLedgers
            .Include(p => p.Booking)
            .OrderByDescending(p => p.CreatedAtUtc)
            .ToListAsync();

        var charges = entries.Where(e => e.EntryType != "Refund").ToList();
        var refunds = entries.Where(e => e.EntryType == "Refund").ToList();

        var grossCollected = charges.Sum(c => c.Amount);
        var totalFees = charges.Sum(c => c.GatewayFee);
        var totalRefunded = refunds.Sum(r => Math.Abs(r.Amount));
        var netSettled = charges.Where(c => c.IsSettled).Sum(c => c.Amount - c.GatewayFee) - totalRefunded;
        var pendingSettlement = charges.Where(c => !c.IsSettled).Sum(c => c.Amount - c.GatewayFee);

        var dtoList = entries.Select(p => new FinanceLedgerItemDto(
            p.Id,
            p.BookingId,
            p.Booking.BookingReference,
            p.GatewayProvider,
            p.GatewayTransactionRef,
            p.EntryType,
            p.Amount,
            p.Currency,
            p.GatewayFee,
            p.Amount - p.GatewayFee,
            p.IsSettled,
            p.MaskedCardLast4,
            p.Booking.PaymentStatus.ToString(),
            p.CreatedAtUtc
        )).ToList();

        return Ok(new FinanceOverviewDto(
            grossCollected,
            totalFees,
            Math.Max(0, netSettled),
            pendingSettlement,
            totalRefunded,
            dtoList
        ));
    }

    [HttpPost("ledger/{ledgerId:guid}/toggle-settled")]
    public async Task<IActionResult> ToggleSettled(Guid ledgerId)
    {
        var entry = await _dbContext.PaymentLedgers.FindAsync(ledgerId);
        if (entry is null) return NotFound(new { message = "Ledger entry not found." });

        entry.IsSettled = !entry.IsSettled;
        entry.UpdatedAtUtc = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync();
        return Ok(new { message = $"Transaction {entry.GatewayTransactionRef} settled = {entry.IsSettled}." });
    }

    [HttpPost("bookings/{bookingId:guid}/refund")]
    public async Task<IActionResult> IssueRefund(
        Guid bookingId,
        [FromBody] IssueRefundRequest request)
    {
        var booking = await _dbContext.Bookings.FindAsync(bookingId);
        if (booking is null) return NotFound(new { message = "Booking not found." });

        if (request.RefundAmountUsd <= 0 || request.RefundAmountUsd > booking.PaidAmountUsd)
            return BadRequest(new { message = "Refund amount must be positive and cannot exceed paid amount." });

        var refundRef = $"REFUND-{Guid.NewGuid().ToString("N")[..10].ToUpperInvariant()}";

        var refundEntry = new PaymentLedger
        {
            Id = Guid.NewGuid(),
            BookingId = booking.Id,
            GatewayProvider = "TreasuryRefund",
            GatewayTransactionRef = refundRef,
            EntryType = "Refund",
            Amount = -Math.Abs(request.RefundAmountUsd),
            Currency = booking.Currency,
            GatewayFee = 0m,
            IsSettled = true
        };

        booking.PaidAmountUsd -= request.RefundAmountUsd;
        booking.PaymentStatus = booking.PaidAmountUsd <= 0
            ? PaymentStatus.Refunded
            : PaymentStatus.PartiallyRefunded;
        booking.UpdatedAtUtc = DateTime.UtcNow;

        _dbContext.PaymentLedgers.Add(refundEntry);
        _dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "finance",
            ActorRole = User.FindFirstValue(ClaimTypes.Role) ?? "Finance",
            Action = "RefundIssued",
            EntityName = nameof(Booking),
            EntityId = booking.Id.ToString(),
            AfterJson = $"{{\"reference\":\"{booking.BookingReference}\",\"refundUsd\":{request.RefundAmountUsd},\"reason\":\"{request.Reason}\"}}",
            Source = "Finance console"
        });

        await _dbContext.SaveChangesAsync();
        return Ok(new { message = $"Refund {refundRef} of ${request.RefundAmountUsd:F2} recorded." });
    }
}