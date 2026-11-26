using SkyRoute.Api.Domain;

namespace SkyRoute.Api.Repositories.Interfaces;

public interface IBookingRepository
{
    bool TryAdd(Booking booking);
}
