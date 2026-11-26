using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using SkyRoute.Api.Constants;
using SkyRoute.Api.Contracts;
using SkyRoute.Api.Domain;
using SkyRoute.Api.Repositories.Interfaces;

namespace SkyRoute.Api.Application;

public class BookingService(FlightSearchService flightSearchService, BookingValidator validator, IBookingRepository bookingRepository, TimeProvider timeProvider)
{
    public BookingConfirmationResponse Create(BookingRequest request)
    {
        if (request.PassengerCount is < ApiContractConstants.MinimumPassengerCount or > ApiContractConstants.MaximumPassengerCount)
            throw new ValidationException($"Passenger count must be between {ApiContractConstants.MinimumPassengerCount} and {ApiContractConstants.MaximumPassengerCount}.");

        var offer = flightSearchService.ResolveOffer(request.OfferId, request.PassengerCount);
        if (offer is null)
            throw new OfferNotFoundException("The selected flight offer was not found. Search again and choose an available offer.");

        var documentLabel = validator.Validate(request.Passenger, offer.OriginCode, offer.DestinationCode);
        var passenger = request.Passenger!;

        for (var attempt = 0; attempt < 3; attempt++)
        {
            var reference = $"SKY-{RandomNumberGenerator.GetHexString(8)}";
            var booking = new Booking(
                reference,
                passenger.FullName!.Trim(),
                passenger.Email!.Trim(),
                passenger.DocumentNumber!.Trim(),
                documentLabel,
                offer.OfferId,
                offer.Provider,
                offer.FlightNumber,
                offer.OriginCode,
                offer.DestinationCode,
                offer.DepartureAt,
                offer.ArrivalAt,
                offer.DurationMinutes,
                offer.CabinClass,
                request.PassengerCount,
                offer.PricePerPassenger,
                offer.PricePerPassenger * request.PassengerCount,
                timeProvider.GetUtcNow());
            if (bookingRepository.TryAdd(booking))
                return ToResponse(booking);
        }

        throw new InvalidOperationException("Could not allocate a unique booking reference.");
    }

    private static BookingConfirmationResponse ToResponse(Booking booking) =>
        new(
            booking.Reference,
            booking.FullName,
            booking.Provider,
            booking.FlightNumber,
            booking.OriginCode,
            booking.DestinationCode,
            booking.DepartureAt,
            booking.ArrivalAt,
            booking.DurationMinutes,
            booking.CabinClass,
            booking.PassengerCount,
            booking.PricePerPassenger,
            booking.TotalPrice,
            ApiContractConstants.Currency,
            booking.DocumentLabel);
}
