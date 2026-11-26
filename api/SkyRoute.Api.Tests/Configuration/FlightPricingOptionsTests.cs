using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using SkyRoute.Api.Application;
using SkyRoute.Api.Options;

namespace SkyRoute.Api.Tests.Configuration;

public class FlightPricingOptionsTests
{
    [Theory]
    [InlineData(0.00, 0.00, 0.01)]
    [InlineData(1.00, 1.00, 10000.00)]
    public void ValidatesInclusivePricingBoundaries(decimal markupRate, decimal discountRate, decimal minimumFare)
    {
        var options = new FlightPricingOptions
        {
            GlobalAirMarkupRate = markupRate,
            BudgetWingsDiscountRate = discountRate,
            BudgetWingsMinimumFare = minimumFare
        };
        var validationResults = new List<ValidationResult>();

        var isValid = Validator.TryValidateObject(options, new ValidationContext(options), validationResults, validateAllProperties: true);

        Assert.True(isValid);
        Assert.Empty(validationResults);
    }

    [Theory]
    [InlineData(-0.01, 0.10, 29.99)]
    [InlineData(1.01, 0.10, 29.99)]
    [InlineData(0.15, -0.01, 29.99)]
    [InlineData(0.15, 1.01, 29.99)]
    [InlineData(0.15, 0.10, 0.00)]
    [InlineData(0.15, 0.10, 10000.01)]
    public void RejectsPricingValuesOutsideConfiguredBoundaries(decimal markupRate, decimal discountRate, decimal minimumFare)
    {
        var options = new FlightPricingOptions
        {
            GlobalAirMarkupRate = markupRate,
            BudgetWingsDiscountRate = discountRate,
            BudgetWingsMinimumFare = minimumFare
        };
        var validationResults = new List<ValidationResult>();

        var isValid = Validator.TryValidateObject(options, new ValidationContext(options), validationResults, validateAllProperties: true);

        Assert.False(isValid);
        Assert.NotEmpty(validationResults);
    }

    [Fact]
    public void RejectsMissingPricingConfigurationAtApiStartup()
    {
        using var factory = new WebApplicationFactory<FlightSearchService>().WithWebHostBuilder(builder =>
            builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(
                new Dictionary<string, string?>
                {
                    ["FlightPricing:GlobalAirMarkupRate"] = "1.01"
                })));

        var exception = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        Assert.Contains("GlobalAirMarkupRate", exception.ToString());
    }
}
