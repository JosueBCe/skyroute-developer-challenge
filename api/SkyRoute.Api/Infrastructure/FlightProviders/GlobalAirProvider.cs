using SkyRoute.Api.Constants;

namespace SkyRoute.Api.Infrastructure.FlightProviders;

public class GlobalAirProvider() : MockFlightProviderBase(
    ApiContractConstants.GlobalAirProviderName,
    "GA",
    [
        new("GA101", new TimeOnly(6, 35), 0, 189.70m),
        new("GA217", new TimeOnly(12, 10), 20, 229.95m),
        new("GA406", new TimeOnly(18, 20), 40, 276.35m)
    ]);
