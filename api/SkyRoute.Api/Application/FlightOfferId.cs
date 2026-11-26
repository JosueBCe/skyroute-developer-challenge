using System.Globalization;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Domain;

namespace SkyRoute.Api.Application;

public record FlightOfferCriteria(string Origin, string Destination, DateOnly DepartureDate, CabinClass CabinClass);

public static class FlightOfferId
{
    public static bool TryParse(string? offerId, out FlightOfferCriteria criteria)
    {
        criteria = default!;
        if (string.IsNullOrWhiteSpace(offerId) || offerId.Length > OfferIdConstants.MaximumLength)
            return false;

        var parts = offerId.Split(':', OfferIdConstants.SegmentCount, StringSplitOptions.None);
        if (parts.Length != OfferIdConstants.SegmentCount ||
            string.IsNullOrWhiteSpace(parts[0]) ||
            string.IsNullOrWhiteSpace(parts[1]) ||
            string.IsNullOrWhiteSpace(parts[2]) ||
            string.IsNullOrWhiteSpace(parts[3]) ||
            !DateOnly.TryParseExact(parts[4], "yyyyMMdd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date) ||
            !Enum.TryParse<CabinClass>(parts[5], ignoreCase: false, out var cabinClass) ||
            !Enum.IsDefined(cabinClass))
            return false;

        criteria = new FlightOfferCriteria(parts[2], parts[3], date, cabinClass);
        return true;
    }
}
