import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TileManager, tilesIntersectingBbox } from '../src/data/tile-manager';
import type { TileManifest } from '../src/data/types';

describe('tile selection', () => {
  const tiles = [
    { id: 't_0_0', ix: 0, iy: 0, bbox: [12.78, 77.42, 12.82, 77.46] as [number, number, number, number], url: '', count: 50, roads: 20 },
    { id: 't_0_1', ix: 1, iy: 0, bbox: [12.78, 77.46, 12.82, 77.50] as [number, number, number, number], url: '', count: 80, roads: 30 },
    { id: 't_5_5', ix: 5, iy: 5, bbox: [12.98, 77.62, 13.02, 77.66] as [number, number, number, number], url: '', count: 900, roads: 450 },
  ];

  it('returns intersecting tiles only', () => {
    const ids = tilesIntersectingBbox(tiles, [12.79, 77.43, 12.81, 77.47]);
    expect(ids).toContain('t_0_0');
    expect(ids).toContain('t_0_1');
    expect(ids).not.toContain('t_5_5');
  });

  it('covers all of Greater Bengaluru in the baked manifest', () => {
    const raw = readFileSync(join(process.cwd(), 'public/data/tiles/manifest.json'), 'utf8');
    const manifest = JSON.parse(raw) as TileManifest;
    expect(manifest.bbox).toEqual([12.78, 77.42, 13.24, 77.82]);
    expect(manifest.tiles.length).toBe(120);
    expect(manifest.populatedTiles).toBe(120);

    // Every major outer district must resolve to a populated tile with buildings & roads
    const spots: Array<[string, number, number]> = [
      ['Central', 12.975, 77.606],
      ['Whitefield', 12.985, 77.736],
      ['Electronic City', 12.845, 77.663],
      ['Indiranagar', 12.978, 77.641],
      ['Koramangala', 12.935, 77.624],
      ['Hebbal / Manyata', 13.046, 77.621],
      ['KIA Airport', 13.1986, 77.7066],
      ['Kengeri', 12.908, 77.485],
    ];
    for (const [label, lat, lon] of spots) {
      const hit = manifest.tiles.find(
        (t) => lat >= t.bbox[0] && lat <= t.bbox[2] && lon >= t.bbox[1] && lon <= t.bbox[3],
      );
      expect(hit, `Missing tile for ${label}`).toBeDefined();
      expect((hit!.count ?? 0) + (hit!.roads ?? 0), `Empty tile for ${label}`).toBeGreaterThan(100);
    }

    // Verify distance-sorted selection via TileManager
    const tm = new TileManager({ baseUrl: '/data' });
    (tm as unknown as { manifest: TileManifest }).manifest = manifest;
    const nearWf = tm.selectTilesNear(12.985, 77.736, 0.06, 4);
    expect(nearWf.length).toBe(4);
    expect(nearWf[0]).toBe('t_5_7');
  });
});
