using SkyRoute.Api.Domain;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Repositories.Implementations;

public class InMemoryAirportRepository : IAirportRepository
{
    private static readonly Airport[] Airports =
    [
        new("JFK", "New York", "US", "America/New_York", 40.6413, -73.7781),
        new("LAX", "Los Angeles", "US", "America/Los_Angeles", 33.9416, -118.4085),
        new("SFO", "San Francisco", "US", "America/Los_Angeles", 37.6213, -122.3790),
        new("YYZ", "Toronto", "CA", "America/Toronto", 43.6777, -79.6248),
        new("YVR", "Vancouver", "CA", "America/Vancouver", 49.1967, -123.1815),
        new("YUL", "Montreal", "CA", "America/Toronto", 45.4706, -73.7408)
    ];

    private static readonly IReadOnlyList<Airport> ReadOnlyAirports = Array.AsReadOnly(Airports);
    private static readonly IReadOnlyDictionary<string, Airport> ByCode =
        Airports.ToDictionary(airport => airport.Code, StringComparer.OrdinalIgnoreCase);

    public IReadOnlyList<Airport> GetAll() => ReadOnlyAirports;

    public Airport? Find(string? code) =>
        !string.IsNullOrWhiteSpace(code) && ByCode.TryGetValue(code.Trim(), out var airport) ? airport : null;

    public double DistanceInKilometers(Airport origin, Airport destination)
    {
        var latitudeDelta = ToRadians(destination.Latitude - origin.Latitude);
        var longitudeDelta = ToRadians(destination.Longitude - origin.Longitude);
        var originLatitude = ToRadians(origin.Latitude);
        var destinationLatitude = ToRadians(destination.Latitude);
        var haversine = Math.Pow(Math.Sin(latitudeDelta / 2), 2) +
                        Math.Cos(originLatitude) * Math.Cos(destinationLatitude) *
                        Math.Pow(Math.Sin(longitudeDelta / 2), 2);
        return GeoConstants.EarthRadiusKilometers * 2 * Math.Asin(Math.Sqrt(haversine));
    }

    private static double ToRadians(double degrees) => degrees * (Math.PI / 180);
}
