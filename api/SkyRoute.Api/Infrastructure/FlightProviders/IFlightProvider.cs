using SkyRoute.Api.Contracts;
using SkyRoute.Api.Domain;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Infrastructure.FlightProviders;

public interface IFlightProvider
{
    string Name { get; }
    IReadOnlyList<MockFlight> Search(FlightSearchRequest request, Airport origin, Airport destination, IAirportRepository airportRepository);
}
