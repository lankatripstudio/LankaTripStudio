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
[Route("api/partner/planner")]
[Authorize(Roles = "Planner,Agency,Admin")]
public class PlannerWorkspaceController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;

    public PlannerWorkspaceController(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    private Guid GetCurrentUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(raw, out var id) ? id : Guid.Empty;
    }

    [HttpGet("trips")]
    public async Task<ActionResult<IEnumerable<PlannerTripSummaryDto>>> GetTripQueue()
    {
        var drafts = await _dbContext.TripDrafts
            .Include(d => d.Items)
            .OrderByDescending(d => d.UpdatedAtUtc)
            .Select(d => new PlannerTripSummaryDto(
                d.Id,
                d.ReferenceCode,
                d.LeadFullName,
                d.LeadEmail,
                d.DestinationsCsv,
                d.StartDate,
                d.Nights,
                d.Adults,
                d.Children,
                d.SelectedPath.ToString(),
                d.Status.ToString(),
                d.AssignedStaffOrAgencyId,
                d.Items.Count,
                d.Items.Sum(i => (i.ConfirmedPriceUsd ?? i.EstimatedPriceUsd) * i.Quantity)
            ))
            .ToListAsync();

        return Ok(drafts);
    }

    [HttpPost("trips/{draftId:guid}/claim")]
    public async Task<IActionResult> ClaimTrip(Guid draftId)
    {
        var userId = GetCurrentUserId();
        var draft = await _dbContext.TripDrafts.FindAsync(draftId);
        if (draft is null) return NotFound(new { message = "Trip draft not found." });

        draft.AssignedStaffOrAgencyId = userId;
        if (draft.Status == TripStatus.Draft)
        {
            draft.Status = TripStatus.Checking;
        }
        draft.UpdatedAtUtc = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync();
        return Ok(new { message = $"Trip {draft.ReferenceCode} assigned to your workspace." });
    }

    [HttpPost("trips/{draftId:guid}/dispatch-sla-checks")]
    public async Task<IActionResult> DispatchSupplierSlaChecks(Guid draftId)
    {
        var draft = await _dbContext.TripDrafts
            .Include(d => d.Items)
            .FirstOrDefaultAsync(d => d.Id == draftId);

        if (draft is null) return NotFound(new { message = "Trip draft not found." });

        var deadline = DateTime.UtcNow.AddHours(4);
        foreach (var item in draft.Items.Where(i => i.SupplierStatus == SupplierConfirmationStatus.EstimateOnly))
        {
            item.SupplierStatus = SupplierConfirmationStatus.Checking;
            item.SupplierReplyDeadlineUtc = deadline;
            item.UpdatedAtUtc = DateTime.UtcNow;
        }

        draft.Status = TripStatus.Checking;
        draft.UpdatedAtUtc = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync();
        return Ok(new { message = "4-hour SLA availability checks dispatched to suppliers." });
    }

    [HttpPatch("items/{itemId:guid}")]
    public async Task<IActionResult> UpdateItemPricing(
        Guid itemId,
        [FromBody] UpdatePlannerItemRequest request)
    {
        var item = await _dbContext.ItineraryItems.FindAsync(itemId);
        if (item is null) return NotFound(new { message = "Itinerary item not found." });

        if (Enum.TryParse<SupplierConfirmationStatus>(request.SupplierStatus, ignoreCase: true, out var status))
        {
            item.SupplierStatus = status;
        }

        if (request.ConfirmedPriceUsd > 0)
        {
            item.ConfirmedPriceUsd = request.ConfirmedPriceUsd;
        }

        item.UpdatedAtUtc = DateTime.UtcNow;
        await _dbContext.SaveChangesAsync();

        return Ok(new { message = "Itinerary item updated." });
    }
}