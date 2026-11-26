using System.ComponentModel.DataAnnotations;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Application;

public class FlightSearchValidator(IAirportRepository airportRepository, TimeProvider timeProvider)
{
    public (Domain.Airport Origin, Domain.Airport Destination) Validate(FlightSearchRequest request)
    {
        if (request is null)
            throw new ValidationException("Search criteria are required.");
        if (request.Passengers is < ApiContractConstants.MinimumPassengerCount or > ApiContractConstants.MaximumPassengerCount)
            throw new ValidationException($"Passenger count must be between {ApiContractConstants.MinimumPassengerCount} and {ApiContractConstants.MaximumPassengerCount}.");
        if (request.CabinClass is null || !Enum.IsDefined(request.CabinClass.Value))
            throw new ValidationException("Choose Economy, Business, or FirstClass cabin.");
        if (request.DepartureDate < DateOnly.FromDateTime(timeProvider.GetUtcNow().UtcDateTime))
            throw new ValidationException("Departure date must be today or later (UTC).");

        var origin = airportRepository.Find(request.Origin);
        if (origin is null)
            throw new ValidationException("Choose a supported origin airport.");
        var destination = airportRepository.Find(request.Destination);
        if (destination is null)
            throw new ValidationException("Choose a supported destination airport.");
        if (string.Equals(origin.Code, destination.Code, StringComparison.OrdinalIgnoreCase))
            throw new ValidationException("Origin and destination must be different airports.");

        return (origin, destination);
    }
}
