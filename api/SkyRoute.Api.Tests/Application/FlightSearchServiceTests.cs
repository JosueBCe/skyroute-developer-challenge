using System.ComponentModel.DataAnnotations;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Domain;
using SkyRoute.Api.Repositories.Implementations;
using SkyRoute.Api.Tests.Support;

namespace SkyRoute.Api.Tests.Application;

public class FlightSearchServiceTests
{
    [Fact]
    public void SupportedSearchReturnsBothProvidersAndPassengerTotals()
    {
        var service = TestServices.CreateSearchService();
        var offers = service.Search(TestServices.SearchRequest("JFK", "YVR", 3));

        Assert.Equal(6, offers.Count);
        Assert.Contains(offers, offer => offer.Provider == "GlobalAir");
        Assert.Contains(offers, offer => offer.Provider == "BudgetWings");
        Assert.All(offers, offer =>
        {
            Assert.Equal(offer.PricePerPassenger * 3, offer.TotalPrice);
            Assert.Equal("USD", offer.Currency);
            Assert.Equal(offer.DurationMinutes, (int)(offer.ArrivalAt - offer.DepartureAt).TotalMinutes);
        });
    }

    [Fact]
    public void CrossZoneArrivalPreservesTheAdvertisedElapsedDuration()
    {
        var service = TestServices.CreateSearchService();
        var offers = service.Search(TestServices.SearchRequest("JFK", "LAX", 2));

        Assert.NotEmpty(offers);
        Assert.Contains(offers, offer => offer.DepartureAt.Offset != offer.ArrivalAt.Offset);
        Assert.All(offers, offer =>
            Assert.Equal(offer.DurationMinutes, (int)(offer.ArrivalAt - offer.DepartureAt).TotalMinutes));
    }

    [Fact]
    public void InMemoryAirportRepositoryHasSixAirportsAcrossTwoCountries()
    {
        var airports = new InMemoryAirportRepository().GetAll();

        Assert.True(airports.Count >= 6);
        Assert.True(airports.Select(airport => airport.CountryCode).Distinct().Count() >= 2);
    }

    [Fact]
    public void SearchDateBoundaryUsesUtcCalendarDate()
    {
        var now = new DateTimeOffset(2026, 12, 10, 1, 30, 0, TimeSpan.Zero);
        var service = TestServices.CreateSearchService(timeProvider: new FixedTimeProvider(now));

        Assert.Throws<ValidationException>(() => service.Search(new FlightSearchRequest(
            "JFK", "YYZ", new DateOnly(2026, 12, 9), 1, CabinClass.Economy)));
        Assert.NotEmpty(service.Search(new FlightSearchRequest(
            "JFK", "YYZ", new DateOnly(2026, 12, 10), 1, CabinClass.Economy)));
        Assert.NotEmpty(service.Search(new FlightSearchRequest(
            "JFK", "YYZ", new DateOnly(2026, 12, 11), 1, CabinClass.Economy)));
    }

    [Fact]
    public void SearchRejectsSameAirportUnsupportedAirportInvalidDateAndPassengerCount()
    {
        var service = TestServices.CreateSearchService();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        Assert.Throws<ValidationException>(() =>
            service.Search(TestServices.SearchRequest("JFK", "JFK", 1)));
        Assert.Throws<ValidationException>(() =>
            service.Search(TestServices.SearchRequest("XXX", "YYZ", 1)));
        Assert.Throws<ValidationException>(() =>
            service.Search(new FlightSearchRequest("JFK", "YYZ", today.AddDays(-1), 1, CabinClass.Economy)));
        Assert.Throws<ValidationException>(() =>
            service.Search(TestServices.SearchRequest("JFK", "YYZ", 0)));
        Assert.Throws<ValidationException>(() =>
            service.Search(TestServices.SearchRequest("JFK", "YYZ", 10)));
    }

    [Fact]
    public void OfferIdResolvesRouteDateAndCabinAndRecalculatesPassengerTotal()
    {
        var service = TestServices.CreateSearchService();
        var criteria = TestServices.SearchRequest("JFK", "YVR", 1, CabinClass.Business);
        var originalOffer = service.Search(criteria).First();

        var resolved = service.ResolveOffer(originalOffer.OfferId, 3);

        Assert.NotNull(resolved);
        Assert.Equal(originalOffer.OfferId, resolved.OfferId);
        Assert.Equal(CabinClass.Business, resolved.CabinClass);
        Assert.Equal(originalOffer.PricePerPassenger, resolved.PricePerPassenger);
        Assert.Equal(originalOffer.PricePerPassenger * 3, resolved.TotalPrice);
    }
}
