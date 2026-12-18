import { describe, expect, it } from 'vitest';
import { normalizeDataset } from '../src/data/osm-parser';
import { resolveBuildingHeight } from '../src/data/height';

describe('height resolution', () => {
  it('prefers measured height', () => {
    const r = resolveBuildingHeight({ measuredHeight: 42, levels: 10, footprintM2: 100 });
    expect(r.source).toBe('measured');
    expect(r.height).toBe(42);
  });

  it('uses levels when height missing', () => {
    const r = resolveBuildingHeight({ measuredHeight: null, levels: 5, footprintM2: 100 });
    expect(r.source).toBe('levels');
    expect(r.height).toBeCloseTo(16, 0);
  });

  it('estimates deterministically without randomness', () => {
    const a = resolveBuildingHeight({
      measuredHeight: null,
      levels: null,
      buildingType: 'apartments',
      footprintM2: 900,
    });
    const b = resolveBuildingHeight({
      measuredHeight: null,
      levels: null,
      buildingType: 'apartments',
      footprintM2: 900,
    });
    expect(a).toEqual(b);
    expect(a.source).toBe('estimated');
    expect(a.height).toBeLessThan(100);
  });
});

describe('normalizeDataset', () => {
  it('normalizes baked buildings', () => {
    const ds = normalizeDataset({
      center: [12.97, 77.59],
      source: 'test',
      buildings: [
        {
          g: [
            [12.97, 77.59],
            [12.97, 77.591],
            [12.971, 77.591],
            [12.971, 77.59],
          ],
          h: 30,
          l: null,
        },
      ],
      roads: [],
      metro: [],
      water: [],
      parks: [],
      landmarks: [],
    });
    expect(ds.buildings).toHaveLength(1);
    expect(ds.buildings[0]!.heightSource).toBe('measured');
    expect(ds.buildings[0]!.height).toBe(30);
  });
});
