import { describe, expect, it } from 'vitest';
import { tilesIntersectingBbox } from '../src/data/tile-manager';

describe('tile selection', () => {
  const tiles = [
    { id: 't_0_0', ix: 0, iy: 0, bbox: [12.84, 77.45, 12.88, 77.49] as [number, number, number, number], url: '', buildingCount: 0, roadCount: 0 },
    { id: 't_1_0', ix: 1, iy: 0, bbox: [12.84, 77.49, 12.88, 77.53] as [number, number, number, number], url: '', buildingCount: 0, roadCount: 0 },
    { id: 't_5_5', ix: 5, iy: 5, bbox: [13.04, 77.65, 13.08, 77.69] as [number, number, number, number], url: '', buildingCount: 0, roadCount: 0 },
  ];

  it('returns intersecting tiles only', () => {
    const ids = tilesIntersectingBbox(tiles, [12.85, 77.46, 12.87, 77.5]);
    expect(ids).toContain('t_0_0');
    expect(ids).toContain('t_1_0');
    expect(ids).not.toContain('t_5_5');
  });
});
