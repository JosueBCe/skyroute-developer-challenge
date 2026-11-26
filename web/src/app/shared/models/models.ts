export type CabinClass = 'Economy' | 'Business' | 'FirstClass';

export interface Airport {
  code: string;
  city: string;
  countryCode: string;
}

export interface FlightSearchRequest {
  origin: string;
  destination: string;
  departureDate: string;
  passengers: number;
  cabinClass: CabinClass;
}

export interface FlightOffer {
  offerId: string;
  provider: string;
  flightNumber: string;
  originCode: string;
  destinationCode: string;
  departureAt: string;
  arrivalAt: string;
  durationMinutes: number;
  cabinClass: CabinClass;
  pricePerPassenger: number;
  totalPrice: number;
  currency: string;
}

export interface BookingRequest {
  offerId: string;
  passengerCount: number;
  passenger: {
    fullName: string;
    email: string;
    documentNumber: string;
  };
}

export interface BookingConfirmation {
  bookingReference: string;
  passengerCount: number;
  pricePerPassenger: number;
  totalPrice: number;
  currency: string;
}

export type OfferSort = 'price-asc' | 'price-desc' | 'duration' | 'departure';
