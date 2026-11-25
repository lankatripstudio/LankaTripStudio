using TripLanka.Domain.Entities;

namespace TripLanka.Application.Services;

public static class ExpertRouteOptimizer
{
    public static IReadOnlyList<TripDestination> CalculateShortestRoute(
        IReadOnlyList<TripDestination> destinations, IReadOnlyCollection<string> interests)
    {
        if (destinations.Count == 0) return Array.Empty<TripDestination>();

        var remaining = destinations.ToList();
        var route = new List<TripDestination>();
        var current = remaining.OrderByDescending(d => MatchCount(d.City, interests))
            .ThenByDescending(d => d.StayPriority).ThenBy(d => d.City.Name).First();
        remaining.Remove(current);
        route.Add(current);

        while (remaining.Count > 0)
        {
            var next = remaining
                .OrderBy(d => HaversineKm(current.City, d.City))
                .ThenByDescending(d => MatchCount(d.City, interests))
                .ThenByDescending(d => d.StayPriority)
                .ThenBy(d => d.City.Name).First();
            remaining.Remove(next);
            route.Add(next);
            current = next;
        }

        for (var index = 0; index < route.Count; index++) route[index].SortOrder = index + 1;
        return route;
    }

    public static double HaversineKm(City from, City to)
    {
        const double earthRadiusKm = 6371.0088;
        var lat1 = DegreesToRadians(from.Latitude);
        var lat2 = DegreesToRadians(to.Latitude);
        var deltaLat = DegreesToRadians(to.Latitude - from.Latitude);
        var deltaLng = DegreesToRadians(to.Longitude - from.Longitude);
        var a = Math.Pow(Math.Sin(deltaLat / 2), 2) + Math.Cos(lat1) * Math.Cos(lat2) *
            Math.Pow(Math.Sin(deltaLng / 2), 2);
        a = Math.Clamp(a, 0, 1);
        return earthRadiusKm * 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
    }

    public static int MatchCount(City city, IReadOnlyCollection<string> interests) =>
        city.Activities.Count(activity => interests.Any(interest =>
            activity.Name.Contains(interest, StringComparison.OrdinalIgnoreCase) ||
            activity.Category.Contains(interest, StringComparison.OrdinalIgnoreCase)));

    private static double DegreesToRadians(double degrees) => degrees * Math.PI / 180;
}
