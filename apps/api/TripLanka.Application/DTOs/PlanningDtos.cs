namespace TripLanka.Application.DTOs;

public record ListingSummaryDto(
    Guid Id,
    string Title,
    string Description,
    string Destination,
    string Category,
    int? StarRating,
    decimal BasePriceUsd,
    string PricingUnit,
    bool AllowsDeposit,
    string CancellationPolicyText,
    int? FreeCancellationDaysBefore,
    string SupplierName,
    bool IsVerifiedSupplier,
    bool RequiresManualCheck,
    string ImageUrl,
    string VehicleType,
    int? VehicleCapacity,
    string DriverName,
    string DriverStatus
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
    List<ItineraryItemDto> Items,
    string InterestsJson,
    string? SpecialRequests,
    Guid? AssignedStaffOrAgencyId,
    bool AgencyHotelCheckAssistanceRequested,
    DateTime? AgencyInquirySubmittedAtUtc
);
