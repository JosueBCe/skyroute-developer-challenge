import { describe, expect, it } from 'vitest';
import { AirportLocalTimePipe } from './airport-local-time.pipe';

describe('AirportLocalTimePipe', () => {
  const pipe = new AirportLocalTimePipe();

  it('formats the wall-clock time from the ISO offset timestamp', () => {
    expect(pipe.transform('2026-12-10T10:05:00-05:00')).toBe('10:05 AM');
    expect(pipe.transform('2026-12-10T18:45:00+09:00')).toBe('6:45 PM');
  });

  it('returns an unrecognized timestamp unchanged', () => {
    expect(pipe.transform('timestamp unavailable')).toBe('timestamp unavailable');
  });
});
