using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Application;

public class BookingValidator(IAirportRepository airportRepository)
{
    private static readonly Regex EmailPattern =
        new(@"^[^\s@]+@[^\s@]+\.[^\s@]+$", RegexOptions.CultureInvariant | RegexOptions.Compiled);
    private static readonly Regex PassportPattern =
        new(@"^[A-Z0-9]{6,12}$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant | RegexOptions.Compiled);
    private static readonly Regex NationalIdPattern =
        new(@"^[0-9]{5,12}$", RegexOptions.CultureInvariant | RegexOptions.Compiled);

    public string Validate(BookingPassenger? passenger, string originCode, string destinationCode)
    {
        if (passenger is null)
            throw new ValidationException("Passenger details are required.");
        if (string.IsNullOrWhiteSpace(passenger.FullName) || passenger.FullName.Trim().Length is < 2 or > 80)
            throw new ValidationException("Full name must contain 2 to 80 characters.");
        var email = passenger.Email?.Trim();
        if (string.IsNullOrWhiteSpace(email) ||
            email.Length > ApiContractConstants.MaximumEmailLength ||
            !EmailPattern.IsMatch(email))
            throw new ValidationException($"Enter a valid email address no longer than {ApiContractConstants.MaximumEmailLength} characters.");
        if (string.IsNullOrWhiteSpace(passenger.DocumentNumber))
            throw new ValidationException("Document number is required.");

        var origin = airportRepository.Find(originCode);
        var destination = airportRepository.Find(destinationCode);
        if (origin is null || destination is null)
            throw new ValidationException("Choose supported origin and destination airports.");
        if (string.Equals(origin.Code, destination.Code, StringComparison.OrdinalIgnoreCase))
            throw new ValidationException("Origin and destination must be different airports.");

        var isInternational = !string.Equals(origin.CountryCode, destination.CountryCode, StringComparison.Ordinal);
        var document = passenger.DocumentNumber.Trim();
        if (isInternational && !PassportPattern.IsMatch(document))
            throw new ValidationException("Passport number must be 6 to 12 letters or digits.");
        if (!isInternational && !NationalIdPattern.IsMatch(document))
            throw new ValidationException("National ID must contain 5 to 12 digits.");

        return isInternational ? "Passport Number" : "National ID";
    }
}
