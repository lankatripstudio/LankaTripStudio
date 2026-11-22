using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using TripLanka.Application.DTOs;
using TripLanka.Infrastructure.Persistence;
using TripLanka.Infrastructure.Seeding;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<IdentityUser<Guid>> _userManager;
    private readonly ApplicationDbContext _dbContext;
    private readonly IConfiguration _configuration;

    public AuthController(
        UserManager<IdentityUser<Guid>> userManager,
        ApplicationDbContext dbContext,
        IConfiguration configuration)
    {
        _userManager = userManager;
        _dbContext = dbContext;
        _configuration = configuration;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest request)
    {
        var requestedRole = string.IsNullOrWhiteSpace(request.Role) ? "Traveler" : request.Role;

        var selfAssignableRoles = new[] { "Traveler", "Planner", "Agency", "Supplier" };
        if (!selfAssignableRoles.Contains(requestedRole, StringComparer.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Invalid or restricted role selection." });
        }

        var normalizedRole = RoleSeeder.PlatformRoles
            .First(r => r.Equals(requestedRole, StringComparison.OrdinalIgnoreCase));

        var user = new IdentityUser<Guid>
        {
            Id = Guid.NewGuid(),
            UserName = request.Email,
            Email = request.Email,
            EmailConfirmed = true
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            return BadRequest(new { errors = result.Errors.Select(e => e.Description) });
        }

        await _userManager.AddToRoleAsync(user, normalizedRole);

        if (request.GuestTripDraftId.HasValue)
        {
            await ClaimGuestTripDraftAsync(request.GuestTripDraftId.Value, user.Id);
        }

        var roles = await _userManager.GetRolesAsync(user);
        var token = GenerateJwtToken(user, roles);

        return Ok(new AuthResponse(token, user.Id, user.Email!, roles));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user is null || !await _userManager.CheckPasswordAsync(user, request.Password))
        {
            return Unauthorized(new { message = "Invalid email or password." });
        }

        if (request.GuestTripDraftId.HasValue)
        {
            await ClaimGuestTripDraftAsync(request.GuestTripDraftId.Value, user.Id);
        }

        var roles = await _userManager.GetRolesAsync(user);
        var token = GenerateJwtToken(user, roles);

        return Ok(new AuthResponse(token, user.Id, user.Email!, roles));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Unauthorized();

        var user = await _userManager.FindByIdAsync(userId);
        if (user is null) return NotFound();

        var roles = await _userManager.GetRolesAsync(user);
        return Ok(new { user.Id, user.Email, Roles = roles });
    }

    private async Task ClaimGuestTripDraftAsync(Guid draftId, Guid userId)
    {
        var draft = await _dbContext.TripDrafts.FindAsync(draftId);
        if (draft is not null && draft.TravelerUserId is null)
        {
            draft.TravelerUserId = userId;
            await _dbContext.SaveChangesAsync();
        }
    }

    private string GenerateJwtToken(IdentityUser<Guid> user, IList<string> roles)
    {
        var jwtSection = _configuration.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSection["Secret"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email!),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

        var expiryMinutes = int.TryParse(jwtSection["ExpiryMinutes"], out var mins) ? mins : 120;

        var token = new JwtSecurityToken(
            issuer: jwtSection["Issuer"],
            audience: jwtSection["Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(expiryMinutes),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}