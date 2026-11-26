using System.ComponentModel.DataAnnotations;
using SkyRoute.Api.Application;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Domain;
using SkyRoute.Api.Repositories.Implementations;
using SkyRoute.Api.Repositories.Interfaces;
using SkyRoute.Api.Tests.Support;

namespace SkyRoute.Api.Tests.Application;

public class BookingServiceTests
{
    [Fact]
    public void BookingUsesRouteDependentDocumentRuleAndStoresServerCalculatedBreakdown()
    {
        var airportRepository = new InMemoryAirportRepository();
        var search = TestServices.CreateSearchService(airportRepository);
        var offer = search.Search(TestServices.SearchRequest("JFK", "YYZ", 1)).First();
        var repository = new RecordingBookingRepository();
        var service = new BookingService(search, new BookingValidator(airportRepository), repository, TimeProvider.System);

        var confirmation = service.Create(new BookingRequest(
            offer.OfferId,
            2,
            new BookingPassenger("Jordan Lee", "jordan@example.com", "P1234567")));

        Assert.StartsWith("SKY-", confirmation.BookingReference);
        Assert.Equal("Passport Number", confirmation.DocumentLabel);
        Assert.Equal(2, confirmation.PassengerCount);
        Assert.Equal(confirmation.PricePerPassenger * 2, confirmation.TotalPrice);
        Assert.NotNull(repository.StoredBooking);
        Assert.Equal(confirmation.BookingReference, repository.StoredBooking.Reference);
        Assert.Equal(confirmation.PricePerPassenger, repository.StoredBooking.PricePerPassenger);
        Assert.Equal(confirmation.TotalPrice, repository.StoredBooking.TotalPrice);
        Assert.Equal(2, repository.StoredBooking.PassengerCount);
    }

    [Fact]
    public void BookingUsesNationalIdForSameCountryRouteAndRejectsPassportFormat()
    {
        var airportRepository = new InMemoryAirportRepository();
        var search = TestServices.CreateSearchService(airportRepository);
        var offer = search.Search(TestServices.SearchRequest("JFK", "LAX", 1)).First();
        var service = new BookingService(search, new BookingValidator(airportRepository), new InMemoryBookingRepository(), TimeProvider.System);

        var confirmation = service.Create(new BookingRequest(
            offer.OfferId,
            1,
            new BookingPassenger("Jordan Lee", "jordan@example.com", "123456789")));

        Assert.Equal("National ID", confirmation.DocumentLabel);
        Assert.Throws<ValidationException>(() =>
            service.Create(new BookingRequest(
                offer.OfferId,
                1,
                new BookingPassenger("Jordan Lee", "jordan@example.com", "P1234567"))));
    }

    [Fact]
    public void InternationalBookingRejectsNationalIdInsteadOfPassport()
    {
        var airportRepository = new InMemoryAirportRepository();
        var search = TestServices.CreateSearchService(airportRepository);
        var offer = search.Search(TestServices.SearchRequest("JFK", "YYZ", 1)).First();
        var validator = new BookingValidator(airportRepository);

        Assert.Throws<ValidationException>(() =>
            validator.Validate(new BookingPassenger("Jordan Lee", "jordan@example.com", "12345"), offer.OriginCode, offer.DestinationCode));
    }

    [Fact]
    public void DomesticBookingRejectsUnicodeDigitsForNationalId()
    {
        var airportRepository = new InMemoryAirportRepository();
        var validator = new BookingValidator(airportRepository);

        Assert.Throws<ValidationException>(() =>
            validator.Validate(new BookingPassenger("Jordan Lee", "jordan@example.com", "١٢٣٤٥٦"), "JFK", "LAX"));
    }

    [Fact]
    public void BookingRejectsUnknownOrTamperedOfferId()
    {
        var airportRepository = new InMemoryAirportRepository();
        var search = TestServices.CreateSearchService(airportRepository);
        var service = new BookingService(search, new BookingValidator(airportRepository), new InMemoryBookingRepository(), TimeProvider.System);

        var currentOffer = search.Search(TestServices.SearchRequest("JFK", "YYZ", 1, CabinClass.FirstClass)).First();
        Assert.Equal(36, currentOffer.OfferId.Length);
        Assert.NotNull(search.ResolveOffer(currentOffer.OfferId, 1));
        Assert.Null(search.ResolveOffer(currentOffer.OfferId + "X", 1));
        Assert.Throws<OfferNotFoundException>(() =>
            service.Create(new BookingRequest(
                currentOffer.OfferId + "X",
                1,
                new BookingPassenger("Jordan Lee", "jordan@example.com", "P1234567"))));
    }
}
