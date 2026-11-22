using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;

namespace TripLanka.Infrastructure.Seeding;

public static class RoleSeeder
{
    public static readonly string[] PlatformRoles =
    [
        "Traveler",
        "Planner",
        "Agency",
        "Supplier",
        "Admin",
        "Finance"
    ];

    public static async Task SeedRolesAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();

        foreach (var roleName in PlatformRoles)
        {
            if (!await roleManager.RoleExistsAsync(roleName))
            {
                await roleManager.CreateAsync(new IdentityRole<Guid>(roleName));
            }
        }
    }
}