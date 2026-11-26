using SkyRoute.Api.Contracts;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Infrastructure.FlightProviders;
using SkyRoute.Api.Pricing.Policies;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Application;

public class FlightSearchService(
    FlightSearchValidator validator,
    IEnumerable<IFlightProvider> providers,
    IEnumerable<IProviderPricingPolicy> pricingPolicies,
    IAirportRepository airportRepository)
{
    private readonly IReadOnlyDictionary<string, IProviderPricingPolicy> _pricingPolicies =
        pricingPolicies.ToDictionary(policy => policy.ProviderName, StringComparer.Ordinal);

    public IReadOnlyList<FlightOfferResponse> Search(FlightSearchRequest request)
    {
        var (origin, destination) = validator.Validate(request);
        var flights = new List<FlightOfferResponse>();
        foreach (var provider in providers)
        {
            if (!_pricingPolicies.TryGetValue(provider.Name, out var pricingPolicy))
                throw new InvalidOperationException($"No pricing policy is registered for {provider.Name}.");

            foreach (var flight in provider.Search(request, origin, destination, airportRepository))
            {
                var pricePerPassenger = pricingPolicy.PricePerPassenger(flight.BaseFare);
                flights.Add(new FlightOfferResponse(
                    flight.OfferId,
                    flight.Provider,
                    flight.FlightNumber,
                    flight.Origin,
                    flight.Destination,
                    flight.DepartureAt,
                    flight.ArrivalAt,
                    flight.DurationMinutes,
                    flight.CabinClass,
                    pricePerPassenger,
                    pricePerPassenger * request.Passengers,
                    ApiContractConstants.Currency));
            }
        }

        return Array.AsReadOnly(flights.ToArray());
    }

    public FlightOfferResponse? ResolveOffer(string? offerId, int passengerCount)
    {
        if (!FlightOfferId.TryParse(offerId, out var criteria))
            return null;

        var request = new FlightSearchRequest(
            criteria.Origin,
            criteria.Destination,
            criteria.DepartureDate,
            passengerCount,
            criteria.CabinClass);
        return Search(request).FirstOrDefault(offer =>
            string.Equals(offer.OfferId, offerId, StringComparison.Ordinal));
    }
}
