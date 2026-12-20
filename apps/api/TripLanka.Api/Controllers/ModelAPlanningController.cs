using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TripLanka.Api.Services;
using TripLanka.Application.DTOs;
using TripLanka.Application.Services;
using TripLanka.Domain.Entities;
using TripLanka.Domain.Enums;
using TripLanka.Infrastructure.Persistence;

namespace TripLanka.Api.Controllers;

[ApiController]
[Route("api/planning/model-a")]
public class ModelAPlanningController(ApplicationDbContext db, AgencyInquiryEmailService mailer) : ControllerBase
{
    [HttpPost("optimize-route")]
    public async Task<ActionResult<ModelARouteResponse>> OptimizeRoute([FromBody] OptimizeModelARouteRequest request)
    {
        if (request.Destinations is null || request.Destinations.Count == 0)
            return BadRequest(new { message = "Choose at least one destination." });
        if (request.Destinations.Any(d => d.StayNights < 3))
            return BadRequest(new { message = "Each destination needs at least 3 nights." });
        if (request.Destinations.Any(d => d.StayPriority is < 1 or > 3))
            return BadRequest(new { message = "StayPriority must be 1, 2, or 3." });
        if (request.Destinations.Select(d => d.CityId).Distinct().Count() != request.Destinations.Count)
            return BadRequest(new { message = "Choose each city only once." });
        if (request.Destinations.Sum(d => d.StayNights) > 30)
            return BadRequest(new { message = "A route can contain at most 30 nights." });

        var draft = await db.TripDrafts.Include(d => d.TripDestinations)
            .FirstOrDefaultAsync(d => d.Id == request.TripDraftId);
        if (draft is null) return NotFound(new { message = "Trip draft not found." });
        if (draft.SelectedPath != BookingPath.PartnerAgency)
            return BadRequest(new { message = "This route is for a Model A agency draft." });
        if (await db.Bookings.AnyAsync(b => b.TripDraftId == draft.Id))
            return Conflict(new { message = "A paid trip route cannot be changed." });

        var agency = await GetVerifiedAgencyAsync(request.AgencySupplierId);
        if (agency is null) return BadRequest(new { message = "Choose a verified travel agency." });

        var cityIds = request.Destinations.Select(d => d.CityId).ToArray();
        var cities = await db.Cities.Include(c => c.Activities).Where(c => cityIds.Contains(c.Id)).ToListAsync();
        if (cities.Count != cityIds.Length)
            return BadRequest(new { message = "One or more selected cities do not exist." });

        var cityById = cities.ToDictionary(c => c.Id);
        var destinations = request.Destinations.Select(d => new TripDestination
        {
            TripDraftId = draft.Id, CityId = d.CityId, City = cityById[d.CityId],
            StayNights = d.StayNights, StayPriority = d.StayPriority
        }).ToList();
        var interests = request.Interests?.Where(i => !string.IsNullOrWhiteSpace(i)).Select(i => i.Trim()).ToArray() ?? [];
        var ordered = ExpertRouteOptimizer.CalculateShortestRoute(destinations, interests);

        await using var transaction = await db.Database.BeginTransactionAsync();
        db.TripDestinations.RemoveRange(draft.TripDestinations);
        await db.SaveChangesAsync();
        db.TripDestinations.AddRange(ordered);
        draft.DestinationsCsv = string.Join(", ", ordered.Select(d => d.City.Name));
        draft.Nights = ordered.Sum(d => d.StayNights);
        draft.InterestsJson = JsonSerializer.Serialize(interests);
        draft.AssignedStaffOrAgencyId = agency.Id;
        draft.AgencyInquirySubmittedAtUtc = null;
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Ok(BuildRoute(draft.Id, ordered, interests));
    }

    [HttpGet("{tripId:guid}/route")]
    public async Task<ActionResult<ModelARouteResponse>> GetRoute(Guid tripId)
    {
        var draft = await db.TripDrafts.AsNoTracking().FirstOrDefaultAsync(d => d.Id == tripId);
        if (draft is null) return NotFound();
        var stops = await db.TripDestinations.AsNoTracking().Include(d => d.City).ThenInclude(c => c.Activities)
            .Where(d => d.TripDraftId == tripId).OrderBy(d => d.SortOrder).ToListAsync();
        if (stops.Count == 0) return NotFound(new { message = "Optimize the route first." });
        return Ok(BuildRoute(tripId, stops, ParseInterests(draft.InterestsJson)));
    }

    [HttpPost("{tripId:guid}/submit-inquiry")]
    public async Task<ActionResult<AgencyInquiryResponse>> SubmitInquiry(Guid tripId,
        [FromBody] SubmitAgencyInquiryRequest request)
    {
        var draft = await db.TripDrafts.FirstOrDefaultAsync(d => d.Id == tripId);
        if (draft is null) return NotFound();
        if (draft.SelectedPath != BookingPath.PartnerAgency || draft.AssignedStaffOrAgencyId is null)
            return BadRequest(new { message = "Select an agency and optimize the route first." });
        if (draft.AgencyInquirySubmittedAtUtc.HasValue)
            return Conflict(new { message = "This inquiry has already been submitted." });

        var agency = await GetVerifiedAgencyAsync(draft.AssignedStaffOrAgencyId.Value);
        if (agency is null || string.IsNullOrWhiteSpace(agency.ContactEmail))
            return BadRequest(new { message = "The selected agency has no verified contact email." });
        var stops = await db.TripDestinations.AsNoTracking().Include(d => d.City).ThenInclude(c => c.Activities)
            .Where(d => d.TripDraftId == tripId).OrderBy(d => d.SortOrder).ToListAsync();
        if (stops.Count == 0 || stops.Any(d => d.StayNights < 3))
            return BadRequest(new { message = "Optimize a route with at least 3 nights per city first." });
        if (!mailer.IsConfigured)
            return StatusCode(503, new { message = "Inquiry email is unavailable until SMTP settings are configured." });

        var route = BuildRoute(tripId, stops, ParseInterests(draft.InterestsJson));
        var summary = string.Join(" → ", stops.Select(d => $"{d.City.Name} ({d.StayNights} nights, priority {d.StayPriority})"));
        var hotels = await db.ItineraryItems.AsNoTracking().Include(i => i.Listing)
            .Where(i => i.TripDraftId == tripId && i.Category == ListingCategory.Stay)
            .Select(i => i.Listing != null ? i.Listing.Title : i.CustomTitle).ToListAsync();
        var body = $"Model A agency inquiry {draft.ReferenceCode}\nTraveler: {draft.LeadFullName}\n" +
            $"Email: {draft.LeadEmail}\nPhone: {draft.LeadPhone}\nAgency: {agency.BusinessName}\n" +
            $"Hotel check assistance requested: {(request.HotelCheckAssistanceRequested ? "Yes" : "No")}\n" +
            $"Route: {summary}\nSelected hotels: {(hotels.Count > 0 ? string.Join(", ", hotels) : "None selected")}\n" +
            string.Join("\n", route.Days.Select(d => d.Summary));
        var (agencySent, operationsSent) = await mailer.SendAsync(agency.ContactEmail,
            $"Lanka Trip Studio agency inquiry {draft.ReferenceCode}", body);
        if (!agencySent || !operationsSent)
            return StatusCode(503, new { message = "Inquiry email delivery failed. Please retry.", agencyEmailSent = agencySent, operationsEmailSent = operationsSent });

        draft.AgencyHotelCheckAssistanceRequested = request.HotelCheckAssistanceRequested;
        draft.AgencyInquirySubmittedAtUtc = DateTime.UtcNow;
        draft.Status = TripStatus.Checking;
        await db.SaveChangesAsync();
        return Ok(new AgencyInquiryResponse(draft.Id, agency.Id, request.HotelCheckAssistanceRequested,
            draft.AgencyInquirySubmittedAtUtc.Value, summary, agencySent, operationsSent));
    }

    private async Task<Supplier?> GetVerifiedAgencyAsync(Guid supplierId)
    {
        var agencyOwners = db.UserRoles.Join(db.Roles, ur => ur.RoleId, role => role.Id,
            (ur, role) => new { ur.UserId, role.Name }).Where(x => x.Name == "Agency").Select(x => x.UserId);
        return await db.Suppliers.FirstOrDefaultAsync(s => s.Id == supplierId &&
            s.VerificationStatus == VerificationStatus.Verified &&
            (agencyOwners.Contains(s.OwnerUserId) || s.BusinessName.ToLower().Contains("travel agency") ||
             s.BusinessName.ToLower().Contains("tours")));
    }

    private static ModelARouteResponse BuildRoute(Guid tripId, IReadOnlyList<TripDestination> stops,
        IReadOnlyCollection<string> interests)
    {
        var ordered = stops.OrderBy(d => d.SortOrder).ToList();
        var distance = 0d;
        for (var i = 1; i < ordered.Count; i++)
            distance += ExpertRouteOptimizer.HaversineKm(ordered[i - 1].City, ordered[i].City);

        var days = new List<RouteDayDto>();
        foreach (var stop in ordered)
        {
            var activities = stop.City.Activities.OrderByDescending(a => interests.Any(interest =>
                    a.Name.Contains(interest, StringComparison.OrdinalIgnoreCase) ||
                    a.Category.Contains(interest, StringComparison.OrdinalIgnoreCase)))
                .ThenBy(a => a.Name).ToList();
            for (var night = 0; night < stop.StayNights; night++)
            {
                var activity = activities.Count > 0 ? activities[night % activities.Count].Name : "Explore the city";
                var day = days.Count + 1;
                days.Add(new RouteDayDto(day, stop.City.Name, [activity], $"Day {day}: {stop.City.Name} — {activity}"));
            }
        }

        return new ModelARouteResponse(tripId, string.Join(", ", ordered.Select(d => d.City.Name)),
            Math.Round(distance, 1), ordered.Select(d => new RouteStopDto(d.CityId, d.City.Name,
                d.City.Latitude, d.City.Longitude, d.StayNights, d.StayPriority, d.SortOrder)).ToList(), days);
    }

    private static IReadOnlyCollection<string> ParseInterests(string json)
    {
        try { return JsonSerializer.Deserialize<string[]>(json) ?? []; }
        catch (JsonException) { return []; }
    }
}
