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
[Route("api/partner/supplier")]
[Authorize(Roles = "Supplier,Admin")]
public class SupplierPortalController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;

    public SupplierPortalController(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    private Guid GetCurrentUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.TryParse(raw, out var id) ? id : Guid.Empty;
    }

    [HttpGet("profile")]
    public async Task<ActionResult<SupplierProfileResponse>> GetMyProfile()
    {
        var userId = GetCurrentUserId();
        var supplier = await _dbContext.Suppliers
            .FirstOrDefaultAsync(s => s.OwnerUserId == userId);

        if (supplier is null)
            return NotFound(new { message = "Supplier profile not configured yet." });

        return Ok(MapProfile(supplier));
    }

    [HttpPost("profile")]
    public async Task<ActionResult<SupplierProfileResponse>> UpsertMyProfile(
        [FromBody] UpsertSupplierProfileRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty) return Unauthorized();

        var category = Enum.TryParse<ListingCategory>(request.PrimaryCategory, ignoreCase: true, out var parsedCat)
            ? parsedCat
            : ListingCategory.Activity;

        var supplier = await _dbContext.Suppliers
            .FirstOrDefaultAsync(s => s.OwnerUserId == userId);

        if (supplier is null)
        {
            supplier = new Supplier
            {
                Id = Guid.NewGuid(),
                SupplierCode = $"S-{Random.Shared.Next(1000, 9999)}",
                OwnerUserId = userId,
                BusinessName = request.BusinessName.Trim(),
                PrimaryCategory = category,
                CityDistrict = request.CityDistrict.Trim(),
                ContactEmail = request.ContactEmail.Trim(),
                ContactPhone = request.ContactPhone.Trim(),
                SltdaLicenseNumber = request.SltdaLicenseNumber?.Trim(),
                LicenseExpiryDate = request.LicenseExpiryDate,
                BankAccountMasked = request.BankAccountMasked?.Trim(),
                VerificationStatus = VerificationStatus.InReview,
                CommissionRate = category == ListingCategory.Stay ? 0.12m : 0.15m
            };
            _dbContext.Suppliers.Add(supplier);
        }
        else
        {
            supplier.BusinessName = request.BusinessName.Trim();
            supplier.PrimaryCategory = category;
            supplier.CityDistrict = request.CityDistrict.Trim();
            supplier.ContactEmail = request.ContactEmail.Trim();
            supplier.ContactPhone = request.ContactPhone.Trim();
            supplier.SltdaLicenseNumber = request.SltdaLicenseNumber?.Trim();
            supplier.LicenseExpiryDate = request.LicenseExpiryDate;
            supplier.BankAccountMasked = request.BankAccountMasked?.Trim();
            supplier.UpdatedAtUtc = DateTime.UtcNow;
        }

        await _dbContext.SaveChangesAsync();
        return Ok(MapProfile(supplier));
    }

    [HttpGet("listings")]
    public async Task<ActionResult<IEnumerable<PartnerListingDto>>> GetMyListings()
    {
        var userId = GetCurrentUserId();
        var supplier = await _dbContext.Suppliers
            .Include(s => s.Listings)
            .FirstOrDefaultAsync(s => s.OwnerUserId == userId);

        if (supplier is null)
            return Ok(Array.Empty<PartnerListingDto>());

        var list = supplier.Listings
            .OrderByDescending(l => l.CreatedAtUtc)
            .Select(l => new PartnerListingDto(
                l.Id,
                l.Title,
                l.Description,
                l.Category.ToString(),
                l.Destination,
                l.StarRating,
                l.BasePriceUsd,
                l.PricingUnit,
                l.RequiresManualCheck,
                l.AllowsDeposit,
                l.CancellationPolicyText,
                l.FreeCancellationDaysBefore,
                l.IsPublished,
                l.ImageUrl,
                l.VehicleType,
                l.VehicleCapacity,
                l.DriverName,
                l.DriverStatus
            ))
            .ToList();

        return Ok(list);
    }

    [HttpPost("listings")]
    public async Task<ActionResult<PartnerListingDto>> CreateListing(
        [FromBody] CreatePartnerListingRequest request)
    {
        var userId = GetCurrentUserId();
        var supplier = await _dbContext.Suppliers
            .FirstOrDefaultAsync(s => s.OwnerUserId == userId);

        if (supplier is null)
            return BadRequest(new { message = "Complete your supplier profile before adding listings." });

        if (!IsSupportedImageUrl(request.ImageUrl))
            return BadRequest(new { message = "ImageUrl is required. Upload a photo or provide a valid HTTPS or local image URL." });

        if (!Enum.TryParse<ListingCategory>(request.Category, true, out var category) || !Enum.IsDefined(category))
            return BadRequest(new { message = "Choose a valid supplier category." });
        var validationError = ValidateBusinessCriteria(request, supplier, category);
        if (validationError is not null) return BadRequest(new { message = validationError });

        var listing = new Listing
        {
            Id = Guid.NewGuid(),
            SupplierId = supplier.Id,
            ImageUrl = request.ImageUrl.Trim(),
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Category = category,
            Destination = request.Destination.Trim(),
            StarRating = request.StarRating,
            BasePriceUsd = request.BasePriceUsd,
            PricingUnit = string.IsNullOrWhiteSpace(request.PricingUnit) ? "person" : request.PricingUnit.Trim(),
            RequiresManualCheck = request.RequiresManualCheck,
            AllowsDeposit = request.AllowsDeposit,
            CancellationPolicyText = request.CancellationPolicyText.Trim(),
            FreeCancellationDaysBefore = request.FreeCancellationDaysBefore,
            VehicleType = IsTransport(category) ? request.VehicleType?.Trim() ?? "" : "",
            VehicleCapacity = IsTransport(category) ? request.VehicleCapacity : null,
            DriverName = IsTransport(category) ? request.DriverName?.Trim() ?? "" : "",
            DriverStatus = IsTransport(category) ? (string.IsNullOrWhiteSpace(request.DriverStatus) ? "Pending assignment" : request.DriverStatus.Trim()) : "",
            IsPublished = true
        };

        _dbContext.Listings.Add(listing);
        await _dbContext.SaveChangesAsync();

        return Ok(new PartnerListingDto(
            listing.Id,
            listing.Title,
            listing.Description,
            listing.Category.ToString(),
            listing.Destination,
            listing.StarRating,
            listing.BasePriceUsd,
            listing.PricingUnit,
            listing.RequiresManualCheck,
            listing.AllowsDeposit,
            listing.CancellationPolicyText,
            listing.FreeCancellationDaysBefore,
            listing.IsPublished,
            listing.ImageUrl,
            listing.VehicleType,
            listing.VehicleCapacity,
            listing.DriverName,
            listing.DriverStatus
        ));
    }

    [HttpPut("listings/{listingId:guid}")]
    public async Task<ActionResult<PartnerListingDto>> UpdateListing(
        Guid listingId, [FromBody] CreatePartnerListingRequest request)
    {
        var userId = GetCurrentUserId();
        var listing = await _dbContext.Listings
            .Include(l => l.Supplier)
            .FirstOrDefaultAsync(l => l.Id == listingId && l.Supplier.OwnerUserId == userId);
        if (listing is null) return NotFound();

        if (!IsSupportedImageUrl(request.ImageUrl))
            return BadRequest(new { message = "ImageUrl is required. Upload a photo or provide a valid HTTPS or local image URL." });
        if (!Enum.TryParse<ListingCategory>(request.Category, true, out var category) || !Enum.IsDefined(category))
            return BadRequest(new { message = "Unknown listing category." });
        var validationError = ValidateBusinessCriteria(request, listing.Supplier, category);
        if (validationError is not null) return BadRequest(new { message = validationError });

        listing.Title = request.Title.Trim();
        listing.Description = request.Description.Trim();
        listing.Category = category;
        listing.Destination = request.Destination.Trim();
        listing.StarRating = request.StarRating;
        listing.BasePriceUsd = request.BasePriceUsd;
        listing.PricingUnit = string.IsNullOrWhiteSpace(request.PricingUnit) ? "person" : request.PricingUnit.Trim();
        listing.RequiresManualCheck = request.RequiresManualCheck;
        listing.AllowsDeposit = request.AllowsDeposit;
        listing.CancellationPolicyText = request.CancellationPolicyText.Trim();
        listing.FreeCancellationDaysBefore = request.FreeCancellationDaysBefore;
        listing.ImageUrl = request.ImageUrl.Trim();
        listing.VehicleType = IsTransport(category) ? request.VehicleType?.Trim() ?? "" : "";
        listing.VehicleCapacity = IsTransport(category) ? request.VehicleCapacity : null;
        listing.DriverName = IsTransport(category) ? request.DriverName?.Trim() ?? "" : "";
        listing.DriverStatus = IsTransport(category) ? (string.IsNullOrWhiteSpace(request.DriverStatus) ? "Pending assignment" : request.DriverStatus.Trim()) : "";
        await _dbContext.SaveChangesAsync();

        return Ok(new PartnerListingDto(
            listing.Id, listing.Title, listing.Description, listing.Category.ToString(),
            listing.Destination, listing.StarRating, listing.BasePriceUsd, listing.PricingUnit,
            listing.RequiresManualCheck, listing.AllowsDeposit, listing.CancellationPolicyText,
            listing.FreeCancellationDaysBefore, listing.IsPublished, listing.ImageUrl,
            listing.VehicleType, listing.VehicleCapacity, listing.DriverName, listing.DriverStatus));
    }

    [HttpGet("availability-requests")]
    public async Task<ActionResult<IEnumerable<SupplierAvailabilityRequestDto>>> GetAvailabilityRequests()
    {
        var userId = GetCurrentUserId();
        var supplier = await _dbContext.Suppliers
            .FirstOrDefaultAsync(s => s.OwnerUserId == userId);

        var query = _dbContext.ItineraryItems
            .Include(i => i.Listing)
            .Include(i => i.TripDraft)
            .AsQueryable();

        // If supplier has a profile, show items belonging to their listings (plus any unassigned demo items if Admin)
        if (supplier is not null && !User.IsInRole("Admin"))
        {
            query = query.Where(i => i.Listing != null && i.Listing.SupplierId == supplier.Id);
        }

        var items = await query
            .OrderByDescending(i => i.CreatedAtUtc)
            .Select(i => new SupplierAvailabilityRequestDto(
                i.Id,
                i.TripDraft.ReferenceCode,
                i.TripDraft.LeadFullName,
                i.Listing != null ? i.Listing.Title : i.CustomTitle,
                i.Listing != null ? i.Listing.Destination : "Sri Lanka",
                i.ServiceDate,
                i.Quantity,
                i.EstimatedPriceUsd,
                i.ConfirmedPriceUsd,
                i.SupplierStatus.ToString(),
                i.SupplierReplyDeadlineUtc
            ))
            .ToListAsync();

        return Ok(items);
    }

    [HttpPost("availability-requests/{itemId:guid}/respond")]
    public async Task<IActionResult> RespondToAvailability(
        Guid itemId,
        [FromBody] RespondAvailabilityRequest request)
    {
        var item = await _dbContext.ItineraryItems
            .Include(i => i.TripDraft)
            .FirstOrDefaultAsync(i => i.Id == itemId);

        if (item is null)
            return NotFound(new { message = "Itinerary item not found." });

        if (!Enum.TryParse<SupplierConfirmationStatus>(request.Decision, ignoreCase: true, out var status))
            return BadRequest(new { message = "Invalid decision. Use Confirmed, Declined, or NeedsReplacement." });

        item.SupplierStatus = status;
        if (request.ConfirmedPriceUsd.HasValue && request.ConfirmedPriceUsd.Value > 0)
        {
            item.ConfirmedPriceUsd = request.ConfirmedPriceUsd.Value;
        }
        else if (status == SupplierConfirmationStatus.Confirmed && !item.ConfirmedPriceUsd.HasValue)
        {
            item.ConfirmedPriceUsd = item.EstimatedPriceUsd;
        }

        item.UpdatedAtUtc = DateTime.UtcNow;

        _dbContext.AuditLogs.Add(new AuditLog
        {
            ActorUserId = GetCurrentUserId().ToString(),
            ActorRole = User.FindFirstValue(ClaimTypes.Role) ?? "Supplier",
            Action = $"SupplierAvailability_{status}",
            EntityName = nameof(ItineraryItem),
            EntityId = item.Id.ToString(),
            AfterJson = $"{{\"status\":\"{status}\",\"confirmedPriceUsd\":{item.ConfirmedPriceUsd ?? 0}}}",
            Source = "Partner portal"
        });

        await _dbContext.SaveChangesAsync();
        return Ok(new { message = $"Item updated to {status}." });
    }

    private static bool IsSupportedImageUrl(string? value)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Length > 2048)
            return false;

        if (value.StartsWith("/images/", StringComparison.Ordinal))
            return !value.Contains("..", StringComparison.Ordinal);

        if (value.StartsWith("/uploads/", StringComparison.Ordinal))
            return !value.Contains("..", StringComparison.Ordinal);

        return Uri.TryCreate(value, UriKind.Absolute, out var uri) &&
            uri.Scheme == Uri.UriSchemeHttps;
    }

    private static bool IsTransport(ListingCategory category) =>
        category is ListingCategory.CarRental or ListingCategory.LocalTransport;

    private static string? ValidateBusinessCriteria(CreatePartnerListingRequest request, Supplier supplier,
        ListingCategory category)
    {
        if (supplier.VerificationStatus != VerificationStatus.Verified ||
            string.IsNullOrWhiteSpace(supplier.SltdaLicenseNumber) ||
            supplier.LicenseExpiryDate is null || supplier.LicenseExpiryDate < DateOnly.FromDateTime(DateTime.UtcNow))
            return "A verified supplier profile with a current SLTDA licence is required before publishing.";
        if (string.IsNullOrWhiteSpace(request.Title) || string.IsNullOrWhiteSpace(request.Destination) || request.BasePriceUsd <= 0)
            return "Title, destination, and a positive price are required.";
        if (string.IsNullOrWhiteSpace(request.Description) || request.Description.Length > 2000)
            return "Description is required and must be 2000 characters or fewer.";
        if (category == ListingCategory.Stay && request.StarRating is not (3 or 5))
            return "Hotel listings must select the 3-star or 5-star tier.";
        if (string.IsNullOrWhiteSpace(request.CancellationPolicyText) ||
            request.FreeCancellationDaysBefore is null or < 0 or > 365)
            return "A cancellation policy and valid free-cancellation days are required.";
        if (IsTransport(category) && (string.IsNullOrWhiteSpace(request.VehicleType) || request.VehicleCapacity is null or < 1))
            return "Transport listings need a vehicle type and capacity.";
        return null;
    }

    private static SupplierProfileResponse MapProfile(Supplier s) => new(
        s.Id,
        s.SupplierCode,
        s.OwnerUserId,
        s.BusinessName,
        s.PrimaryCategory.ToString(),
        s.CityDistrict,
        s.ContactEmail,
        s.ContactPhone,
        s.SltdaLicenseNumber,
        s.LicenseExpiryDate,
        s.VerificationStatus.ToString(),
        s.CommissionRate,
        s.BankAccountMasked
    );
}
