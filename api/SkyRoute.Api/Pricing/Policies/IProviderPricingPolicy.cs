namespace SkyRoute.Api.Pricing.Policies;

public interface IProviderPricingPolicy
{
    string ProviderName { get; }
    decimal PricePerPassenger(decimal baseFare);
}
