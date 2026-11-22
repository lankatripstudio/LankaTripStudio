namespace TripLanka.Application.DTOs;

public record ListingSummaryDto(
    Guid Id,
    string Title,
    string Destination,
    string Category,
    int? StarRating,
    decimal BasePriceUsd,
    string PricingUnit,
    bool AllowsDeposit,
    string CancellationPolicyText,
    string SupplierName,
    bool IsVerifiedSupplier
);

public record CreateTripDraftRequest(
    string LeadFullName,
    string LeadEmail,
    string LeadPhone,
    string LeadCountry,
    string DestinationsCsv,
    DateOnly? StartDate,
    int Nights,
    bool DatesFlexible,
    int Adults,
    int Children,
    string Pace = "Balanced",
    string? InterestsJson = "[]",
    string? SpecialRequests = null,
    string SelectedPath = "SelfService"
);

public record AddItineraryItemRequest(
    Guid ListingId,
    int DayNumber,
    DateOnly? ServiceDate = null,
    int Quantity = 1
);

public record ItineraryItemDto(
    Guid Id,
    Guid? ListingId,
    string Title,
    string Destination,
    string Category,
    int DayNumber,
    int SortOrder,
    DateOnly ServiceDate,
    int Quantity,
    decimal UnitPriceUsd,
    decimal LineTotalUsd,
    string SupplierStatus,
    string PolicySnapshot
);

public record TripDraftResponse(
    Guid Id,
    string ReferenceCode,
    Guid? TravelerUserId,
    string LeadFullName,
    string LeadEmail,
    string LeadPhone,
    string LeadCountry,
    string DestinationsCsv,
    DateOnly? StartDate,
    int Nights,
    bool DatesFlexible,
    int Adults,
    int Children,
    string Pace,
    string SelectedPath,
    string Status,
    decimal EstimatedTotalUsd,
    List<ItineraryItemDto> Items
);