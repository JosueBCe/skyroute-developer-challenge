import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingPageComponent } from './booking-page.component';
import {
  createSkyRouteTestContext,
  openSearch as openSearchInContext,
  searchWith as searchWithInContext,
  setSearchForm as setSearchFormForPage,
  SkyRouteTestContext,
} from '../../testing/skyroute-test-support';
import {
  airportFixture,
  bookingConfirmation,
  offerFixture,
} from '../../testing/skyroute-test-fixtures';
import { CabinClass, FlightOffer } from '../../shared/models/models';
import { FlightSearchStateService } from '../../shared/services/flight-search-state.service';
import { SearchPageComponent } from '../search/search-page.component';

describe('BookingPageComponent', () => {
  let context: SkyRouteTestContext;
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let router: Router;
  let state: FlightSearchStateService;

  beforeEach(async () => {
    context = await createSkyRouteTestContext();
    ({ harness, http, router, state } = context);
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  async function openSearch(): Promise<SearchPageComponent> {
    return openSearchInContext(context);
  }

  function setSearchForm(page: SearchPageComponent, cabinClass: CabinClass = 'Economy'): void {
    setSearchFormForPage(page, cabinClass);
  }

  async function searchWith(
    page: SearchPageComponent,
    cabinClass: CabinClass = 'Economy',
    offers: FlightOffer[] = offerFixture,
  ): Promise<void> {
    return searchWithInContext(context, page, cabinClass, offers);
  }
  it('validates route-specific documents and rejects Unicode digits for a domestic National ID', async () => {
    await openSearch();
    const domesticOffer: FlightOffer = {
      ...offerFixture[0],
      offerId: 'GA:GA108:JFK:LAX:20991210:Economy',
      destinationCode: 'LAX',
    };
    state.selectOffer(domesticOffer);
    const booking = await harness.navigateByUrl('/booking', BookingPageComponent);
    harness.fixture.detectChanges();

    expect(state.documentLabel()).toBe('National ID');
    expect(harness.routeNativeElement?.textContent).toContain('National ID');
    booking.bookingForm.controls.documentNumber.setValue('1234');
    expect(booking.bookingForm.controls.documentNumber.invalid).toBe(true);
    booking.bookingForm.controls.documentNumber.setValue('١٢٣٤٥٦');
    expect(booking.bookingForm.controls.documentNumber.invalid).toBe(true);
    booking.bookingForm.controls.documentNumber.setValue('12345');
    expect(booking.bookingForm.controls.documentNumber.valid).toBe(true);
  });
  it('enforces the 254-character email boundary in the checkout form', async () => {
    await openSearch();
    state.selectOffer(offerFixture[0]);
    const booking = await harness.navigateByUrl('/booking', BookingPageComponent);
    harness.fixture.detectChanges();

    const email = booking.bookingForm.controls.email;
    const email254 = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}`;
    const email255 = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(62)}`;
    expect(email254).toHaveLength(254);
    expect(email255).toHaveLength(255);

    email.setValue(email254);
    expect(email.valid).toBe(true);
    email.setValue(email255);
    expect(email.invalid).toBe(true);
    expect(email.errors?.['maxlength']).toEqual({ requiredLength: 254, actualLength: 255 });
    booking.bookingForm.controls.fullName.setValue('Taylor Morgan');
    booking.bookingForm.controls.documentNumber.setValue('AB123456');
    await booking.createBooking();
    http.expectNone('/api/bookings');

    const emailInput = harness.routeNativeElement?.querySelector('#email') as HTMLInputElement;
    expect(emailInput.maxLength).toBe(254);
    email.markAsTouched();
    harness.fixture.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Use 254 characters or fewer.');
  });
  it('shows booking failure details and clears the submitting state', async () => {
    await openSearch();
    state.selectOffer(offerFixture[0]);
    const booking = await harness.navigateByUrl('/booking', BookingPageComponent);
    booking.bookingForm.setValue({
      fullName: 'Taylor Morgan',
      email: 'taylor@example.com',
      documentNumber: 'AB123456',
    });
    const pending = booking.createBooking();
    http
      .expectOne('/api/bookings')
      .flush(
        { detail: 'Reservation service is temporarily unavailable' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    await pending;
    harness.fixture.detectChanges();

    expect(state.bookingError()).toBe('Reservation service is temporarily unavailable');
    expect(state.bookingLoading()).toBe(false);
    expect(harness.routeNativeElement?.querySelector('[role="alert"]')?.textContent).toContain(
      'Reservation service is temporarily unavailable',
    );
  });
  it('books an international offer, confirms server pricing, then returns with results and sort restored', async () => {
    const search = await openSearch();
    await searchWith(search);
    search.sortControl.setValue('price-desc');
    harness.fixture.detectChanges();
    await harness.fixture.whenStable();
    const selectedOffer = state.sortedOffers()[0];
    expect(selectedOffer.flightNumber).toBe('BW204');

    search.chooseFlight(selectedOffer);
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(router.url).toBe('/booking');
    const booking = harness.routeDebugElement?.componentInstance as BookingPageComponent;
    expect(state.passengerCount()).toBe(2);
    expect(harness.routeNativeElement?.querySelectorAll('.offer-card')).toHaveLength(0);
    expect(harness.routeNativeElement?.textContent).toContain('Passport Number');
    expect(harness.routeNativeElement?.textContent).toContain('422.00');

    booking.bookingForm.setValue({
      fullName: 'Taylor Morgan',
      email: 'taylor@example.com',
      documentNumber: 'AB!123',
    });
    await booking.createBooking();
    expect(booking.bookingForm.controls.documentNumber.invalid).toBe(true);
    http.expectNone('/api/bookings');

    booking.bookingForm.controls.documentNumber.setValue('AB123456');
    const pending = booking.createBooking();
    const request = http.expectOne('/api/bookings');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      offerId: selectedOffer.offerId,
      passengerCount: 2,
      passenger: {
        fullName: 'Taylor Morgan',
        email: 'taylor@example.com',
        documentNumber: 'AB123456',
      },
    });
    expect(request.request.body.price).toBeUndefined();
    request.flush({
      ...bookingConfirmation,
      pricePerPassenger: selectedOffer.pricePerPassenger,
      totalPrice: selectedOffer.pricePerPassenger * 2,
    });
    await pending;
    harness.fixture.detectChanges();
    expect(state.bookingConfirmation()?.bookingReference).toBe('SKY-4K7P9Q2A');
    expect(harness.routeNativeElement?.textContent).toContain('SKY-4K7P9Q2A');
    expect(harness.routeNativeElement?.textContent).toContain('422.00');

    booking.backToFlights();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(router.url).toBe('/');
    const restoredSearch = harness.routeDebugElement?.componentInstance as SearchPageComponent;
    expect(state.offers()).toHaveLength(2);
    expect(restoredSearch.sortControl.value).toBe('price-desc');
    expect(state.sortedOffers()[0].flightNumber).toBe('BW204');
    expect(harness.routeNativeElement?.querySelectorAll('.offer-card')).toHaveLength(2);
    http.expectNone((candidate) => candidate.url === '/api/flights/search');
  });
});
