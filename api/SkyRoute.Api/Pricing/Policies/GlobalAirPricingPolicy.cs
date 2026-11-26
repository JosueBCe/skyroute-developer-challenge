using SkyRoute.Api.Constants;
using Microsoft.Extensions.Options;
using SkyRoute.Api.Options;

namespace SkyRoute.Api.Pricing.Policies;

public class GlobalAirPricingPolicy(IOptions<FlightPricingOptions> pricingOptions) : IProviderPricingPolicy
{
    private readonly decimal _markupRate = pricingOptions.Value.GlobalAirMarkupRate!.Value;

    public string ProviderName => ApiContractConstants.GlobalAirProviderName;

    public decimal PricePerPassenger(decimal baseFare) =>
        Math.Round(baseFare * (1m + _markupRate), MoneyConstants.CurrencyDecimalPlaces, MoneyConstants.MidpointRoundingMode);
}
