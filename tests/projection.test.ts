import { describe, expect, it } from 'vitest';
import {
  haversineMetres,
  polygonAreaM2,
  project,
  unproject,
} from '../src/data/projection';

describe('projection', () => {
  it('roundtrips project/unproject near city centre', () => {
    const lat = 12.9716;
    const lon = 77.5946;
    const [x, z] = project(lat, lon);
    const [lat2, lon2] = unproject(x, z);
    expect(lat2).toBeCloseTo(lat, 5);
    expect(lon2).toBeCloseTo(lon, 5);
  });

  it('computes haversine distance for nearby points', () => {
    const d = haversineMetres(12.9716, 77.5946, 12.9763, 77.5929);
    expect(d).toBeGreaterThan(400);
    expect(d).toBeLessThan(800);
  });

  it('computes positive polygon area', () => {
    const ring: Array<[number, number]> = [
      [12.97, 77.59],
      [12.97, 77.591],
      [12.971, 77.591],
      [12.971, 77.59],
      [12.97, 77.59],
    ];
    expect(polygonAreaM2(ring)).toBeGreaterThan(5000);
  });
});
