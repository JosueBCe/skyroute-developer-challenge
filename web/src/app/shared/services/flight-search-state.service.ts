import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  Airport,
  BookingConfirmation,
  BookingRequest,
  FlightOffer,
  FlightSearchRequest,
  OfferSort,
} from '../models/models';
import { SkyRouteApiService } from './skyroute-api.service';
import { MIN_PASSENGERS } from '../validation/flight-search-validation';

function readableError(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;

  const body: unknown = error.error;
  if (typeof body === 'object' && body !== null) {
    const problem = body as { detail?: unknown; title?: unknown; errors?: Record<string, unknown> };
    if (typeof problem.detail === 'string' && problem.detail.trim()) return problem.detail;
    if (problem.errors) {
      const messages = Object.values(problem.errors).flatMap((value) =>
        Array.isArray(value) ? value : [value],
      );
      const firstMessage = messages.find((value): value is string => typeof value === 'string');
      if (firstMessage) return firstMessage;
    }
    if (typeof problem.title === 'string' && problem.title.trim()) return problem.title;
  }

  return error.status >= 500
    ? 'The SkyRoute service is having trouble. Please try again shortly.'
    : 'We could not complete that request. Please review the details and try again.';
}

@Injectable({ providedIn: 'root' })
export class FlightSearchStateService {
  private readonly api = inject(SkyRouteApiService);
  private airportsRequested = false;

  readonly airports = signal<Airport[]>([]);
  readonly airportsLoading = signal(false);
  readonly airportError = signal<string | null>(null);
  readonly searchRequest = signal<FlightSearchRequest | null>(null);
  readonly passengerCount = computed(() => this.searchRequest()?.passengers ?? MIN_PASSENGERS);
  readonly searching = signal(false);
  readonly searchError = signal<string | null>(null);
  readonly offers = signal<FlightOffer[]>([]);
  readonly hasSearched = signal(false);
  readonly sortBy = signal<OfferSort>('price-asc');
  readonly selectedOffer = signal<FlightOffer | null>(null);
  readonly bookingLoading = signal(false);
  readonly bookingError = signal<string | null>(null);
  readonly bookingConfirmation = signal<BookingConfirmation | null>(null);
  readonly routeNotice = signal<string | null>(null);

  readonly sortedOffers = computed(() => {
    const sortBy = this.sortBy();
    return [...this.offers()].sort((left, right) => {
      switch (sortBy) {
        case 'price-asc':
          return left.totalPrice - right.totalPrice;
        case 'price-desc':
          return right.totalPrice - left.totalPrice;
        case 'duration':
          return left.durationMinutes - right.durationMinutes;
        case 'departure':
          return Date.parse(left.departureAt) - Date.parse(right.departureAt);
      }
    });
  });

  readonly showEmptyState = computed(
    () =>
      this.hasSearched() && !this.searching() && !this.searchError() && this.offers().length === 0,
  );

  readonly routeIsInternational = computed(() => {
    const offer = this.selectedOffer();
    if (!offer) return false;
    const airports = this.airports();
    const origin = airports.find((airport) => airport.code === offer.originCode);
    const destination = airports.find((airport) => airport.code === offer.destinationCode);
    return !!origin && !!destination && origin.countryCode !== destination.countryCode;
  });

  readonly documentLabel = computed(() =>
    this.routeIsInternational() ? 'Passport Number' : 'National ID',
  );

  async loadAirports(): Promise<void> {
    if (this.airportsRequested || this.airportsLoading()) return;

    this.airportsLoading.set(true);
    this.airportError.set(null);
    try {
      this.airports.set(await firstValueFrom(this.api.getAirports()));
      this.airportsRequested = true;
    } catch (error) {
      this.airportError.set(
        readableError(error, 'Airport options could not be loaded. Please retry.'),
      );
    } finally {
      this.airportsLoading.set(false);
    }
  }

  async searchFlights(request: FlightSearchRequest): Promise<void> {
    this.searchRequest.set(request);
    this.hasSearched.set(true);
    this.searching.set(true);
    this.searchError.set(null);
    this.routeNotice.set(null);
    this.offers.set([]);
    this.selectedOffer.set(null);
    this.bookingConfirmation.set(null);
    this.bookingError.set(null);

    try {
      this.offers.set(await firstValueFrom(this.api.searchFlights(request)));
    } catch (error) {
      this.searchError.set(readableError(error, 'Flights could not be loaded. Please try again.'));
    } finally {
      this.searching.set(false);
    }
  }

  setSort(sortBy: OfferSort): void {
    this.sortBy.set(sortBy);
  }

  selectOffer(offer: FlightOffer): void {
    this.selectedOffer.set(offer);
    this.bookingConfirmation.set(null);
    this.bookingError.set(null);
  }

  returnToSearch(): void {
    this.selectedOffer.set(null);
    this.bookingConfirmation.set(null);
    this.bookingError.set(null);
  }

  setRouteNotice(message: string): void {
    this.routeNotice.set(message);
  }

  dismissRouteNotice(): void {
    this.routeNotice.set(null);
  }

  async createBooking(passenger: BookingRequest['passenger']): Promise<void> {
    const offer = this.selectedOffer();
    if (!offer) return;

    const request: BookingRequest = {
      offerId: offer.offerId,
      passengerCount: this.passengerCount(),
      passenger: {
        fullName: passenger.fullName.trim(),
        email: passenger.email.trim(),
        documentNumber: passenger.documentNumber.trim(),
      },
    };

    this.bookingLoading.set(true);
    this.bookingError.set(null);
    try {
      this.bookingConfirmation.set(await firstValueFrom(this.api.createBooking(request)));
    } catch (error) {
      this.bookingError.set(
        readableError(error, 'Your booking could not be created. Please try again.'),
      );
    } finally {
      this.bookingLoading.set(false);
    }
  }
}
