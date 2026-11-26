using System.Collections.Concurrent;
using SkyRoute.Api.Domain;

using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Repositories.Implementations;

public class InMemoryBookingRepository : IBookingRepository
{
    private readonly ConcurrentDictionary<string, Booking> _bookings = new(StringComparer.OrdinalIgnoreCase);

    public bool TryAdd(Booking booking) => _bookings.TryAdd(booking.Reference, booking);
}
