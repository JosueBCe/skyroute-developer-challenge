using SkyRoute.Api.Domain;

namespace SkyRoute.Api.Contracts;

public record FlightSearchRequest(string? Origin, string? Destination, DateOnly DepartureDate, int Passengers, CabinClass? CabinClass);
