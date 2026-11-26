using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using SkyRoute.Api.Application;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Tests.Support;

namespace SkyRoute.Api.Tests.Controllers;

public class FlightsControllerTests : IClassFixture<WebApplicationFactory<FlightSearchService>>
{
    private readonly HttpClient _client;

    public FlightsControllerTests(WebApplicationFactory<FlightSearchService> factory) => _client = factory.CreateClient();

    [Theory]
    [InlineData("Economy")]
    [InlineData("Business")]
    [InlineData("FirstClass")]
    public async Task SearchAcceptsNamedCabinValues(string cabinClass)
    {
        var date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(14).ToString("yyyy-MM-dd");
        var response = await _client.GetAsync(
            $"/api/flights/search?origin=JFK&destination=LAX&departureDate={date}&passengers=1&cabinClass={cabinClass}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var offers = await response.Content.ReadFromJsonAsync<FlightOfferResponse[]>(ApiHttpTestSupport.ResponseJsonOptions);
        Assert.NotNull(offers);
        Assert.NotEmpty(offers);
        Assert.All(offers, offer => Assert.Equal(cabinClass, offer.CabinClass.ToString()));
    }

    [Theory]
    [InlineData("0")]
    [InlineData("1")]
    [InlineData("2")]
    public async Task SearchRejectsNumericCabinValues(string cabinClass)
    {
        var date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(14).ToString("yyyy-MM-dd");
        var response = await _client.GetAsync(
            $"/api/flights/search?origin=JFK&destination=LAX&departureDate={date}&passengers=1&cabinClass={cabinClass}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
