using SkyRoute.Api.Constants;

namespace SkyRoute.Api.Infrastructure.FlightProviders;

public class BudgetWingsProvider() : MockFlightProviderBase(
    ApiContractConstants.BudgetWingsProviderName,
    "BW",
    [
        new("BW082", new TimeOnly(7, 30), 10, 139.99m),
        new("BW311", new TimeOnly(13, 5), 30, 174.55m),
        new("BW520", new TimeOnly(19, 40), 50, 239.99m)
    ]);
