using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TripLanka.Domain.Entities;
using TripLanka.Domain.Enums;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Infrastructure.Seeding;

public static class CatalogSeeder
{
    public static async Task SeedCatalogAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        if (await db.Listings.AnyAsync())
        {
            return;
        }

        var supplier = new Supplier
        {
            Id = Guid.NewGuid(),
            SupplierCode = "S-0101",
            OwnerUserId = Guid.Empty,
            BusinessName = "Ceylon Heritage Journeys (Pvt) Ltd",
            PrimaryCategory = ListingCategory.Activity,
            CityDistrict = "Colombo",
            ContactEmail = "operations@ceylonheritage.lk",
            ContactPhone = "+94 11 234 5678",
            SltdaLicenseNumber = "SLTDA/TA/2026/0841",
            LicenseExpiryDate = new DateOnly(2027, 12, 31),
            VerificationStatus = VerificationStatus.Verified,
            CommissionRate = 0.12m
        };

        db.Suppliers.Add(supplier);

        var listings = new List<Listing>
        {
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                ImageUrl = "/images/sigiriya.jpg",
                Title = "Sigiriya Lion Rock Sunrise Guided Ascent",
                Category = ListingCategory.Activity,
                Destination = "Sigiriya",
                StarRating = 5,
                BasePriceUsd = 65.00m,
                PricingUnit = "person",
                RequiresManualCheck = false,
                AllowsDeposit = true,
                CancellationPolicyText = "Free cancellation up to 48 hours before tour start.",
                FreeCancellationDaysBefore = 2,
                IsPublished = true
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                ImageUrl = "/images/ella.jpg",
                Title = "Nine Arches & Pekoe Trail Tea Estate Walk",
                Category = ListingCategory.Activity,
                Destination = "Ella",
                StarRating = 5,
                BasePriceUsd = 45.00m,
                PricingUnit = "person",
                RequiresManualCheck = false,
                AllowsDeposit = false,
                CancellationPolicyText = "Free cancellation up to 24 hours before departure.",
                FreeCancellationDaysBefore = 1,
                IsPublished = true
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                ImageUrl = "/images/coast.jpg",
                Title = "Galle Fort Boutique Heritage Villa",
                Category = ListingCategory.Stay,
                Destination = "Galle",
                StarRating = 5,
                BasePriceUsd = 145.00m,
                PricingUnit = "night",
                RequiresManualCheck = true,
                AllowsDeposit = true,
                CancellationPolicyText = "Free cancellation up to 7 days prior to check-in; 25% deposit required.",
                FreeCancellationDaysBefore = 7,
                IsPublished = true
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                ImageUrl = "/images/coast.jpg",
                Title = "Yala Block 1 Private 4x4 Leopard Safari",
                Category = ListingCategory.Activity,
                Destination = "Yala",
                StarRating = 5,
                BasePriceUsd = 110.00m,
                PricingUnit = "trip",
                RequiresManualCheck = false,
                AllowsDeposit = true,
                CancellationPolicyText = "Free cancellation up to 72 hours before safari.",
                FreeCancellationDaysBefore = 3,
                IsPublished = true
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                ImageUrl = "/images/kandy.jpg",
                Title = "Kandy Temple of the Tooth & Royal Botanical Gardens",
                Category = ListingCategory.Activity,
                Destination = "Kandy",
                StarRating = 4,
                BasePriceUsd = 55.00m,
                PricingUnit = "person",
                RequiresManualCheck = false,
                AllowsDeposit = false,
                CancellationPolicyText = "Free cancellation up to 24 hours before tour.",
                FreeCancellationDaysBefore = 1,
                IsPublished = true
            },
            new()
            {
                Id = Guid.NewGuid(),
                SupplierId = supplier.Id,
                ImageUrl = "/images/coast.jpg",
                Title = "Private Chauffeur-Guide Air-Conditioned Van",
                Category = ListingCategory.CarRental,
                VehicleType = "Air-conditioned van",
                VehicleCapacity = 6,
                DriverName = "",
                DriverStatus = "Pending assignment",
                Destination = "Colombo",
                StarRating = 5,
                BasePriceUsd = 85.00m,
                PricingUnit = "night",
                RequiresManualCheck = true,
                AllowsDeposit = true,
                CancellationPolicyText = "Free cancellation up to 5 days prior to pickup.",
                FreeCancellationDaysBefore = 5,
                IsPublished = true
            }
        };

        db.Listings.AddRange(listings);
        await db.SaveChangesAsync();
    }
}
