namespace TripLanka.Application.DTOs;

public record UpsertSupplierProfileRequest(
    string BusinessName,
    string PrimaryCategory,
    string CityDistrict,
    string ContactEmail,
    string ContactPhone,
    string? SltdaLicenseNumber,
    DateOnly? LicenseExpiryDate,
    string? BankAccountMasked
);

public record SupplierProfileResponse(
    Guid Id,
    string SupplierCode,
    Guid OwnerUserId,
    string BusinessName,
    string PrimaryCategory,
    string CityDistrict,
    string ContactEmail,
    string ContactPhone,
    string? SltdaLicenseNumber,
    DateOnly? LicenseExpiryDate,
    string VerificationStatus,
    decimal CommissionRate,
    string? BankAccountMasked
);

public record CreatePartnerListingRequest(
    string Title,
    string Description,
    string Category,
    string Destination,
    int? StarRating,
    decimal BasePriceUsd,
    string PricingUnit,
    bool RequiresManualCheck,
    bool AllowsDeposit,
    string CancellationPolicyText,
    int? FreeCancellationDaysBefore,
    string ImageUrl,
    string? VehicleType = null,
    int? VehicleCapacity = null,
    string? DriverName = null,
    string? DriverStatus = null
);

public record PartnerListingDto(
    Guid Id,
    string Title,
    string Description,
    string Category,
    string Destination,
    int? StarRating,
    decimal BasePriceUsd,
    string PricingUnit,
    bool RequiresManualCheck,
    bool AllowsDeposit,
    string CancellationPolicyText,
    int? FreeCancellationDaysBefore,
    bool IsPublished,
    string ImageUrl,
    string VehicleType,
    int? VehicleCapacity,
    string DriverName,
    string DriverStatus
);

public record SupplierAvailabilityRequestDto(
    Guid ItineraryItemId,
    string TripReferenceCode,
    string LeadFullName,
    string ListingTitle,
    string Destination,
    DateOnly ServiceDate,
    int Quantity,
    decimal EstimatedPriceUsd,
    decimal? ConfirmedPriceUsd,
    string SupplierStatus,
    DateTime? SupplierReplyDeadlineUtc
);

public record RespondAvailabilityRequest(
    string Decision, // "Confirmed", "Declined", "NeedsReplacement"
    decimal? ConfirmedPriceUsd
);

public record PlannerTripSummaryDto(
    Guid Id,
    string ReferenceCode,
    string LeadFullName,
    string LeadEmail,
    string DestinationsCsv,
    DateOnly? StartDate,
    int Nights,
    int Adults,
    int Children,
    string SelectedPath,
    string Status,
    Guid? AssignedStaffOrAgencyId,
    int ItemsCount,
    decimal EstimatedTotalUsd
);

public record UpdatePlannerItemRequest(
    decimal ConfirmedPriceUsd,
    string SupplierStatus
);

public record SignPartnerAgreementRequest(
    string PartnerRole, // "Supplier" or "Agency"
    string BusinessName,
    string ContactEmail,
    string SltdaLicenseNumber,
    string SignatoryName,
    string SignatoryTitle,
    string SignatureDataUrl
);

public record PartnerAgreementDto(
    Guid Id,
    string PartnerRole,
    string BusinessName,
    string ContactEmail,
    string SltdaLicenseNumber,
    decimal CommissionRate,
    string AgreementVersion,
    string SignatoryName,
    string SignatoryTitle,
    string SignatureDataUrl,
    DateTime SignedAtUtc,
    bool EmailSent
);
