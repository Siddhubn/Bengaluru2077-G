import { normalizeDataset } from './osm-parser';
import type { CityDataset, LandmarkFeature } from './types';

const BASE = import.meta.env.BASE_URL;

export async function loadMacroDataset(
  onStatus?: (msg: string) => void,
): Promise<CityDataset | null> {
  onStatus?.('Loading Greater Bengaluru macro network…');
  try {
    const res = await fetch(`${BASE}data/bengaluru-macro.json`, { cache: 'force-cache' });
    if (!res.ok) return null;
    return normalizeDataset(await res.json());
  } catch {
    return null;
  }
}

export async function loadCoreDataset(
  onStatus?: (msg: string) => void,
): Promise<{ dataset: CityDataset; status: string }> {
  onStatus?.('Loading central Bengaluru mesh…');
  const url = `${BASE}data/bengaluru-core.json`;
  const res = await fetch(url, { cache: 'force-cache' });
  if (!res.ok) {
    // Fallback to legacy baked path
    const legacy = await fetch(`${BASE}../data/bengaluru-osm.json`.replace('/Bengaluru2077-Grok/../', '/')).catch(() => null);
    if (!legacy || !legacy.ok) {
      // try repo-root style for preview
      const alt = await fetch(`${BASE}data/bengaluru-osm.json`);
      if (!alt.ok) throw new Error(`Core data HTTP ${res.status}`);
      return { dataset: normalizeDataset(await alt.json()), status: 'baked-alt' };
    }
  }
  const raw = await res.json();
  return { dataset: normalizeDataset(raw), status: 'baked' };
}

export async function loadLandmarks(): Promise<LandmarkFeature[]> {
  const res = await fetch(`${BASE}data/landmarks.json`, { cache: 'force-cache' });
  if (!res.ok) return [];
  const json = (await res.json()) as { landmarks: LandmarkFeature[] };
  return json.landmarks || [];
}

export async function loadMetroNetwork(): Promise<{
  lines: Array<{
    id: string;
    name: string;
    nameKn?: string;
    color: string;
    status: 'operational' | 'under_construction' | 'proposed';
    statusDate?: string;
    stations: Array<{ name: string; lat: number; lon: number; interchange?: boolean }>;
  }>;
  statusDate?: string;
}> {
  const res = await fetch(`${BASE}data/metro-network.json`, { cache: 'force-cache' });
  if (!res.ok) return { lines: [] };
  return res.json();
}

export async function tryOverpassEnrichment(
  bbox = '12.945,77.565,12.995,77.625',
): Promise<CityDataset | null> {
  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];
  const query = `[out:json][timeout:45];
(
  way["building"](${bbox});
  way["highway"~"motorway|trunk|primary|secondary|tertiary|residential"](${bbox});
  way["railway"~"subway|light_rail"](${bbox});
  way["natural"="water"](${bbox});
  way["leisure"="park"](${bbox});
);
out geom;`;
  const body = new URLSearchParams({ data: query });
  for (const endpoint of endpoints) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000);
      const res = await fetch(endpoint, {
        method: 'POST',
        body,
        signal: ctrl.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      return normalizeDataset(await res.json());
    } catch {
      /* try next */
    }
  }
  return null;
}
