import { Pipe, PipeTransform } from '@angular/core';

const airportDateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

@Pipe({
  name: 'airportLocalDate',
  standalone: true,
  pure: true,
})
export class AirportLocalDatePipe implements PipeTransform {
  transform(dateTime: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateTime);
    if (!match) return dateTime;

    const [, year, month, day] = match;
    const airportCalendarDate = new Date(
      Date.UTC(Number(year), Number(month) - 1, Number(day), 12),
    );
    return airportDateFormatter.format(airportCalendarDate);
  }
}
