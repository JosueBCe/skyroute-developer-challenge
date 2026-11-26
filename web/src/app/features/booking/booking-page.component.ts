import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { BookingRequest } from '../../shared/models/models';
import { FlightSearchStateService } from '../../shared/services/flight-search-state.service';
import { FlightDurationPipe } from '../../shared/pipes/flight-duration.pipe';
import { AirportLocalDatePipe } from '../../shared/pipes/airport-local-date.pipe';
import { AirportLocalTimePipe } from '../../shared/pipes/airport-local-time.pipe';

const passportPattern = /^[A-Z0-9]{6,12}$/i;
const nationalIdPattern = /^\d{5,12}$/;
const MAX_EMAIL_LENGTH = 254;

@Component({
  selector: 'app-booking-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    FlightDurationPipe,
    AirportLocalDatePipe,
    AirportLocalTimePipe,
  ],
  templateUrl: './booking-page.component.html',
  styleUrl: './booking-page.component.css',
})
export class BookingPageComponent {
  readonly state = inject(FlightSearchStateService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  readonly maxEmailLength = MAX_EMAIL_LENGTH;

  readonly bookingForm = this.formBuilder.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(MAX_EMAIL_LENGTH)]],
    documentNumber: ['', Validators.required],
  });

  constructor() {
    effect(() => {
      const pattern = this.state.routeIsInternational() ? passportPattern : nationalIdPattern;
      const control = this.bookingForm.controls.documentNumber;
      control.setValidators([Validators.required, Validators.pattern(pattern)]);
      control.updateValueAndValidity({ emitEvent: false });
    });
  }

  async createBooking(): Promise<void> {
    this.bookingForm.markAllAsTouched();
    if (this.bookingForm.invalid || !this.state.selectedOffer()) return;
    const passenger: BookingRequest['passenger'] = this.bookingForm.getRawValue();
    await this.state.createBooking(passenger);
  }

  backToFlights(): void {
    this.state.returnToSearch();
    void this.router.navigateByUrl('/');
  }
}
