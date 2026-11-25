using TripLanka.Domain.Enums;

namespace TripLanka.Domain.Entities;

public abstract class BaseEntity
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}

public class Supplier : BaseEntity
{
    public string SupplierCode { get; set; } = string.Empty; // e.g. S-0108
    public Guid OwnerUserId { get; set; }
    public string BusinessName { get; set; } = string.Empty;
    public ListingCategory PrimaryCategory { get; set; }
    public string CityDistrict { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
    public string ContactPhone { get; set; } = string.Empty;
    public string? SltdaLicenseNumber { get; set; }
    public DateOnly? LicenseExpiryDate { get; set; }
    public VerificationStatus VerificationStatus { get; set; } = VerificationStatus.Pending;
    public decimal CommissionRate { get; set; } // e.g., 0.12m for Stays (12%)
    public string? BankAccountMasked { get; set; }

    public ICollection<Listing> Listings { get; set; } = new List<Listing>();
}

public class Listing : BaseEntity
{
    public Guid SupplierId { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public Supplier Supplier { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public ListingCategory Category { get; set; }
    public string Destination { get; set; } = string.Empty; // e.g., Ella, Kandy, Sigiriya
    public int? StarRating { get; set; }
    public decimal BasePriceUsd { get; set; }
    public string PricingUnit { get; set; } = "night"; // night, person, seats, trip
    public bool RequiresManualCheck { get; set; } = true;
    public bool AllowsDeposit { get; set; }
    public string CancellationPolicyText { get; set; } = string.Empty;
    public int? FreeCancellationDaysBefore { get; set; }
    public string VehicleType { get; set; } = string.Empty;
    public int? VehicleCapacity { get; set; }
    public string DriverName { get; set; } = string.Empty;
    public string DriverStatus { get; set; } = string.Empty;
    public bool IsPublished { get; set; }
}

public class City : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Province { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string Description { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public ICollection<CityActivity> Activities { get; set; } = new List<CityActivity>();
}

public class CityActivity : BaseEntity
{
    public Guid CityId { get; set; }
    public City City { get; set; } = null!;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public double DurationHours { get; set; }
    public decimal EstimatedPriceUsd { get; set; }
    public string Description { get; set; } = string.Empty;
}

public class AgencyPackage : BaseEntity
{
    public Guid SupplierId { get; set; }
    public Supplier Supplier { get; set; } = null!;
    public string Title { get; set; } = string.Empty;
    public int DurationNights { get; set; }
    public string DestinationsCsv { get; set; } = string.Empty;
    public string HighlightsJson { get; set; } = "[]";
    public decimal PriceFromUsd { get; set; }
    public bool IsActive { get; set; } = true;
}

public class TripDestination : BaseEntity
{
    public Guid TripDraftId { get; set; }
    public TripDraft TripDraft { get; set; } = null!;
    public Guid CityId { get; set; }
    public City City { get; set; } = null!;
    public int StayNights { get; set; }
    public int StayPriority { get; set; }
    public int SortOrder { get; set; }
}

public class TripDraft : BaseEntity
{
    public string ReferenceCode { get; set; } = string.Empty; // e.g., TL-20481
    public Guid? TravelerUserId { get; set; } // Nullable: supports guest drafts before account creation
    public string LeadFullName { get; set; } = string.Empty;
    public string LeadEmail { get; set; } = string.Empty;
    public string LeadPhone { get; set; } = string.Empty;
    public string LeadCountry { get; set; } = string.Empty;

    public string DestinationsCsv { get; set; } = string.Empty; // e.g., "Ella, Kandy"
    public DateOnly? StartDate { get; set; }
    public int Nights { get; set; }
    public bool DatesFlexible { get; set; }
    public int Adults { get; set; } = 2;
    public int Children { get; set; }
    public string Pace { get; set; } = "Balanced"; // Relaxed, Balanced, Full days
    public string InterestsJson { get; set; } = "[]";
    public string? SpecialRequests { get; set; }

    public BookingPath SelectedPath { get; set; } = BookingPath.SelfService;
    public TripStatus Status { get; set; } = TripStatus.Draft;
    public Guid? AssignedStaffOrAgencyId { get; set; }
    public bool AgencyHotelCheckAssistanceRequested { get; set; }
    public DateTime? AgencyInquirySubmittedAtUtc { get; set; }
    public int Version { get; set; } = 1;

    public ICollection<ItineraryItem> Items { get; set; } = new List<ItineraryItem>();
    public ICollection<Quote> Quotes { get; set; } = new List<Quote>();
    public ICollection<TripDestination> TripDestinations { get; set; } = new List<TripDestination>();
}

public class ItineraryItem : BaseEntity
{
    public Guid TripDraftId { get; set; }
    public TripDraft TripDraft { get; set; } = null!;
    public Guid? ListingId { get; set; }
    public Listing? Listing { get; set; }

    public int DayNumber { get; set; }
    public int SortOrder { get; set; }
    public DateOnly ServiceDate { get; set; }
    public string CustomTitle { get; set; } = string.Empty;
    public ListingCategory Category { get; set; }
    public int Quantity { get; set; } = 1;

    public decimal EstimatedPriceUsd { get; set; }
    public decimal? ConfirmedPriceUsd { get; set; }
    public SupplierConfirmationStatus SupplierStatus { get; set; } = SupplierConfirmationStatus.EstimateOnly;
    public DateTime? SupplierReplyDeadlineUtc { get; set; } // 4h SLA tracking
    public string PolicySnapshot { get; set; } = string.Empty;
}

public class Quote : BaseEntity
{
    public Guid TripDraftId { get; set; }
    public TripDraft TripDraft { get; set; } = null!;
    public int Version { get; set; } = 1;
    public decimal ItemsSubtotalUsd { get; set; }
    public decimal TaxesUsd { get; set; }
    public decimal ServiceFeeUsd { get; set; }
    public decimal PlatformCommissionDisclosedUsd { get; set; }
    public decimal TotalUsd { get; set; }
    public decimal? EligibleDepositUsd { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public bool IsAccepted { get; set; }
}

public class Booking : BaseEntity
{
    public string BookingReference { get; set; } = string.Empty; // TL-20481
    public Guid TripDraftId { get; set; }
    public TripDraft TripDraft { get; set; } = null!;
    public Guid? QuoteId { get; set; }

    public TripStatus OperationalStatus { get; set; } = TripStatus.Checking;
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Unpaid;
    public decimal TotalAmountUsd { get; set; }
    public decimal PaidAmountUsd { get; set; }
    public string Currency { get; set; } = "USD";

    public ICollection<PaymentLedger> Payments { get; set; } = new List<PaymentLedger>();
    public ICollection<Voucher> Vouchers { get; set; } = new List<Voucher>();
}

public class PaymentLedger : BaseEntity
{
    public Guid BookingId { get; set; }
    public Guid? ItineraryItemId { get; set; }
    public Booking Booking { get; set; } = null!;
    public string GatewayProvider { get; set; } = string.Empty; // PayHere, Stripe
    public string GatewayTransactionRef { get; set; } = string.Empty; // Unique index for idempotency
    public string EntryType { get; set; } = "Charge"; // Charge, Deposit, Balance, Refund
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "USD";
    public decimal GatewayFee { get; set; }
    public bool IsSettled { get; set; }
    public string? MaskedCardLast4 { get; set; } // No raw card details stored
}

public class Voucher : BaseEntity
{
    public string VoucherCode { get; set; } = string.Empty; // e.g., TL-20481-A1
    public Guid BookingId { get; set; }
    public Booking Booking { get; set; } = null!;
    public Guid ItineraryItemId { get; set; }
    public string SupplierConfirmationRef { get; set; } = string.Empty;
    public string PdfStoragePath { get; set; } = string.Empty;
    public DateTime IssuedAtUtc { get; set; } = DateTime.UtcNow;
}

public class AuditLog
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTime TimestampUtc { get; set; } = DateTime.UtcNow;
    public string ActorUserId { get; set; } = "system";
    public string ActorRole { get; set; } = "System";
    public string Action { get; set; } = string.Empty;
    public string EntityName { get; set; } = string.Empty;
    public string EntityId { get; set; } = string.Empty;
    public string? BeforeJson { get; set; }
    public string? AfterJson { get; set; }
    public string Source { get; set; } = "API"; // Admin console, Partner portal, Webhook
}

public class PartnerAgreement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string PartnerRole { get; set; } = "Supplier"; // "Supplier" or "Agency"
    public string BusinessName { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
    public string SltdaLicenseNumber { get; set; } = string.Empty;
    public decimal CommissionRate { get; set; } = 0.12m;
    public string AgreementVersion { get; set; } = "v2026.1";
    public string SignatoryName { get; set; } = string.Empty;
    public string SignatoryTitle { get; set; } = string.Empty;
    public string SignatureDataUrl { get; set; } = string.Empty; // PNG base64 from canvas
    public DateTime SignedAtUtc { get; set; } = DateTime.UtcNow;
    public bool EmailSent { get; set; }
}
