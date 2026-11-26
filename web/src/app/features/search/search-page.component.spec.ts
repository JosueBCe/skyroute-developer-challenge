import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSkyRouteTestContext,
  openSearch as openSearchInContext,
  searchWith as searchWithInContext,
  setSearchForm as setSearchFormForPage,
  SkyRouteTestContext,
} from '../../testing/skyroute-test-support';
import { airportFixture, offerFixture } from '../../testing/skyroute-test-fixtures';
import { CabinClass, FlightOffer } from '../../shared/models/models';
import { FlightSearchStateService } from '../../shared/services/flight-search-state.service';
import { utcDateInputValue } from '../../shared/validation/flight-search-validation';
import { SearchPageComponent } from './search-page.component';

describe('SearchPageComponent', () => {
  let context: SkyRouteTestContext;
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let state: FlightSearchStateService;

  beforeEach(async () => {
    context = await createSkyRouteTestContext();
    ({ harness, http, state } = context);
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
  it('loads airport choices and maps every typed search value into the API request', async () => {
    const page = await openSearch();
    const origin = harness.routeNativeElement?.querySelector('#origin') as HTMLSelectElement;
    expect(origin.options).toHaveLength(airportFixture.length + 1);
    expect(state.airports()).toEqual(airportFixture);

    setSearchForm(page, 'Business');
    const pending = page.searchFlights();
    const request = http.expectOne((candidate) => candidate.url === '/api/flights/search');

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('origin')).toBe('JFK');
    expect(request.request.params.get('destination')).toBe('YYZ');
    expect(request.request.params.get('departureDate')).toBe('2099-12-10');
    expect(request.request.params.get('passengers')).toBe('2');
    expect(request.request.params.get('cabinClass')).toBe('Business');
    expect(state.searching()).toBe(true);

    request.flush(offerFixture.map((offer) => ({ ...offer, cabinClass: 'Business' as const })));
    await pending;
    expect(state.offers()).toHaveLength(2);
    expect(state.searching()).toBe(false);
  });
  it('shows loading and empty states for a successful search with no offers', async () => {
    const page = await openSearch();
    setSearchForm(page);
    const pending = page.searchFlights();
    expect(state.searching()).toBe(true);
    expect(state.showEmptyState()).toBe(false);
    harness.fixture.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('Looking across our providers');

    http.expectOne((candidate) => candidate.url === '/api/flights/search').flush([]);
    await pending;
    harness.fixture.detectChanges();
    expect(state.searching()).toBe(false);
    expect(state.showEmptyState()).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('No flights on this route yet');
  });
  it('uses the UTC date boundary when Mendoza is still on the previous local date', () => {
    vi.useFakeTimers();
    const instant = new Date('2026-12-10T01:30:00.000Z');
    vi.setSystemTime(instant);
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Mendoza',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(instant);
    const localDate =
      parts.find((part) => part.type === 'year')?.value +
      '-' +
      parts.find((part) => part.type === 'month')?.value +
      '-' +
      parts.find((part) => part.type === 'day')?.value;
    expect(localDate).toBe('2026-12-09');

    const fixture: ComponentFixture<SearchPageComponent> =
      TestBed.createComponent(SearchPageComponent);
    const page = fixture.componentInstance;
    const departureDate = page.searchForm.controls.departureDate;
    expect(utcDateInputValue(new Date())).toBe('2026-12-10');
    expect(page.earliestDeparture).toBe('2026-12-10');
    expect(departureDate.value).toBe('2026-12-10');
    expect(departureDate.valid).toBe(true);

    departureDate.setValue('2026-12-09');
    expect(departureDate.invalid).toBe(true);
    expect(departureDate.errors?.['minUtcDate']).toEqual({
      min: '2026-12-10',
      actual: '2026-12-09',
    });
    departureDate.setValue('2026-12-10');
    expect(departureDate.valid).toBe(true);
    departureDate.setValue('2026-12-11');
    expect(departureDate.valid).toBe(true);

    fixture.detectChanges();
    http.expectOne('/api/airports').flush(airportFixture);
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('#departure-date') as HTMLInputElement).min).toBe(
      '2026-12-10',
    );
    fixture.destroy();
  });
  it('shows the airport loading failure and retry action', async () => {
    const page = await harness.navigateByUrl('/', SearchPageComponent);
    http
      .expectOne('/api/airports')
      .flush(
        { title: 'Airport catalog unavailable' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    expect(state.airportError()).toBe('Airport catalog unavailable');
    expect(state.airportsLoading()).toBe(false);
    const alert = harness.routeNativeElement?.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Airport catalog unavailable');
    expect(alert?.textContent).toContain('Try again');
    expect(page).toBeInstanceOf(SearchPageComponent);
  });
  it('shows search failure details and clears the loading state', async () => {
    const page = await openSearch();
    setSearchForm(page);
    const pending = page.searchFlights();
    http
      .expectOne((candidate) => candidate.url === '/api/flights/search')
      .flush(
        { detail: 'Search is temporarily unavailable' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    await pending;
    harness.fixture.detectChanges();

    expect(state.searchError()).toBe('Search is temporarily unavailable');
    expect(state.searching()).toBe(false);
    expect(state.showEmptyState()).toBe(false);
    expect(harness.routeNativeElement?.querySelector('[role="alert"]')?.textContent).toContain(
      'Search is temporarily unavailable',
    );
  });
});
