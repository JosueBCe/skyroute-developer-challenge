import { describe, expect, it } from 'vitest';
import { FlightDurationPipe } from './flight-duration.pipe';

describe('FlightDurationPipe', () => {
  const pipe = new FlightDurationPipe();

  it('formats hours and remaining minutes', () => {
    expect(pipe.transform(160)).toBe('2h 40m');
  });

  it('omits zero remaining minutes', () => {
    expect(pipe.transform(120)).toBe('2h');
  });
});
