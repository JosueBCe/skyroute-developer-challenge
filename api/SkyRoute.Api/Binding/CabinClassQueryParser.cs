using SkyRoute.Api.Domain;

namespace SkyRoute.Api.Binding;

public static class CabinClassQueryParser
{
    public static bool TryParse(string? value, out CabinClass cabinClass)
    {
        var text = value?.Trim();
        if (string.Equals(text, nameof(CabinClass.Economy), StringComparison.OrdinalIgnoreCase))
        {
            cabinClass = CabinClass.Economy;
            return true;
        }

        if (string.Equals(text, nameof(CabinClass.Business), StringComparison.OrdinalIgnoreCase))
        {
            cabinClass = CabinClass.Business;
            return true;
        }

        if (string.Equals(text, nameof(CabinClass.FirstClass), StringComparison.OrdinalIgnoreCase))
        {
            cabinClass = CabinClass.FirstClass;
            return true;
        }

        cabinClass = default;
        return false;
    }
}
