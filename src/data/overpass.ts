import { normalizeDataset } from './osm-parser';
import type { CityDataset } from './types';

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

export function buildOverpassQuery(bbox = '12.945,77.565,12.995,77.625'): string {
  return `[out:json][timeout:45];
(
  way["building"](${bbox});
  way["highway"~"motorway|trunk|primary|secondary|tertiary|residential"](${bbox});
  way["railway"~"subway|light_rail"](${bbox});
  way["natural"="water"](${bbox});
  way["leisure"="park"](${bbox});
);
out geom;`;
}

/** Optional live enrichment. Fails closed to null — no API keys. */
export async function tryOverpassEnrichment(
  bbox = '12.945,77.565,12.995,77.625',
  timeoutMs = 20000,
): Promise<CityDataset | null> {
  const body = new URLSearchParams({ data: buildOverpassQuery(bbox) });
  for (const endpoint of ENDPOINTS) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        body,
        signal: ctrl.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const dataset = normalizeDataset(await res.json());
      if (dataset.buildings.length) return dataset;
    } catch {
      clearTimeout(timer);
    }
  }
  return null;
}
