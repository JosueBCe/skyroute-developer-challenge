using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using SkyRoute.Api.Application;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Tests.Support;

namespace SkyRoute.Api.Tests.Controllers;

public class BookingsControllerTests : IClassFixture<WebApplicationFactory<FlightSearchService>>
{
    private readonly HttpClient _client;

    public BookingsControllerTests(WebApplicationFactory<FlightSearchService> factory) => _client = factory.CreateClient();

    [Fact]
    public async Task BookingAccepts254CharacterEmailAndRejects255Characters()
    {
        var date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(14).ToString("yyyy-MM-dd");
        var searchResponse = await _client.GetAsync(
            $"/api/flights/search?origin=JFK&destination=LAX&departureDate={date}&passengers=1&cabinClass=Economy");
        Assert.Equal(HttpStatusCode.OK, searchResponse.StatusCode);
        var offers = await searchResponse.Content.ReadFromJsonAsync<FlightOfferResponse[]>(ApiHttpTestSupport.ResponseJsonOptions);
        Assert.NotNull(offers);
        var offer = offers.First(candidate => candidate.Provider == "GlobalAir");

        var email254 = new string('a', 64) + "@" + new string('b', 63) + "." + new string('c', 63) + "." + new string('d', 61);
        var email255 = new string('a', 64) + "@" + new string('b', 63) + "." + new string('c', 63) + "." + new string('d', 62);
        Assert.Equal(254, email254.Length);
        Assert.Equal(255, email255.Length);

        var accepted = await _client.PostAsJsonAsync("/api/bookings", new BookingRequest(
            offer.OfferId,
            1,
            new BookingPassenger("Jordan Lee", email254, "12345")));
        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);

        var rejected = await _client.PostAsJsonAsync("/api/bookings", new BookingRequest(
            offer.OfferId,
            1,
            new BookingPassenger("Jordan Lee", email255, "12345")));
        Assert.Equal(HttpStatusCode.BadRequest, rejected.StatusCode);
    }

    [Fact]
    public async Task FirstClassOfferBooksAtMaximumLengthAndControllerRejectsInvalidIdAndDocument()
    {
        var date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(14).ToString("yyyy-MM-dd");
        var searchUrl =
            $"/api/flights/search?origin=JFK&destination=LAX&departureDate={date}&passengers=1&cabinClass=FirstClass";
        var validSearch = await _client.GetAsync(searchUrl);

        Assert.Equal(HttpStatusCode.OK, validSearch.StatusCode);
        var offers = await validSearch.Content.ReadFromJsonAsync<FlightOfferResponse[]>(ApiHttpTestSupport.ResponseJsonOptions);
        Assert.NotNull(offers);
        Assert.NotEmpty(offers);
        Assert.All(offers, offer => Assert.Equal(36, offer.OfferId.Length));
        Assert.Contains(offers, candidate => candidate.Provider == "GlobalAir");
        var offer = offers.First(candidate => candidate.Provider == "GlobalAir");
        Assert.Equal("FirstClass", offer.CabinClass.ToString());
        Assert.Equal(offer.PricePerPassenger, offer.TotalPrice);
        Assert.Equal(offer.DurationMinutes, (int)(offer.ArrivalAt - offer.DepartureAt).TotalMinutes);

        var validRequest = new BookingRequest(
            offer.OfferId,
            1,
            new BookingPassenger("Jordan Lee", "jordan@example.com", "12345"));
        var validBooking = await _client.PostAsJsonAsync("/api/bookings", validRequest);

        Assert.Equal(HttpStatusCode.OK, validBooking.StatusCode);
        using (var body = await JsonDocument.ParseAsync(await validBooking.Content.ReadAsStreamAsync()))
        {
            var confirmation = body.RootElement;
            Assert.Matches("^SKY-[A-F0-9]{8}$", confirmation.GetProperty("bookingReference").GetString());
            Assert.Equal(offer.PricePerPassenger, confirmation.GetProperty("pricePerPassenger").GetDecimal());
            Assert.Equal(offer.PricePerPassenger, confirmation.GetProperty("totalPrice").GetDecimal());
            Assert.Equal("National ID", confirmation.GetProperty("documentLabel").GetString());
        }

        var tooLongIdRequest = validRequest with { OfferId = offer.OfferId + "X" };
        var invalidIdBooking = await _client.PostAsJsonAsync("/api/bookings", tooLongIdRequest);
        Assert.Equal(HttpStatusCode.NotFound, invalidIdBooking.StatusCode);

        var unicodeIdRequest = validRequest with
        {
            Passenger = new BookingPassenger("Jordan Lee", "jordan@example.com", "١٢٣٤٥")
        };
        var invalidDocumentBooking = await _client.PostAsJsonAsync("/api/bookings", unicodeIdRequest);
        Assert.Equal(HttpStatusCode.BadRequest, invalidDocumentBooking.StatusCode);

        var invalidSearch = await _client.GetAsync(searchUrl.Replace("passengers=1", "passengers=0"));
        Assert.Equal(HttpStatusCode.BadRequest, invalidSearch.StatusCode);
    }
}
