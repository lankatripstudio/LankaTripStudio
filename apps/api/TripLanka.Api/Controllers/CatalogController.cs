using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using TripLanka.Application.DTOs;
using TripLanka.Domain.Entities;
using TripLanka.Domain.Enums;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/catalog")]
public class CatalogController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IWebHostEnvironment _environment;

    public CatalogController(ApplicationDbContext dbContext, IWebHostEnvironment environment)
    {
        _dbContext = dbContext;
        _environment = environment;
    }

    [HttpGet("cities")]
    public async Task<ActionResult<IReadOnlyList<CityDto>>> GetCities()
    {
        var cities = await _dbContext.Cities.AsNoTracking().Include(c => c.Activities)
            .OrderBy(c => c.Name).ToListAsync();
        return Ok(cities.Select(MapCity).ToList());
    }

    [HttpGet("cities/by-activities")]
    public async Task<ActionResult<IReadOnlyList<CityDto>>> GetCitiesByActivities([FromQuery] string? activities)
    {
        var terms = (activities ?? "").Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
            .Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        if (terms.Length == 0) return BadRequest(new { message = "Choose at least one activity." });

        var cities = await _dbContext.Cities.AsNoTracking().Include(c => c.Activities).ToListAsync();
        return Ok(cities.Where(c => c.Activities.Any(a => terms.Any(term =>
                a.Name.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                a.Category.Contains(term, StringComparison.OrdinalIgnoreCase))))
            .OrderByDescending(c => c.Activities.Count(a => terms.Any(term =>
                a.Name.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                a.Category.Contains(term, StringComparison.OrdinalIgnoreCase))))
            .ThenBy(c => c.Name).Select(MapCity).ToList());
    }

    [HttpGet("agencies/{supplierId:guid}/packages")]
    public async Task<ActionResult<IReadOnlyList<AgencyPackageDto>>> GetAgencyPackages(Guid supplierId)
    {
        var supplier = await _dbContext.Suppliers.AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == supplierId && s.VerificationStatus == VerificationStatus.Verified);
        if (supplier is null) return NotFound();

        var packages = await _dbContext.AgencyPackages.AsNoTracking()
            .Where(p => p.SupplierId == supplierId && p.IsActive)
            .OrderBy(p => p.PriceFromUsd).ToListAsync();
        return Ok(packages.Select(MapPackage).ToList());
    }

    [HttpPost("upload-image")]
    [Authorize(Roles = "Supplier,Agency,Planner,Admin")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadImage(IFormFile? file, CancellationToken cancellationToken)
    {
        const long maxSize = 5 * 1024 * 1024;
        if (file is null || file.Length == 0)
            return BadRequest(new { message = "Choose an image to upload." });

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension is not (".jpg" or ".jpeg" or ".png" or ".webp"))
            return BadRequest(new { message = "Image must be a .jpg, .jpeg, .png, or .webp file." });
        if (file.Length > maxSize)
            return BadRequest(new { message = "Image must be 5 MB or smaller." });

        var header = new byte[12];
        await using (var input = file.OpenReadStream())
        {
            var bytesRead = await input.ReadAsync(header, cancellationToken);
            var valid = extension switch
            {
                ".jpg" or ".jpeg" => bytesRead >= 3 && header[0] == 0xff && header[1] == 0xd8 && header[2] == 0xff,
                ".png" => bytesRead >= 8 && header.AsSpan(0, 8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
                ".webp" => bytesRead >= 12 && header.AsSpan(0, 4).SequenceEqual("RIFF"u8) && header.AsSpan(8, 4).SequenceEqual("WEBP"u8),
                _ => false
            };
            if (!valid) return BadRequest(new { message = "The uploaded file is not a valid image of the selected type." });
        }

        var uploads = Path.Combine(_environment.ContentRootPath, "wwwroot", "uploads");
        Directory.CreateDirectory(uploads);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        await using var stream = new FileStream(Path.Combine(uploads, fileName), FileMode.CreateNew);
        await file.CopyToAsync(stream, cancellationToken);
        return Ok(new { imageUrl = $"/uploads/{fileName}" });
    }

    [HttpGet("agencies")]
    public async Task<ActionResult<IEnumerable<AgencyCatalogItem>>> GetAgencies()
    {
        var agencyOwners = _dbContext.UserRoles
            .Join(_dbContext.Roles, userRole => userRole.RoleId, role => role.Id,
                (userRole, role) => new { userRole.UserId, role.Name })
            .Where(entry => entry.Name == "Agency")
            .Select(entry => entry.UserId);

        var suppliers = await _dbContext.Suppliers.AsNoTracking()
            .Where(s => s.VerificationStatus == VerificationStatus.Verified &&
                (agencyOwners.Contains(s.OwnerUserId) ||
                 s.BusinessName.ToLower().Contains("travel agency") ||
                 s.BusinessName.ToLower().Contains("tours")))
            .OrderBy(s => s.BusinessName)
            .Select(s => new { s.Id, s.BusinessName, s.CityDistrict, s.SltdaLicenseNumber })
            .ToListAsync();

        var supplierIds = suppliers.Select(s => s.Id).ToArray();
        var packageRows = await _dbContext.AgencyPackages.AsNoTracking()
            .Where(p => supplierIds.Contains(p.SupplierId) && p.IsActive).ToListAsync();
        var agencies = suppliers.Select(s => new AgencyCatalogItem(
            s.Id,
            s.BusinessName,
            s.CityDistrict,
            s.SltdaLicenseNumber,
            true,
            $"Verified Sri Lankan travel agency based in {s.CityDistrict}.",
            packageRows.Where(p => p.SupplierId == s.Id).Select(p => new AgencyPackage(
                p.Id.ToString(), p.Title, p.DurationNights, p.DestinationsCsv, p.PriceFromUsd,
                string.Join(", ", ParseHighlights(p.HighlightsJson)))).ToList())).ToList();

        return Ok(agencies);
    }

    private static CityDto MapCity(City city) => new(city.Id, city.Name, city.Province,
        city.Latitude, city.Longitude, city.Description, city.ImageUrl,
        city.Activities.OrderBy(a => a.Name).Select(a => new CityActivityDto(a.Id, a.Name,
            a.Category, a.DurationHours, a.EstimatedPriceUsd, a.Description)).ToList());

    private static AgencyPackageDto MapPackage(TripLanka.Domain.Entities.AgencyPackage package) => new(
        package.Id, package.SupplierId, package.Title, package.DurationNights,
        package.DestinationsCsv, package.PriceFromUsd, ParseHighlights(package.HighlightsJson));

    private static IReadOnlyList<string> ParseHighlights(string json)
    {
        try { return JsonSerializer.Deserialize<List<string>>(json) ?? []; }
        catch (JsonException) { return []; }
    }
}

public record AgencyCatalogItem(Guid Id, string BusinessName, string CityDistrict,
    string? SltdaLicenseNumber, bool IsVerified, string Summary,
    IReadOnlyList<AgencyPackage> Packages);

public record AgencyPackage(string PackageId, string Title, int DurationNights,
    string DestinationsCsv, decimal PriceFromUsd, string Highlights);
