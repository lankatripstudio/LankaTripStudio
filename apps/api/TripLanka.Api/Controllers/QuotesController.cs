using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TripLanka.Application.DTOs;
using TripLanka.Domain.Entities;
using TripLanka.Domain.Enums;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class QuotesController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;

    public QuotesController(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpPost("generate/{tripDraftId:guid}")]
    public async Task<ActionResult<QuoteResponse>> GenerateQuote(Guid tripDraftId)
    {
        var draft = await _dbContext.TripDrafts
            .Include(d => d.Items)
            .ThenInclude(i => i.Listing)
            .ThenInclude(l => l!.Supplier)
            .Include(d => d.Quotes)
            .FirstOrDefaultAsync(d => d.Id == tripDraftId);

        if (draft is null)
            return NotFound(new { message = "Trip draft not found." });

        if (!draft.Items.Any())
            return BadRequest(new { message = "Add at least one itinerary item before generating a quote." });

        var subtotal = draft.Items.Sum(i => (i.ConfirmedPriceUsd ?? i.EstimatedPriceUsd) * i.Quantity);
        var taxes = Math.Round(subtotal * 0.10m, 2);
        var serviceFee = Math.Round(subtotal * 0.03m, 2);

        var disclosedCommission = Math.Round(
            draft.Items.Sum(i =>
            {
                var lineTotal = (i.ConfirmedPriceUsd ?? i.EstimatedPriceUsd) * i.Quantity;
                var rate = i.Listing?.Supplier?.CommissionRate ?? 0.12m;
                return lineTotal * rate;
            }), 2);

        var totalUsd = subtotal + taxes + serviceFee;
        var anyDepositEligible = draft.Items.Any(i => i.Listing?.AllowsDeposit == true);
        decimal? eligibleDeposit = anyDepositEligible ? Math.Round(totalUsd * 0.25m, 2) : null;

        var nextVersion = draft.Quotes.Any() ? draft.Quotes.Max(q => q.Version) + 1 : 1;

        var quote = new Quote
        {
            Id = Guid.NewGuid(),
            TripDraftId = draft.Id,
            Version = nextVersion,
            ItemsSubtotalUsd = subtotal,
            TaxesUsd = taxes,
            ServiceFeeUsd = serviceFee,
            PlatformCommissionDisclosedUsd = disclosedCommission,
            TotalUsd = totalUsd,
            EligibleDepositUsd = eligibleDeposit,
            ExpiresAtUtc = DateTime.UtcNow.AddHours(24),
            IsAccepted = false
        };

        if (!await _dbContext.Bookings.AnyAsync(b => b.TripDraftId == draft.Id))
            draft.Status = TripStatus.ReadyToBook;
        draft.UpdatedAtUtc = DateTime.UtcNow;

        _dbContext.Quotes.Add(quote);
        await _dbContext.SaveChangesAsync();

        return Ok(new QuoteResponse(
            quote.Id,
            quote.TripDraftId,
            draft.ReferenceCode,
            quote.Version,
            quote.ItemsSubtotalUsd,
            quote.TaxesUsd,
            quote.ServiceFeeUsd,
            quote.PlatformCommissionDisclosedUsd,
            quote.TotalUsd,
            quote.EligibleDepositUsd,
            quote.ExpiresAtUtc,
            quote.IsAccepted
        ));
    }

    [HttpGet("by-draft/{tripDraftId:guid}")]
    public async Task<ActionResult<QuoteResponse>> GetLatestQuote(Guid tripDraftId)
    {
        var quote = await _dbContext.Quotes
            .Include(q => q.TripDraft)
            .Where(q => q.TripDraftId == tripDraftId)
            .OrderByDescending(q => q.Version)
            .FirstOrDefaultAsync();

        if (quote is null)
            return NotFound(new { message = "No quote generated for this draft yet." });

        return Ok(new QuoteResponse(
            quote.Id,
            quote.TripDraftId,
            quote.TripDraft.ReferenceCode,
            quote.Version,
            quote.ItemsSubtotalUsd,
            quote.TaxesUsd,
            quote.ServiceFeeUsd,
            quote.PlatformCommissionDisclosedUsd,
            quote.TotalUsd,
            quote.EligibleDepositUsd,
            quote.ExpiresAtUtc,
            quote.IsAccepted
        ));
    }
}
