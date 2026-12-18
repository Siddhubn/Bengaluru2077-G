import { describe, expect, it } from 'vitest';
import { approximateAreaM2, straightLineDistanceM } from '../src/tools/measure';

describe('measure tools', () => {
  it('labels straight-line distance between Majestic and MG Road scale', () => {
    const d = straightLineDistanceM(
      { lat: 12.9767, lon: 77.5713 },
      { lat: 12.975, lon: 77.6065 },
    );
    expect(d).toBeGreaterThan(3000);
    expect(d).toBeLessThan(5000);
  });

  it('approximate area is positive', () => {
    expect(
      approximateAreaM2([
        [12.97, 77.59],
        [12.97, 77.592],
        [12.972, 77.592],
        [12.972, 77.59],
      ]),
    ).toBeGreaterThan(10000);
  });
});
