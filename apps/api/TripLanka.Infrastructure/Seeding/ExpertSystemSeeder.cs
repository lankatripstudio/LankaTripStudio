using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TripLanka.Domain.Entities;
using TripLanka.Domain.Enums;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Infrastructure.Seeding;

public static class ExpertSystemSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        var cities = new[]
        {
                MakeCity("Galle", "Southern Province", 6.0535, 80.2210,
                    "Fort streets, beaches and coastal excursions.", "/images/galle.jpg",
                    ("Kayaking", "Beach and water", 2.0, 30m), ("Jungle Beach", "Beach and water", 3.0, 10m),
                    ("Unawatuna Beach", "Beach and water", 3.0, 0m), ("Hikkaduwa Reef", "Beach and water", 4.0, 35m)),
                MakeCity("Kandy", "Central Province", 7.2906, 80.6337,
                    "Hill country heritage and gardens.", "/images/kandy.jpg",
                    ("Temple of the Tooth", "Culture and heritage", 2.0, 15m),
                    ("Royal Botanic Gardens", "Nature", 3.0, 12m), ("Cultural Dance", "Culture and heritage", 1.5, 20m)),
                MakeCity("Ella", "Uva Province", 6.8667, 81.0466,
                    "Scenic trails, waterfalls and tea country.", "/images/ella.jpg",
                    ("Nine Arches Bridge", "Nature", 2.0, 0m),
                    ("Little Adam's Peak", "Adventure", 2.5, 0m), ("Ravana Falls", "Nature", 1.5, 0m)),
                MakeCity("Sigiriya", "Central Province", 7.9570, 80.7603,
                    "Ancient rock fortress and wildlife country.", "/images/sigiriya.jpg",
                    ("Lion Rock Fortress", "Culture and heritage", 3.0, 36m),
                    ("Pidurangala Hike", "Adventure", 2.5, 10m), ("Minneriya Safari", "Nature", 4.0, 75m)),
                MakeCity("Colombo", "Western Province", 6.9271, 79.8612,
                    "The capital's markets, coastline and landmarks.", "/images/colombo.jpg",
                    ("Galle Face Walk", "Culture and heritage", 1.5, 0m),
                    ("Pettah Market Tour", "Food and dining", 2.5, 25m), ("Lotus Tower", "Culture and heritage", 2.0, 20m)),
                MakeCity("Yala", "Southern Province", 6.3698, 81.5046,
                    "Premier leopard and wildlife wilderness.", "/images/yala.jpg",
                    ("Yala Leopard Safari", "Nature", 4.0, 65m),
                    ("Sithulpawwa Rock Hermitage", "Culture and heritage", 2.0, 0m)),
                MakeCity("Nuwara Eliya", "Central Province", 6.9497, 80.7891,
                    "Highland tea estates and cool mountain climate.", "/images/nuwara_eliya.jpg",
                    ("Pedro Tea Estate Tour", "Food and dining", 2.0, 10m),
                    ("Gregory Lake Boating", "Adventure", 2.0, 15m),
                    ("Horton Plains Hike", "Adventure", 4.5, 35m)),
                MakeCity("Mirissa", "Southern Province", 5.9483, 80.4716,
                    "Surf bay, ocean whales and palm viewpoints.", "/images/mirissa.webp",
                    ("Blue Whale Watching", "Nature", 4.5, 50m),
                    ("Weligama Surf Lessons", "Beach and water", 2.5, 25m),
                    ("Coconut Tree Hill", "Nature", 1.5, 0m)),
                MakeCity("Kitulgala", "Sabaragamuwa Province", 6.9934, 80.4131,
                    "Jungle river rapids and rainforest trekking.", "/images/sigiriya.jpg",
                    ("Kelani River Whitewater Rafting", "Adventure", 3.0, 40m),
                    ("Belilena Cave", "Culture and heritage", 2.0, 5m))
        };
        var existingCityNames = await db.Cities.Select(city => city.Name).ToListAsync();
        db.Cities.AddRange(cities.Where(city => !existingCityNames.Contains(city.Name, StringComparer.OrdinalIgnoreCase)));

        var agencyOwnerIds = db.UserRoles.Join(db.Roles, userRole => userRole.RoleId, role => role.Id,
            (userRole, role) => new { userRole.UserId, role.Name })
            .Where(entry => entry.Name == "Agency").Select(entry => entry.UserId);
        var verifiedAgency = await db.Suppliers.AsNoTracking()
            .Where(s => s.VerificationStatus == VerificationStatus.Verified &&
                (agencyOwnerIds.Contains(s.OwnerUserId) || s.BusinessName.ToLower().Contains("travel agency") ||
                 s.BusinessName.ToLower().Contains("tours")))
            .OrderBy(s => s.BusinessName).FirstOrDefaultAsync();
        var verifiedSupplier = await db.Suppliers.AsNoTracking()
            .Where(s => s.VerificationStatus == VerificationStatus.Verified)
            .OrderBy(s => s.BusinessName).FirstOrDefaultAsync();
        var supplier = verifiedAgency ?? await db.Suppliers.AsNoTracking()
            .OrderBy(s => s.BusinessName).FirstOrDefaultAsync();

        if (supplier is not null && !await db.AgencyPackages.AnyAsync(package => package.SupplierId == supplier.Id))
        {
            db.AgencyPackages.AddRange(
                new AgencyPackage { SupplierId = supplier.Id, Title = "Culture and Hill Country", DurationNights = 9,
                    DestinationsCsv = "Sigiriya, Kandy, Ella", PriceFromUsd = 990m,
                    HighlightsJson = JsonSerializer.Serialize(new[] { "Lion Rock", "Temple of the Tooth", "Nine Arches Bridge" }) },
                new AgencyPackage { SupplierId = supplier.Id, Title = "City and Southern Coast", DurationNights = 6,
                    DestinationsCsv = "Colombo, Galle", PriceFromUsd = 670m,
                    HighlightsJson = JsonSerializer.Serialize(new[] { "Pettah Market", "Galle Fort", "Unawatuna Beach" }) });
        }

        if (verifiedSupplier is not null && !await db.Listings.AnyAsync(l => l.IsPublished && l.Category == ListingCategory.Stay && l.StarRating == 3))
        {
            db.Listings.Add(new Listing
            {
                SupplierId = verifiedSupplier.Id, Title = "Ella Hillside Comfort Stay", Description = "A comfortable hill country stay near Ella's scenic trails.",
                Category = ListingCategory.Stay, Destination = "Ella", StarRating = 3, BasePriceUsd = 78m,
                PricingUnit = "night", RequiresManualCheck = true, AllowsDeposit = false,
                CancellationPolicyText = "Free cancellation up to 3 days before arrival.",
                FreeCancellationDaysBefore = 3, ImageUrl = "/images/ella.jpg", IsPublished = true
            });
        }

        await db.SaveChangesAsync();
    }

    private static City MakeCity(string name, string province, double lat, double lng,
        string description, string imageUrl, params (string Name, string Category, double Hours, decimal Price)[] activities)
    {
        var city = new City { Name = name, Province = province, Latitude = lat, Longitude = lng,
            Description = description, ImageUrl = imageUrl };
        foreach (var activity in activities)
            city.Activities.Add(new CityActivity { Name = activity.Name, Category = activity.Category,
                DurationHours = activity.Hours, EstimatedPriceUsd = activity.Price,
                Description = $"Explore {activity.Name} near {name}." });
        return city;
    }
}
