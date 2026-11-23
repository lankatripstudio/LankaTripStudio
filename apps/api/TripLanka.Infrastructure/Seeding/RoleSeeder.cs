using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using TripLanka.Domain.Enums;

namespace TripLanka.Infrastructure.Seeding;

public static class RoleSeeder
{
    public static readonly string[] PlatformRoles = Enum.GetNames<UserRole>();
    public static async Task SeedRolesAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser<Guid>>>();

        foreach (var roleName in Enum.GetNames<UserRole>())
        {
            if (!await roleManager.RoleExistsAsync(roleName))
            {
                await roleManager.CreateAsync(new IdentityRole<Guid>(roleName));
            }
        }

        await EnsureStaffUserAsync(userManager, "admin@lankatripstudio.lk", "Admin@1234", nameof(UserRole.Admin));
        await EnsureStaffUserAsync(userManager, "finance@lankatripstudio.lk", "Finance@1234", nameof(UserRole.Finance));
    }

    private static async Task EnsureStaffUserAsync(
        UserManager<IdentityUser<Guid>> userManager,
        string email,
        string password,
        string role)
    {
        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
        {
            user = new IdentityUser<Guid>
            {
                Id = Guid.NewGuid(),
                UserName = email,
                Email = email,
                EmailConfirmed = true
            };
            var result = await userManager.CreateAsync(user, password);
            if (!result.Succeeded) return;
        }

        if (!await userManager.IsInRoleAsync(user, role))
        {
            await userManager.AddToRoleAsync(user, role);
        }
    }
}