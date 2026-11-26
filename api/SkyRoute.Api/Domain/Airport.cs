namespace SkyRoute.Api.Domain;

public record Airport(string Code, string City, string CountryCode, string TimeZoneId, double Latitude, double Longitude);
