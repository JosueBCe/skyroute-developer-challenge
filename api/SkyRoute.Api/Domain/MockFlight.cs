namespace SkyRoute.Api.Domain;

public record MockFlight(
    string OfferId,
    string Provider,
    string FlightNumber,
    string Origin,
    string Destination,
    DateTimeOffset DepartureAt,
    DateTimeOffset ArrivalAt,
    int DurationMinutes,
    CabinClass CabinClass,
    decimal BaseFare);
