using SkyRoute.Api.Domain;

namespace SkyRoute.Api.Contracts;

public record BookingConfirmationResponse(
    string BookingReference,
    string FullName,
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
    string Currency,
    string DocumentLabel);
