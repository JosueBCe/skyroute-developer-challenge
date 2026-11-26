using SkyRoute.Api.Domain;

namespace SkyRoute.Api.Repositories.Interfaces;

public interface IAirportRepository
{
    IReadOnlyList<Airport> GetAll();
    Airport? Find(string? code);
    double DistanceInKilometers(Airport origin, Airport destination);
}
