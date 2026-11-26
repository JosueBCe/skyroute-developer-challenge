import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'airportLocalTime',
  standalone: true,
  pure: true,
})
export class AirportLocalTimePipe implements PipeTransform {
  transform(dateTime: string): string {
    const match = /T(\d{2}):(\d{2})/.exec(dateTime);
    if (!match) return dateTime;

    const hour24 = Number(match[1]);
    const hour12 = hour24 % 12 || 12;
    const period = hour24 < 12 ? 'AM' : 'PM';
    return `${hour12}:${match[2]} ${period}`;
  }
}
