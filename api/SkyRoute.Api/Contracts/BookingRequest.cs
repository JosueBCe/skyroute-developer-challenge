namespace SkyRoute.Api.Contracts;

public record BookingRequest(string? OfferId, int PassengerCount, BookingPassenger? Passenger);
