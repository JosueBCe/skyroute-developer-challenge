import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchPageComponent } from '../features/search/search-page.component';
import { createSkyRouteTestContext, SkyRouteTestContext } from '../testing/skyroute-test-support';
import { airportFixture } from '../testing/skyroute-test-fixtures';
import { FlightSearchStateService } from '../shared/services/flight-search-state.service';

describe('Booking route guard', () => {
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
  it('redirects a fresh direct /booking navigation to search with an alert', async () => {
    await harness.navigateByUrl('/booking', SearchPageComponent);
    http.expectOne('/api/airports').flush(airportFixture);
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    expect(router.url).toBe('/');
    expect(state.selectedOffer()).toBeNull();
    expect(harness.routeNativeElement?.querySelector('[role="alert"]')?.textContent).toContain(
      'Choose a flight from the search results',
    );
  });
});
