import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CabinClass, FlightOffer } from '../shared/models/models';
import { routes } from '../shell/app.routes';
import { FlightSearchStateService } from '../shared/services/flight-search-state.service';
import { SearchPageComponent } from '../features/search/search-page.component';
import { airportFixture } from './skyroute-test-fixtures';

export interface SkyRouteTestContext {
  harness: RouterTestingHarness;
  http: HttpTestingController;
  router: Router;
  state: FlightSearchStateService;
}

export async function createSkyRouteTestContext(): Promise<SkyRouteTestContext> {
  await TestBed.configureTestingModule({
    providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
  }).compileComponents();

  return {
    harness: await RouterTestingHarness.create(),
    http: TestBed.inject(HttpTestingController),
    router: TestBed.inject(Router),
    state: TestBed.inject(FlightSearchStateService),
  };
}

export async function openSearch(context: SkyRouteTestContext): Promise<SearchPageComponent> {
  const page = await context.harness.navigateByUrl('/', SearchPageComponent);
  context.http.expectOne('/api/airports').flush(airportFixture);
  await context.harness.fixture.whenStable();
  context.harness.fixture.detectChanges();
  return page;
}

export function setSearchForm(page: SearchPageComponent, cabinClass: CabinClass = 'Economy'): void {
  page.searchForm.setValue({
    origin: 'JFK',
    destination: 'YYZ',
    departureDate: '2099-12-10',
    passengers: 2,
    cabinClass,
  });
}

export async function searchWith(
  context: SkyRouteTestContext,
  page: SearchPageComponent,
  cabinClass: CabinClass = 'Economy',
  offers: FlightOffer[] = [],
): Promise<void> {
  setSearchForm(page, cabinClass);
  const pending = page.searchFlights();
  const request = context.http.expectOne((candidate) => candidate.url === '/api/flights/search');
  request.flush(
    offers.map((offer) => ({
      ...offer,
      cabinClass,
      totalPrice: offer.pricePerPassenger * 2,
    })),
  );
  await pending;
  await context.harness.fixture.whenStable();
  context.harness.fixture.detectChanges();
}
