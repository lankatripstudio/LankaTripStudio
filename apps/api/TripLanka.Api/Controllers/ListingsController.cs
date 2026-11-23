using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TripLanka.Application.DTOs;
using TripLanka.Domain.Enums;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ListingsController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;

    public ListingsController(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ListingSummaryDto>>> GetListings(
        [FromQuery] string? destination,
        [FromQuery] string? category,
        [FromQuery] string? q)
    {
        var query = _dbContext.Listings
            .Include(l => l.Supplier)
            .Where(l => l.IsPublished);

        if (!string.IsNullOrWhiteSpace(destination) && !destination.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            var destTerm = destination.Trim().ToLower();
            query = query.Where(l => l.Destination.ToLower() == destTerm);
        }

        if (!string.IsNullOrWhiteSpace(category) &&
            !category.Equals("All", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<ListingCategory>(category, ignoreCase: true, out var parsedCategory))
        {
            query = query.Where(l => l.Category == parsedCategory);
        }

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(l =>
                l.Title.ToLower().Contains(term) ||
                l.Destination.ToLower().Contains(term));
        }

        var items = await query
            .OrderBy(l => l.Destination)
            .ThenBy(l => l.Title)
            .Select(l => new ListingSummaryDto(
                l.Id,
                l.Title,
                l.Description,
                l.Destination,
                l.Category.ToString(),
                l.StarRating,
                l.BasePriceUsd,
                l.PricingUnit,
                l.AllowsDeposit,
                l.CancellationPolicyText,
                l.Supplier != null ? l.Supplier.BusinessName : "Lanka Trip Studio Partner",
                l.Supplier != null && l.Supplier.VerificationStatus == VerificationStatus.Verified,
                l.RequiresManualCheck,
                l.ImageUrl
            ))
            .ToListAsync();

        return Ok(items);
    }
}
