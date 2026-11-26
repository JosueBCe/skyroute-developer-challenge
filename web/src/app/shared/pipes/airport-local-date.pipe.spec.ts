import { describe, expect, it } from 'vitest';
import { AirportLocalDatePipe } from './airport-local-date.pipe';

describe('AirportLocalDatePipe', () => {
  const pipe = new AirportLocalDatePipe();

  it('formats the date portion from the airport-local ISO timestamp', () => {
    const expectedDate = new Intl.DateTimeFormat(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(2026, 11, 10, 12)));

    expect(pipe.transform('2026-12-10T00:15:00+14:00')).toBe(expectedDate);
  });

  it('returns an unrecognized timestamp unchanged', () => {
    expect(pipe.transform('timestamp unavailable')).toBe('timestamp unavailable');
  });
});
