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

        // 1. Seed Cities and Linked Places/Attractions
        if (!await db.Cities.AnyAsync())
        {
            var cities = new[]
            {
                MakeCity("Galle", "Southern Province", 6.0535, 80.2210,
                    "Fort streets, beaches and coastal excursions.", "/images/galle.jpg",
                    ("Beauty of Galle Fort & Lighthouse", "Cultural & Heritage", 2.5, 0m),
                    ("Mirissa Blue Whale Watching Cruise", "Wildlife & Safari", 4.5, 50m),
                    ("Unawatuna Beach & Coral Reef", "Beaches & Relaxation", 3.0, 0m),
                    ("Rumassala Japanese Peace Pagoda", "Nature & Scenery", 2.0, 0m),
                    ("Sea Turtle Conservation Project", "Wildlife & Safari", 1.5, 12m)),
                MakeCity("Kandy", "Central Province", 7.2906, 80.6337,
                    "Hill country heritage and gardens.", "/images/kandy.jpg",
                    ("Temple of the Sacred Tooth Relic", "Cultural & Heritage", 2.5, 15m),
                    ("Royal Botanic Gardens Peradeniya", "Nature & Scenery", 3.0, 12m),
                    ("Traditional Kandyan Cultural Dance Show", "Cultural & Heritage", 1.5, 18m),
                    ("Kandy Lake Walk", "Nature & Scenery", 1.5, 0m),
                    ("Ceylon Tea Museum Hantana", "Food & Culinary", 2.0, 10m)),
                MakeCity("Ella", "Uva Province", 6.8667, 81.0466,
                    "Scenic trails, waterfalls and tea country.", "/images/ella.jpg",
                    ("Demodara Nine Arches Bridge", "Nature & Scenery", 2.0, 0m),
                    ("Little Adam's Peak Sunset Hike", "Adventure & Sports", 2.5, 0m),
                    ("Ravana Falls & Cave", "Nature & Scenery", 1.5, 0m),
                    ("Halpewatte Tea Factory Tasting", "Food & Culinary", 1.5, 15m)),
                MakeCity("Sigiriya", "Central Province", 7.9570, 80.7603,
                    "Ancient rock fortress and wildlife country.", "/images/sigiriya.jpg",
                    ("Sigiriya Lion Rock Fortress", "Cultural & Heritage", 3.5, 36m),
                    ("Pidurangala Rock Sunrise Hike", "Adventure & Sports", 2.5, 10m),
                    ("Minneriya Wild Elephant Safari", "Wildlife & Safari", 4.0, 65m),
                    ("Dambulla Golden Cave Temple", "Cultural & Heritage", 2.0, 10m)),
                MakeCity("Colombo", "Western Province", 6.9271, 79.8612,
                    "The capital's markets, coastline and landmarks.", "/images/colombo.jpg",
                    ("Galle Face Green Promenade & Food", "Food & Culinary", 2.0, 0m),
                    ("Colombo Lotus Tower Observation", "Cultural & Heritage", 1.5, 20m),
                    ("Pettah Floating Market Tour", "Cultural & Heritage", 2.5, 15m),
                    ("Gangaramaya Buddhist Temple", "Cultural & Heritage", 1.5, 5m)),
                MakeCity("Yala", "Southern Province", 6.3698, 81.5046,
                    "Premier leopard and wildlife wilderness.", "/images/yala.jpg",
                    ("Yala Block 1 Leopard Safari", "Wildlife & Safari", 4.0, 65m),
                    ("Sithulpawwa Ancient Rock Hermitage", "Cultural & Heritage", 2.0, 0m)),
                MakeCity("Nuwara Eliya", "Central Province", 6.9497, 80.7891,
                    "Highland tea estates and cool mountain climate.", "/images/nuwara_eliya.jpg",
                    ("Pedro Tea Estate & Processing Tour", "Food & Culinary", 2.0, 10m),
                    ("Gregory Lake Boating & Recreation", "Adventure & Sports", 2.0, 15m),
                    ("Horton Plains & World's End Precipice", "Adventure & Sports", 4.5, 35m)),
                MakeCity("Mirissa", "Southern Province", 5.9483, 80.4716,
                    "Surf bay, ocean whales and palm viewpoints.", "/images/mirissa.webp",
                    ("Deep-Sea Blue Whale Watching", "Wildlife & Safari", 4.5, 50m),
                    ("Weligama Surf Bay Lessons", "Adventure & Sports", 2.5, 25m),
                    ("Coconut Tree Hill Sunset Point", "Nature & Scenery", 1.5, 0m)),
                MakeCity("Kitulgala", "Sabaragamuwa Province", 6.9934, 80.4131,
                    "Jungle river rapids and rainforest trekking.", "/images/sigiriya.jpg",
                    ("Kelani River Whitewater Rafting", "Adventure & Sports", 3.0, 40m),
                    ("Belilena Prehistoric Cave", "Adventure & Sports", 2.0, 5m))
            };
            db.Cities.AddRange(cities);
            await db.SaveChangesAsync();
        }

        // 2. Seed the 3 Travel Agencies
        var agencies = new[]
        {
            new {
                Code = "AG-LANKAVAC",
                Name = "Lanka Vacation (Pvt) Ltd",
                License = "SLTDA/TA/2026/0118",
                City = "Colombo & Kandy",
                Email = "inquiries@lankavacation.lk",
                Phone = "+94 11 289 4400",
                Summary = "Luxury Heritage, Cultural Triangle & Scenic Hill Country Journeys.",
                PackageTitle = "Grand Kingdoms & Highland Serenity",
                Nights = 8,
                Destinations = "Colombo, Sigiriya, Kandy, Ella, Galle",
                Price = 1450m,
                Highlights = new[] { "Sigiriya Lion Rock Sunrise", "Temple of the Tooth Evening Puja", "1st Class Tea Train to Ella", "Galle Fort Luxury Stay" }
            },
            new {
                Code = "AG-AMJA",
                Name = "AMJA Travels (Pvt) Ltd",
                License = "SLTDA/TA/2026/0492",
                City = "Yala & Galle",
                Email = "safari@amjatravels.lk",
                Phone = "+94 91 223 8810",
                Summary = "High-Octane Adventure, Wildlife Safaris & Coastal Expeditions.",
                PackageTitle = "Wild Sri Lanka: Leopards, Giants & Surf",
                Nights = 7,
                Destinations = "Colombo, Kitulgala, Yala, Mirissa, Galle",
                Price = 1180m,
                Highlights = new[] { "Kelani River Whitewater Rafting", "Two Yala Leopard Safaris", "Mirissa Blue Whale Cruise", "Weligama Surf Bay" }
            },
            new {
                Code = "AG-ALMUSAFIR",
                Name = "Al Musafir Travels (Pvt) Ltd",
                License = "SLTDA/TA/2026/0833",
                City = "Colombo & Nuwara Eliya",
                Email = "contact@almusafirtravels.lk",
                Phone = "+94 11 255 1200",
                Summary = "Tailored Family Holidays, Halal Dining & Serene Highland Escapes.",
                PackageTitle = "Ceylon Highland Serenity & Family Coast",
                Nights = 7,
                Destinations = "Colombo, Kandy, Nuwara Eliya, Galle",
                Price = 1250m,
                Highlights = new[] { "Pinnawala Elephant River Bathing", "Nuwara Eliya Strawberry Farms", "100% Halal Dining Verified", "Luxury Family Van & Chauffeur" }
            }
        };

        foreach (var ag in agencies)
        {
            var supplier = await db.Suppliers.FirstOrDefaultAsync(s => s.SupplierCode == ag.Code);
            if (supplier == null)
            {
                supplier = new Supplier
                {
                    Id = Guid.NewGuid(),
                    SupplierCode = ag.Code,
                    BusinessName = ag.Name,
                    PrimaryCategory = ListingCategory.Activity,
                    CityDistrict = ag.City,
                    ContactEmail = ag.Email,
                    ContactPhone = ag.Phone,
                    SltdaLicenseNumber = ag.License,
                    LicenseExpiryDate = new DateOnly(2028, 12, 31),
                    VerificationStatus = VerificationStatus.Verified,
                    CommissionRate = 0.12m
                };
                db.Suppliers.Add(supplier);
                await db.SaveChangesAsync();
            }

            if (!await db.AgencyPackages.AnyAsync(p => p.SupplierId == supplier.Id))
            {
                db.AgencyPackages.Add(new AgencyPackage
                {
                    SupplierId = supplier.Id,
                    Title = ag.PackageTitle,
                    DurationNights = ag.Nights,
                    DestinationsCsv = ag.Destinations,
                    PriceFromUsd = ag.Price,
                    HighlightsJson = JsonSerializer.Serialize(ag.Highlights),
                    IsActive = true
                });
            }
        }

        await db.SaveChangesAsync();
    }

    private static City MakeCity(string name, string province, double lat, double lng,
        string description, string imageUrl, params (string Name, string Category, double Hours, decimal Price)[] activities)
    {
        var city = new City
        {
            Name = name,
            Province = province,
            Latitude = lat,
            Longitude = lng,
            Description = description,
            ImageUrl = imageUrl
        };
        foreach (var activity in activities)
        {
            city.Activities.Add(new CityActivity
            {
                Name = activity.Name,
                Category = activity.Category,
                DurationHours = activity.Hours,
                EstimatedPriceUsd = activity.Price,
                Description = $"Explore {activity.Name} in {name}."
            });
        }
        return city;
    }
}
