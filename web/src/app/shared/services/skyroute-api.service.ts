import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Airport,
  BookingConfirmation,
  BookingRequest,
  FlightOffer,
  FlightSearchRequest,
} from '../models/models';

const API_ROOT = '/api';

@Injectable({ providedIn: 'root' })
export class SkyRouteApiService {
  private readonly http = inject(HttpClient);

  getAirports(): Observable<Airport[]> {
    return this.http.get<Airport[]>(`${API_ROOT}/airports`);
  }

  searchFlights(request: FlightSearchRequest): Observable<FlightOffer[]> {
    const params = new HttpParams()
      .set('origin', request.origin)
      .set('destination', request.destination)
      .set('departureDate', request.departureDate)
      .set('passengers', request.passengers)
      .set('cabinClass', request.cabinClass);

    return this.http.get<FlightOffer[]>(`${API_ROOT}/flights/search`, { params });
  }

  createBooking(request: BookingRequest): Observable<BookingConfirmation> {
    return this.http.post<BookingConfirmation>(`${API_ROOT}/bookings`, request);
  }
}
