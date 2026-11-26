using SkyRoute.Api.Constants;
using Microsoft.Extensions.Options;
using SkyRoute.Api.Options;

namespace SkyRoute.Api.Pricing.Policies;

public class BudgetWingsPricingPolicy(IOptions<FlightPricingOptions> pricingOptions) : IProviderPricingPolicy
{
    private readonly decimal _discountRate = pricingOptions.Value.BudgetWingsDiscountRate!.Value;
    private readonly decimal _minimumFare = pricingOptions.Value.BudgetWingsMinimumFare!.Value;

    public string ProviderName => ApiContractConstants.BudgetWingsProviderName;

    public decimal PricePerPassenger(decimal baseFare) =>
        Math.Max(Math.Round(baseFare * (1m - _discountRate), MoneyConstants.CurrencyDecimalPlaces, MoneyConstants.MidpointRoundingMode), _minimumFare);
}
