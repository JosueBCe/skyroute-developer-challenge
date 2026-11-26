using System.Globalization;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Domain;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Infrastructure.FlightProviders;

public abstract class MockFlightProviderBase : IFlightProvider
{
    private readonly IReadOnlyList<Schedule> _schedules;

    protected MockFlightProviderBase(string name, string code, IReadOnlyList<Schedule> schedules)
    {
        Name = name;
        Code = code;
        _schedules = schedules;
    }

    public string Name { get; }
    protected string Code { get; }

    public IReadOnlyList<MockFlight> Search(
        FlightSearchRequest request,
        Airport origin,
        Airport destination,
        IAirportRepository airportRepository)
    {
        var distance = airportRepository.DistanceInKilometers(origin, destination);
        var baseDuration = (int)Math.Ceiling(
            (distance / MockFlightConstants.AverageCruiseSpeedKilometersPerHour * MockFlightConstants.MinutesPerHour + MockFlightConstants.AirportOverheadMinutes) /
            MockFlightConstants.DurationRoundingMinutes) * MockFlightConstants.DurationRoundingMinutes;
        var cabinClass = request.CabinClass!.Value;
        var cabinFactor = cabinClass switch
        {
            CabinClass.Economy => MockFlightConstants.EconomyCabinFareMultiplier,
            CabinClass.Business => MockFlightConstants.BusinessCabinFareMultiplier,
            CabinClass.FirstClass => MockFlightConstants.FirstClassCabinFareMultiplier,
            _ => throw new ArgumentOutOfRangeException(nameof(request.CabinClass))
        };
        var routeFactor = string.Equals(origin.CountryCode, destination.CountryCode, StringComparison.Ordinal)
            ? 1m
            : MockFlightConstants.InternationalRouteFareMultiplier;

        var flights = new MockFlight[_schedules.Count];
        for (var index = 0; index < _schedules.Count; index++)
        {
            var schedule = _schedules[index];
            var duration = baseDuration + schedule.DurationAdjustmentMinutes;
            var departureLocal = request.DepartureDate.ToDateTime(schedule.DepartureTime, DateTimeKind.Unspecified);
            var departureZone = TimeZoneInfo.FindSystemTimeZoneById(origin.TimeZoneId);
            var arrivalZone = TimeZoneInfo.FindSystemTimeZoneById(destination.TimeZoneId);
            var departureAt = new DateTimeOffset(departureLocal, departureZone.GetUtcOffset(departureLocal));
            var arrivalAt = TimeZoneInfo.ConvertTime(departureAt.AddMinutes(duration), arrivalZone);
            var fare = Math.Round(schedule.BaseFare * cabinFactor * routeFactor, MoneyConstants.CurrencyDecimalPlaces, MoneyConstants.MidpointRoundingMode);
            var offerId = string.Join(
                ":",
                Code,
                schedule.FlightNumber,
                origin.Code,
                destination.Code,
                request.DepartureDate.ToString("yyyyMMdd", CultureInfo.InvariantCulture),
                cabinClass.ToString());

            flights[index] = new MockFlight(
                offerId,
                Name,
                schedule.FlightNumber,
                origin.Code,
                destination.Code,
                departureAt,
                arrivalAt,
                duration,
                cabinClass,
                fare);
        }

        return Array.AsReadOnly(flights);
    }

    protected record Schedule(string FlightNumber, TimeOnly DepartureTime, int DurationAdjustmentMinutes, decimal BaseFare);
}
