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

    public CatalogController(ApplicationDbContext dbContext) => _dbContext = dbContext;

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
