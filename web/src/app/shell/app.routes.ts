import { CanActivateFn, Routes, Router } from '@angular/router';
import { inject } from '@angular/core';
import { BookingPageComponent } from '../features/booking/booking-page.component';
import { SearchPageComponent } from '../features/search/search-page.component';
import { FlightSearchStateService } from '../shared/services/flight-search-state.service';

const bookingOfferGuard: CanActivateFn = () => {
  const state = inject(FlightSearchStateService);
  if (state.selectedOffer()) return true;

  state.setRouteNotice('Choose a flight from the search results before opening checkout.');
  return inject(Router).createUrlTree(['/']);
};

export const routes: Routes = [
  { path: '', component: SearchPageComponent, pathMatch: 'full' },
  { path: 'booking', component: BookingPageComponent, canActivate: [bookingOfferGuard] },
  { path: '**', redirectTo: '' },
];
