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
        [FromQuery] string? q,
        [FromQuery] int? starRating,
        [FromQuery] decimal? minPriceUsd,
        [FromQuery] decimal? maxPriceUsd,
        [FromQuery] bool? allowsDeposit,
        [FromQuery] string? cancellationPolicy)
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
            !category.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            var requestedCategory = category.Equals("Stays", StringComparison.OrdinalIgnoreCase) ||
                category.Equals("Hotels", StringComparison.OrdinalIgnoreCase) ? "Stay" : category;
            if (!Enum.TryParse<ListingCategory>(requestedCategory, ignoreCase: true, out var parsedCategory) ||
                !Enum.IsDefined(parsedCategory))
                return BadRequest(new { message = "Unknown listing category." });
            query = query.Where(l => l.Category == parsedCategory);
        }

        if (starRating.HasValue) query = query.Where(l => l.StarRating == starRating.Value);
        if (minPriceUsd.HasValue) query = query.Where(l => l.BasePriceUsd >= minPriceUsd.Value);
        if (maxPriceUsd.HasValue) query = query.Where(l => l.BasePriceUsd <= maxPriceUsd.Value);
        if (allowsDeposit.HasValue) query = query.Where(l => l.AllowsDeposit == allowsDeposit.Value);
        if (!string.IsNullOrWhiteSpace(cancellationPolicy))
        {
            var policy = cancellationPolicy.Trim().ToLower();
            query = query.Where(l => l.CancellationPolicyText.ToLower().Contains(policy));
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
                l.FreeCancellationDaysBefore,
                l.Supplier != null ? l.Supplier.BusinessName : "Lanka Trip Studio Partner",
                l.Supplier != null && l.Supplier.VerificationStatus == VerificationStatus.Verified,
                l.RequiresManualCheck,
                l.ImageUrl,
                l.VehicleType,
                l.VehicleCapacity,
                l.DriverName,
                l.DriverStatus
            ))
            .ToListAsync();

        return Ok(items);
    }
}
