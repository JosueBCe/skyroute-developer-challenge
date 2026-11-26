using Microsoft.Extensions.Options;
using SkyRoute.Api.Application;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Domain;
using SkyRoute.Api.Infrastructure.FlightProviders;
using SkyRoute.Api.Options;
using SkyRoute.Api.Pricing.Policies;
using SkyRoute.Api.Repositories.Implementations;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Tests.Support;

internal static class TestServices
{
    public static IOptions<FlightPricingOptions> PricingOptions(decimal markupRate = 0.15m, decimal discountRate = 0.10m, decimal minimumFare = 29.99m) =>
        Microsoft.Extensions.Options.Options.Create(new FlightPricingOptions
        {
            GlobalAirMarkupRate = markupRate,
            BudgetWingsDiscountRate = discountRate,
            BudgetWingsMinimumFare = minimumFare
        });

    public static FlightSearchService CreateSearchService(IAirportRepository? airportRepository = null, TimeProvider? timeProvider = null)
    {
        airportRepository ??= new InMemoryAirportRepository();
        var validator = new FlightSearchValidator(airportRepository, timeProvider ?? TimeProvider.System);
        IFlightProvider[] providers = [new GlobalAirProvider(), new BudgetWingsProvider()];
        IProviderPricingPolicy[] policies = [new GlobalAirPricingPolicy(PricingOptions()), new BudgetWingsPricingPolicy(PricingOptions())];
        return new FlightSearchService(validator, providers, policies, airportRepository);
    }

    public static FlightSearchRequest SearchRequest(string origin, string destination, int passengers, CabinClass cabinClass = CabinClass.Economy) =>
        new(origin, destination, DateOnly.FromDateTime(DateTime.UtcNow).AddDays(14), passengers, cabinClass);
}

internal class FixedTimeProvider(DateTimeOffset instant) : TimeProvider
{
    public override DateTimeOffset GetUtcNow() => instant;
}

internal class RecordingBookingRepository : IBookingRepository
{
    public Booking? StoredBooking { get; private set; }

    public bool TryAdd(Booking booking)
    {
        StoredBooking = booking;
        return true;
    }
}
