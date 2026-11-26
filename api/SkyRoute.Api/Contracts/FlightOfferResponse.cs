using SkyRoute.Api.Domain;

namespace SkyRoute.Api.Contracts;

public record FlightOfferResponse(
    string OfferId,
    string Provider,
    string FlightNumber,
    string OriginCode,
    string DestinationCode,
    DateTimeOffset DepartureAt,
    DateTimeOffset ArrivalAt,
    int DurationMinutes,
    CabinClass CabinClass,
    decimal PricePerPassenger,
    decimal TotalPrice,
    string Currency);
