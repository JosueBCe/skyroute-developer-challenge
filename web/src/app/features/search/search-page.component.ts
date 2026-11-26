import { CurrencyPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnInit,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CabinClass, FlightOffer, OfferSort } from '../../shared/models/models';
import { FlightSearchStateService } from '../../shared/services/flight-search-state.service';
import {
  MAX_PASSENGERS,
  MIN_PASSENGERS,
  notBeforeUtcToday,
  utcDateInputValue,
} from '../../shared/validation/flight-search-validation';
import { FlightDurationPipe } from '../../shared/pipes/flight-duration.pipe';
import { AirportLocalDatePipe } from '../../shared/pipes/airport-local-date.pipe';
import { AirportLocalTimePipe } from '../../shared/pipes/airport-local-time.pipe';

function distinctAirports(control: { value: { origin?: string; destination?: string } }) {
  const { origin, destination } = control.value;
  return origin && destination && origin === destination ? { sameAirport: true } : null;
}

@Component({
  selector: 'app-search-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    FlightDurationPipe,
    AirportLocalDatePipe,
    AirportLocalTimePipe,
  ],
  templateUrl: './search-page.component.html',
  styleUrl: './search-page.component.css',
})
export class SearchPageComponent implements OnInit {
  readonly state = inject(FlightSearchStateService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly earliestDeparture = utcDateInputValue(new Date());
  readonly airportCities = computed(
    () => new Map(this.state.airports().map((airport) => [airport.code, airport.city])),
  );
  readonly cabinOptions: { value: CabinClass; label: string }[] = [
    { value: 'Economy', label: 'Economy' },
    { value: 'Business', label: 'Business' },
    { value: 'FirstClass', label: 'First class' },
  ];
  readonly sortOptions: { value: OfferSort; label: string }[] = [
    { value: 'price-asc', label: 'Lowest price' },
    { value: 'price-desc', label: 'Highest price' },
    { value: 'duration', label: 'Shortest duration' },
    { value: 'departure', label: 'Departure time' },
  ];
  readonly sortControl = this.formBuilder.control<OfferSort>(this.state.sortBy());
  private readonly sortValue = toSignal(this.sortControl.valueChanges, {
    initialValue: this.state.sortBy(),
  });

  readonly searchForm = this.formBuilder.group(
    {
      origin: [this.state.searchRequest()?.origin ?? '', Validators.required],
      destination: [this.state.searchRequest()?.destination ?? '', Validators.required],
      departureDate: [
        this.state.searchRequest()?.departureDate ?? this.earliestDeparture,
        [Validators.required, notBeforeUtcToday()],
      ],
      passengers: [
        this.state.searchRequest()?.passengers ?? MIN_PASSENGERS,
        [Validators.required, Validators.min(MIN_PASSENGERS), Validators.max(MAX_PASSENGERS)],
      ],
      cabinClass: this.formBuilder.control<CabinClass>(
        this.state.searchRequest()?.cabinClass ?? 'Economy',
        Validators.required,
      ),
    },
    { validators: distinctAirports },
  );

  constructor() {
    effect(() => this.state.setSort(this.sortValue()));
  }

  ngOnInit(): void {
    void this.state.loadAirports();
  }

  async searchFlights(): Promise<void> {
    this.searchForm.markAllAsTouched();
    if (this.searchForm.invalid || this.state.airportsLoading()) return;
    await this.state.searchFlights(this.searchForm.getRawValue());
  }

  chooseFlight(offer: FlightOffer): void {
    this.state.selectOffer(offer);
    void this.router.navigateByUrl('/booking');
  }
}
