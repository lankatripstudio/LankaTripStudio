namespace TripLanka.Application.DTOs;

public record QuoteResponse(
    Guid Id,
    Guid TripDraftId,
    string ReferenceCode,
    int Version,
    decimal ItemsSubtotalUsd,
    decimal TaxesUsd,
    decimal ServiceFeeUsd,
    decimal PlatformCommissionDisclosedUsd,
    decimal TotalUsd,
    decimal? EligibleDepositUsd,
    DateTime ExpiresAtUtc,
    bool IsAccepted
);

public record CreateBookingRequest(
    Guid TripDraftId,
    Guid QuoteId,
    string PaymentOption, // "Deposit" or "Full"
    string GatewayProvider, // "PayHere" or "Stripe"
    string? MaskedCardLast4 = "4242"
);

public record CreateItemBookingRequest(
    Guid TripDraftId,
    Guid QuoteId,
    Guid ItineraryItemId,
    string GatewayProvider,
    string? MaskedCardLast4 = "4242"
);

public record PaymentLedgerDto(
    Guid Id,
    Guid? ItineraryItemId,
    string GatewayProvider,
    string GatewayTransactionRef,
    string EntryType,
    decimal Amount,
    string Currency,
    bool IsSettled,
    string? MaskedCardLast4,
    DateTime CreatedAtUtc
);

public record VoucherDto(
    Guid Id,
    string VoucherCode,
    Guid ItineraryItemId,
    string ItemTitle,
    string Destination,
    DateOnly ServiceDate,
    int Quantity,
    string Status,
    string SupplierConfirmationRef,
    DateTime IssuedAtUtc
);

public record BookingResponse(
    Guid Id,
    string BookingReference,
    Guid TripDraftId,
    Guid? QuoteId,
    string OperationalStatus,
    string PaymentStatus,
    decimal TotalAmountUsd,
    decimal PaidAmountUsd,
    decimal BalanceDueUsd,
    string Currency,
    List<PaymentLedgerDto> Payments,
    List<VoucherDto> Vouchers,
    string LeadFullName,
    string LeadEmail,
    string LeadPhone,
    string DestinationsCsv,
    int Nights,
    int Adults,
    List<string> CancellationRequestedItemIds
);
