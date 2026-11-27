using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TripLanka.Application.DTOs;
using TripLanka.Domain.Entities;
using TripLanka.Domain.Enums;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/trip-drafts")]
public class TripDraftsController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;

    public TripDraftsController(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpPost]
    public async Task<ActionResult<TripDraftResponse>> CreateDraft([FromBody] CreateTripDraftRequest request)
    {
        Guid? userId = null;
        var claimId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (Guid.TryParse(claimId, out var parsedUserId))
        {
            userId = parsedUserId;
        }

        var bookingPath = Enum.TryParse<BookingPath>(request.SelectedPath, ignoreCase: true, out var parsedPath)
            ? parsedPath
            : BookingPath.SelfService;

        var referenceCode = $"TL-{Random.Shared.Next(10000, 99999)}";

        var draft = new TripDraft
        {
            Id = Guid.NewGuid(),
            ReferenceCode = referenceCode,
            TravelerUserId = userId,
            LeadFullName = request.LeadFullName.Trim(),
            LeadEmail = request.LeadEmail.Trim(),
            LeadPhone = request.LeadPhone.Trim(),
            LeadCountry = request.LeadCountry.Trim(),
            DestinationsCsv = request.DestinationsCsv.Trim(),
            StartDate = request.StartDate,
            Nights = Math.Max(1, request.Nights),
            DatesFlexible = request.DatesFlexible,
            Adults = Math.Max(1, request.Adults),
            Children = Math.Max(0, request.Children),
            Pace = string.IsNullOrWhiteSpace(request.Pace) ? "Balanced" : request.Pace.Trim(),
            InterestsJson = string.IsNullOrWhiteSpace(request.InterestsJson) ? "[]" : request.InterestsJson,
            SpecialRequests = request.SpecialRequests?.Trim(),
            SelectedPath = bookingPath,
            Status = TripStatus.Draft
        };

        _dbContext.TripDrafts.Add(draft);
        await _dbContext.SaveChangesAsync();

        return CreatedAtAction(nameof(GetDraft), new { id = draft.Id }, await BuildDraftResponseAsync(draft.Id));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TripDraftResponse>> GetDraft(Guid id)
    {
        var response = await BuildDraftResponseAsync(id);
        if (response is null) return NotFound(new { message = "Trip draft not found." });
        return Ok(response);
    }

    [HttpPost("{id:guid}/items")]
    public async Task<ActionResult<TripDraftResponse>> AddItem(Guid id, [FromBody] AddItineraryItemRequest request)
    {
        var draft = await _dbContext.TripDrafts
            .Include(d => d.Items)
            .FirstOrDefaultAsync(d => d.Id == id);

        if (draft is null) return NotFound(new { message = "Trip draft not found." });

        var listing = await _dbContext.Listings.FindAsync(request.ListingId);
        if (listing is null) return BadRequest(new { message = "Selected listing does not exist." });

        var dayNum = Math.Max(1, request.DayNumber);
        var baseDate = draft.StartDate ?? DateOnly.FromDateTime(DateTime.UtcNow.AddDays(14));
        var serviceDate = request.ServiceDate ?? baseDate.AddDays(dayNum - 1);
        var nextSortOrder = draft.Items.Count(i => i.DayNumber == dayNum) + 1;

        var item = new ItineraryItem
        {
            Id = Guid.NewGuid(),
            TripDraftId = draft.Id,
            ListingId = listing.Id,
            DayNumber = dayNum,
            SortOrder = nextSortOrder,
            ServiceDate = serviceDate,
            CustomTitle = listing.Title,
            Category = listing.Category,
            Quantity = Math.Max(1, request.Quantity),
            EstimatedPriceUsd = listing.BasePriceUsd,
            SupplierStatus = listing.RequiresManualCheck
                ? SupplierConfirmationStatus.EstimateOnly : SupplierConfirmationStatus.Confirmed,
            SupplierReplyDeadlineUtc = listing.RequiresManualCheck ? DateTime.UtcNow.AddHours(4) : null,
            PolicySnapshot = listing.CancellationPolicyText
        };

        draft.UpdatedAtUtc = DateTime.UtcNow;
        _dbContext.ItineraryItems.Add(item);
        await _dbContext.SaveChangesAsync();

        return Ok(await BuildDraftResponseAsync(draft.Id));
    }

    [HttpDelete("{id:guid}/items/{itemId:guid}")]
    public async Task<ActionResult<TripDraftResponse>> RemoveItem(Guid id, Guid itemId)
    {
        var item = await _dbContext.ItineraryItems
            .FirstOrDefaultAsync(i => i.Id == itemId && i.TripDraftId == id);

        if (item is null) return NotFound(new { message = "Itinerary item not found." });

        if (await _dbContext.Vouchers.AnyAsync(v => v.ItineraryItemId == itemId))
            return Conflict(new { message = "This item is already paid. Contact support to request a cancellation under its policy." });

        var booking = await _dbContext.Bookings.FirstOrDefaultAsync(b => b.TripDraftId == id);
        if (booking is not null)
        {
            var remainingItems = await _dbContext.ItineraryItems.Where(i => i.TripDraftId == id && i.Id != itemId).ToListAsync();
            var subtotal = remainingItems.Sum(i => (i.ConfirmedPriceUsd ?? i.EstimatedPriceUsd) * i.Quantity);
            var newTotal = subtotal + Math.Round(subtotal * 0.10m, 2) + Math.Round(subtotal * 0.03m, 2);
            if (booking.PaidAmountUsd > newTotal)
                return Conflict(new { message = "Removing this item would make the paid amount exceed the revised total. Contact support." });
            booking.TotalAmountUsd = newTotal;
            booking.PaymentStatus = booking.PaidAmountUsd >= newTotal ? PaymentStatus.PaidInFull : PaymentStatus.PartiallyPaid;
        }

        _dbContext.ItineraryItems.Remove(item);
        await _dbContext.SaveChangesAsync();

        return Ok(await BuildDraftResponseAsync(id));
    }

    private async Task<TripDraftResponse?> BuildDraftResponseAsync(Guid draftId)
    {
        var draft = await _dbContext.TripDrafts
            .Include(d => d.Items)
            .ThenInclude(i => i.Listing)
            .FirstOrDefaultAsync(d => d.Id == draftId);

        if (draft is null) return null;

        var items = draft.Items
            .OrderBy(i => i.DayNumber)
            .ThenBy(i => i.SortOrder)
            .Select(i =>
            {
                var unitPrice = i.ConfirmedPriceUsd ?? i.EstimatedPriceUsd;
                return new ItineraryItemDto(
                    i.Id,
                    i.ListingId,
                    i.Listing?.Title ?? i.CustomTitle,
                    i.Listing?.Destination ?? "Sri Lanka",
                    i.Category.ToString(),
                    i.DayNumber,
                    i.SortOrder,
                    i.ServiceDate,
                    i.Quantity,
                    unitPrice,
                    unitPrice * i.Quantity,
                    i.SupplierStatus.ToString(),
                    i.PolicySnapshot
                );
            })
            .ToList();

        var total = items.Sum(i => i.LineTotalUsd);

        return new TripDraftResponse(
            draft.Id,
            draft.ReferenceCode,
            draft.TravelerUserId,
            draft.LeadFullName,
            draft.LeadEmail,
            draft.LeadPhone,
            draft.LeadCountry,
            draft.DestinationsCsv,
            draft.StartDate,
            draft.Nights,
            draft.DatesFlexible,
            draft.Adults,
            draft.Children,
            draft.Pace,
            draft.SelectedPath.ToString(),
            draft.Status.ToString(),
            total,
            items,
            draft.InterestsJson,
            draft.SpecialRequests,
            draft.AssignedStaffOrAgencyId,
            draft.AgencyHotelCheckAssistanceRequested,
            draft.AgencyInquirySubmittedAtUtc
        );
    }
}
