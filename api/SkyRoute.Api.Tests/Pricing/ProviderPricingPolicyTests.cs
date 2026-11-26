using SkyRoute.Api.Tests.Support;
using SkyRoute.Api.Pricing.Policies;

namespace SkyRoute.Api.Tests.Pricing;

public class ProviderPricingPolicyTests
{
    [Fact]
    public void GlobalAirAppliesMarkupAndRoundsMidpointsAwayFromZero()
    {
        var policy = new GlobalAirPricingPolicy(TestServices.PricingOptions());

        Assert.Equal(115.03m, policy.PricePerPassenger(100.025m));
        Assert.Equal(0.12m, policy.PricePerPassenger(0.10m));
    }

    [Fact]
    public void BudgetWingsDiscountsBaseFareRoundsAndAppliesMinimum()
    {
        var policy = new BudgetWingsPricingPolicy(TestServices.PricingOptions());

        Assert.Equal(90.00m, policy.PricePerPassenger(100.00m));
        Assert.Equal(30.02m, policy.PricePerPassenger(33.35m));
        Assert.Equal(29.99m, policy.PricePerPassenger(20.00m));
    }
}
