namespace TripLanka.Application.DTOs;

public record CityActivityDto(Guid Id, string Name, string Category, double DurationHours,
    decimal EstimatedPriceUsd, string Description);

public record CityDto(Guid Id, string Name, string Province, double Latitude, double Longitude,
    string Description, string ImageUrl, IReadOnlyList<CityActivityDto> Activities);

public record AgencyPackageDto(Guid Id, Guid SupplierId, string Title, int DurationNights,
    string DestinationsCsv, decimal PriceFromUsd, IReadOnlyList<string> Highlights);

public record RouteDestinationRequest(Guid CityId, int StayNights, int StayPriority);

public record OptimizeModelARouteRequest(Guid TripDraftId, Guid AgencySupplierId,
    IReadOnlyList<RouteDestinationRequest> Destinations, IReadOnlyList<string> Interests);

public record RouteStopDto(Guid CityId, string City, double Latitude, double Longitude,
    int StayNights, int StayPriority, int SortOrder);

public record RouteDayDto(int DayNumber, string City, IReadOnlyList<string> Activities, string Summary);

public record ModelARouteResponse(Guid TripDraftId, string DestinationsCsv, double TotalDistanceKm,
    IReadOnlyList<RouteStopDto> Stops, IReadOnlyList<RouteDayDto> Days);

public record SubmitAgencyInquiryRequest(bool HotelCheckAssistanceRequested);

public record AgencyInquiryResponse(Guid TripDraftId, Guid AgencySupplierId, bool HotelCheckAssistanceRequested,
    DateTime SubmittedAtUtc, string RouteSummary, bool AgencyEmailSent, bool OperationsEmailSent);
