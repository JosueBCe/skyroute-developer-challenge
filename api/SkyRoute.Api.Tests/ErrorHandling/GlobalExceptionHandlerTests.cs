using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SkyRoute.Api.Application;
using SkyRoute.Api.Domain;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Tests.ErrorHandling;

public class GlobalExceptionHandlerTests
{
    private const string SecretFailureMessage = "distinctive private repository failure";

    [Fact]
    public async Task UnexpectedAirportFailureReturnsSanitizedProblemDetails()
    {
        using var factory = new WebApplicationFactory<FlightSearchService>().WithWebHostBuilder(builder =>
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IAirportRepository>();
                services.AddSingleton<IAirportRepository, ThrowingAirportRepository>();
            }));
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/airports");
        var responseBody = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        using var problem = JsonDocument.Parse(responseBody);
        Assert.Equal("An unexpected error occurred.", problem.RootElement.GetProperty("title").GetString());
        Assert.Equal("The request could not be completed.", problem.RootElement.GetProperty("detail").GetString());
        Assert.DoesNotContain(SecretFailureMessage, responseBody);
        Assert.DoesNotContain(nameof(InvalidOperationException), responseBody);
        Assert.DoesNotContain("StackTrace", responseBody, StringComparison.OrdinalIgnoreCase);
    }

    private class ThrowingAirportRepository : IAirportRepository
    {
        public IReadOnlyList<Airport> GetAll() => throw new InvalidOperationException(SecretFailureMessage);

        public Airport? Find(string? code) => throw new InvalidOperationException(SecretFailureMessage);

        public double DistanceInKilometers(Airport origin, Airport destination) => throw new InvalidOperationException(SecretFailureMessage);
    }
}
