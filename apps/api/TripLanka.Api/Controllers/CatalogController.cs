using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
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

        var agencies = suppliers.Select(s => new AgencyCatalogItem(
            s.Id,
            s.BusinessName,
            s.CityDistrict,
            s.SltdaLicenseNumber,
            true,
            $"Verified Sri Lankan travel agency based in {s.CityDistrict}.",
            new[]
            {
                new AgencyPackage($"{s.Id}-heritage", "Culture and Hill Country", 5,
                    "Sigiriya, Kandy, Ella", 640m,
                    "Ancient heritage, tea country and scenic rail travel"),
                new AgencyPackage($"{s.Id}-coast", "Southern Coast Escape", 4,
                    "Galle, Mirissa, Yala", 520m,
                    "Fort streets, ocean views and wildlife")
            })).ToList();

        return Ok(agencies);
    }
}

public record AgencyCatalogItem(Guid Id, string BusinessName, string CityDistrict,
    string? SltdaLicenseNumber, bool IsVerified, string Summary,
    IReadOnlyList<AgencyPackage> Packages);

public record AgencyPackage(string PackageId, string Title, int DurationNights,
    string DestinationsCsv, decimal PriceFromUsd, string Highlights);
