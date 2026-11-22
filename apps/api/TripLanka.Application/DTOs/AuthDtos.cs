namespace TripLanka.Application.DTOs;

public record RegisterRequest(
    string Email,
    string Password,
    string? Role = "Traveler",
    Guid? GuestTripDraftId = null
);

public record LoginRequest(
    string Email,
    string Password,
    Guid? GuestTripDraftId = null
);

public record AuthResponse(
    string Token,
    Guid UserId,
    string Email,
    IList<string> Roles
);