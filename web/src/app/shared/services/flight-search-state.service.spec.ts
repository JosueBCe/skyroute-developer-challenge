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
import { offerFixture } from '../../testing/skyroute-test-fixtures';
import { CabinClass, FlightOffer, OfferSort } from '../models/models';
import { FlightSearchStateService } from './flight-search-state.service';
import { SearchPageComponent } from '../../features/search/search-page.component';

describe('FlightSearchStateService local sorting', () => {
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
  it('searches all cabin options and sorts loaded cards locally in all four modes', async () => {
    const page = await openSearch();
    const cabins: CabinClass[] = ['Economy', 'Business', 'FirstClass'];
    for (const cabin of cabins) {
      setSearchForm(page, cabin);
      const pending = page.searchFlights();
      const request = http.expectOne((candidate) => candidate.url === '/api/flights/search');
      expect(request.request.params.get('cabinClass')).toBe(cabin);
      request.flush(offerFixture.map((offer) => ({ ...offer, cabinClass: cabin })));
      await pending;
    }

    const expectedOrders: Record<OfferSort, string[]> = {
      'price-asc': ['GA108', 'BW204'],
      'price-desc': ['BW204', 'GA108'],
      duration: ['BW204', 'GA108'],
      departure: ['BW204', 'GA108'],
    };
    for (const sort of Object.keys(expectedOrders) as OfferSort[]) {
      page.sortControl.setValue(sort);
      harness.fixture.detectChanges();
      await harness.fixture.whenStable();
      harness.fixture.detectChanges();
      expect(state.sortBy()).toBe(sort);
      expect(state.sortedOffers().map((offer) => offer.flightNumber)).toEqual(expectedOrders[sort]);
      const cardFlights = Array.from(
        harness.routeNativeElement?.querySelectorAll('.offer-provider div span') ?? [],
      ).map((element) => element.textContent?.trim());
      expect(cardFlights).toEqual(expectedOrders[sort]);
    }

    http.expectNone((candidate) => candidate.url === '/api/flights/search');
  });
});
