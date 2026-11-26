import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const MIN_PASSENGERS = 1;
export const MAX_PASSENGERS = 9;

export function utcDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function notBeforeUtcToday(now: () => Date = () => new Date()): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const departureDate: unknown = control.value;
    if (typeof departureDate !== 'string' || departureDate.length === 0) return null;

    const minimumDate = utcDateInputValue(now());
    return departureDate >= minimumDate
      ? null
      : { minUtcDate: { min: minimumDate, actual: departureDate } };
  };
}
