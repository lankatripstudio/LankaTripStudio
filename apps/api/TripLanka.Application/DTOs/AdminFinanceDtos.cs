namespace TripLanka.Application.DTOs;

public record AdminSupplierItemDto(
    Guid Id,
    string SupplierCode,
    string BusinessName,
    string PrimaryCategory,
    string CityDistrict,
    string ContactEmail,
    string ContactPhone,
    string? SltdaLicenseNumber,
    DateOnly? LicenseExpiryDate,
    string VerificationStatus,
    decimal CommissionRate,
    int ListingsCount,
    DateTime CreatedAtUtc
);

public record UpdateSupplierVerificationRequest(
    string VerificationStatus, // "Verified", "InReview", "MissingDocuments", "Suspended"
    decimal? CommissionRate
);

public record AuditLogDto(
    Guid Id,
    DateTime TimestampUtc,
    string ActorUserId,
    string ActorRole,
    string Action,
    string EntityName,
    string EntityId,
    string? AfterJson,
    string Source
);

public record FinanceLedgerItemDto(
    Guid Id,
    Guid BookingId,
    string BookingReference,
    string GatewayProvider,
    string GatewayTransactionRef,
    string EntryType,
    decimal Amount,
    string Currency,
    decimal GatewayFee,
    decimal NetAmount,
    bool IsSettled,
    string? MaskedCardLast4,
    string BookingPaymentStatus,
    DateTime CreatedAtUtc
);

public record FinanceOverviewDto(
    decimal GrossCollectedUsd,
    decimal TotalGatewayFeesUsd,
    decimal NetSettledUsd,
    decimal PendingSettlementUsd,
    decimal TotalRefundedUsd,
    List<FinanceLedgerItemDto> LedgerEntries
);

public record IssueRefundRequest(
    decimal RefundAmountUsd,
    string Reason
);