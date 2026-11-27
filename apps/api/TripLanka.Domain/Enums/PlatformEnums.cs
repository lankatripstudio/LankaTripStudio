namespace TripLanka.Domain.Enums;

public enum UserRole
{
    Traveler,
    Planner,
    Agency,
    Supplier,
    Admin,
    Finance
}

public enum BookingPath
{
    SelfService,
    InHousePlanner,
    PartnerAgency
}

public enum TripStatus
{
    Draft,
    Checking,
    ReadyToBook,
    Confirmed,
    InProgress,
    Completed,
    Changed,
    Canceled
}

public enum SupplierConfirmationStatus
{
    EstimateOnly,
    Checking,
    Confirmed,
    Declined,
    NeedsReplacement
}

public enum PaymentStatus
{
    Unpaid,
    DepositPaid,
    PaidInFull,
    RefundPending,
    PartiallyRefunded,
    Refunded,
    Disputed,
    PartiallyPaid
}

public enum ListingCategory
{
    Stay,
    Restaurant,
    ClubOrPub,
    Activity,
    ShowOrEvent,
    CarRental,
    LocalTransport
}

public enum VerificationStatus
{
    Pending,
    InReview,
    MissingDocuments,
    Verified,
    Suspended
}
