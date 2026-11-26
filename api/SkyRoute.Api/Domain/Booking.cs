namespace SkyRoute.Api.Domain;

public record Booking(
    string Reference,
    string FullName,
    string Email,
    string DocumentNumber,
    string DocumentLabel,
    string OfferId,
    string Provider,
    string FlightNumber,
    string OriginCode,
    string DestinationCode,
    DateTimeOffset DepartureAt,
    DateTimeOffset ArrivalAt,
    int DurationMinutes,
    CabinClass CabinClass,
    int PassengerCount,
    decimal PricePerPassenger,
    decimal TotalPrice,
    DateTimeOffset CreatedAt);
