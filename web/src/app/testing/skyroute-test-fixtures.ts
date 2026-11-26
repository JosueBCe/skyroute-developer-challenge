import { Airport, BookingConfirmation, FlightOffer } from '../shared/models/models';

export const airportFixture: Airport[] = [
  { code: 'JFK', city: 'New York', countryCode: 'US' },
  { code: 'LAX', city: 'Los Angeles', countryCode: 'US' },
  { code: 'SFO', city: 'San Francisco', countryCode: 'US' },
  { code: 'YYZ', city: 'Toronto', countryCode: 'CA' },
  { code: 'YVR', city: 'Vancouver', countryCode: 'CA' },
  { code: 'YUL', city: 'Montreal', countryCode: 'CA' },
];

export const offerFixture: FlightOffer[] = [
  {
    offerId: 'GA:GA108:JFK:YYZ:20991210:Economy',
    provider: 'GlobalAir',
    flightNumber: 'GA108',
    originCode: 'JFK',
    destinationCode: 'YYZ',
    departureAt: '2099-12-10T10:00:00-05:00',
    arrivalAt: '2099-12-10T12:40:00-05:00',
    durationMinutes: 160,
    cabinClass: 'Economy',
    pricePerPassenger: 182.5,
    totalPrice: 365,
    currency: 'USD',
  },
  {
    offerId: 'BW:BW204:JFK:YYZ:20991210:Economy',
    provider: 'BudgetWings',
    flightNumber: 'BW204',
    originCode: 'JFK',
    destinationCode: 'YYZ',
    departureAt: '2099-12-10T08:30:00-05:00',
    arrivalAt: '2099-12-10T10:20:00-05:00',
    durationMinutes: 110,
    cabinClass: 'Economy',
    pricePerPassenger: 211,
    totalPrice: 422,
    currency: 'USD',
  },
];

export const bookingConfirmation: BookingConfirmation = {
  bookingReference: 'SKY-4K7P9Q2A',
  passengerCount: 2,
  pricePerPassenger: 182.5,
  totalPrice: 365,
  currency: 'USD',
};
