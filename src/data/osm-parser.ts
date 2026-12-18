import { footprintAreaFromRing } from './projection';
import { resolveBuildingHeight } from './height';
import {
  CITY_CENTER,
  type AreaFeature,
  type BuildingFeature,
  type CityDataset,
  type LandmarkFeature,
  type MetroWayFeature,
  type RoadFeature,
} from './types';

interface RawBaked {
  center?: [number, number];
  bbox?: [number, number, number, number];
  source?: string;
  buildings?: Array<{
    g: [number, number][];
    h?: number | null;
    l?: number | null;
    t?: string;
    n?: string;
    id?: number;
  }>;
  roads?: Array<{ g: [number, number][]; c?: string; n?: string; id?: number }>;
  metro?: Array<{ g: [number, number][]; n?: string | null; line?: string; id?: number }>;
  water?: Array<{ g: [number, number][]; n?: string | null; id?: number }>;
  parks?: Array<{ g: [number, number][]; n?: string | null; id?: number }>;
  landmarks?: Array<{
    id?: string;
    name?: string;
    nameEn?: string;
    nameKn?: string;
    lat: number;
    lon: number;
    category?: string;
  }>;
}

interface OverpassElement {
  type: string;
  id: number;
  tags?: Record<string, string>;
  geometry?: Array<{ lat: number; lon: number }>;
}

let idSeq = 1;
function nextId(): number {
  return idSeq++;
}

export function emptyDataset(source = 'empty'): CityDataset {
  return {
    center: [...CITY_CENTER] as [number, number],
    source,
    buildings: [],
    roads: [],
    metro: [],
    water: [],
    parks: [],
    landmarks: [],
  };
}

export function normalizeDataset(raw: unknown): CityDataset {
  if (!raw || typeof raw !== 'object') return emptyDataset();
  const obj = raw as RawBaked & { elements?: OverpassElement[] };

  if (Array.isArray(obj.buildings)) {
    return normalizeBaked(obj);
  }
  if (Array.isArray(obj.elements)) {
    return normalizeOverpass(obj.elements);
  }
  return emptyDataset('unknown');
}

function normalizeBaked(raw: RawBaked): CityDataset {
  const center = raw.center || ([...CITY_CENTER] as [number, number]);
  const buildings: BuildingFeature[] = (raw.buildings || [])
    .filter((b) => (b.g?.length || 0) >= 3)
    .map((b) => {
      const footprintM2 = footprintAreaFromRing(b.g, center);
      const resolved = resolveBuildingHeight({
        measuredHeight: b.h ?? null,
        levels: b.l ?? null,
        buildingType: b.t,
        footprintM2,
      });
      return {
        id: b.id ?? nextId(),
        g: b.g,
        h: b.h ?? null,
        l: b.l ?? null,
        height: resolved.height,
        heightSource: resolved.source,
        buildingType: b.t,
        name: b.n,
        footprintM2,
      };
    });

  const roads: RoadFeature[] = (raw.roads || [])
    .filter((r) => (r.g?.length || 0) >= 2)
    .map((r) => ({
      id: r.id ?? nextId(),
      g: r.g,
      c: r.c || 'res',
      name: r.n,
    }));

  const metro: MetroWayFeature[] = (raw.metro || [])
    .filter((m) => (m.g?.length || 0) >= 2)
    .map((m) => ({
      id: m.id ?? nextId(),
      g: m.g,
      n: m.n ?? null,
      line: m.line,
    }));

  const water: AreaFeature[] = mapAreas(raw.water);
  const parks: AreaFeature[] = mapAreas(raw.parks);

  const landmarks: LandmarkFeature[] = (raw.landmarks || []).map((lm, i) => ({
    id: lm.id || `lm-${i}`,
    nameEn: lm.nameEn || lm.name || 'Landmark',
    nameKn: lm.nameKn || '',
    lat: lm.lat,
    lon: lm.lon,
    category: lm.category || 'landmark',
  }));

  return {
    center,
    bbox: raw.bbox,
    source: raw.source || 'baked',
    buildings,
    roads,
    metro,
    water,
    parks,
    landmarks,
  };
}

function mapAreas(
  list: Array<{ g: [number, number][]; n?: string | null; id?: number }> | undefined,
): AreaFeature[] {
  return (list || [])
    .filter((a) => (a.g?.length || 0) >= 3)
    .map((a) => ({
      id: a.id ?? nextId(),
      g: a.g,
      n: a.n ?? null,
    }));
}

function normalizeOverpass(elements: OverpassElement[]): CityDataset {
  const buildings: BuildingFeature[] = [];
  const roads: RoadFeature[] = [];
  const metro: MetroWayFeature[] = [];
  const water: AreaFeature[] = [];
  const parks: AreaFeature[] = [];
  const landmarks: LandmarkFeature[] = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const geom = el.geometry || [];
    if (geom.length < 2) continue;
    const ring = geom.map((p) => [p.lat, p.lon] as [number, number]);
    const name = tags.name || tags['name:en'];
    const nameKn = tags['name:kn'];

    if (name && (tags.tourism || tags.wikidata || tags.amenity === 'townhall')) {
      const lat = geom.reduce((s, p) => s + p.lat, 0) / geom.length;
      const lon = geom.reduce((s, p) => s + p.lon, 0) / geom.length;
      landmarks.push({
        id: `osm-${el.id}`,
        nameEn: String(name).slice(0, 64),
        nameKn: nameKn || '',
        lat,
        lon,
        category: tags.tourism || tags.amenity || 'poi',
      });
    }

    if (tags.building && geom.length >= 3) {
      let h: number | null = null;
      let l: number | null = null;
      if (tags.height) {
        const n = parseFloat(String(tags.height));
        if (!Number.isNaN(n)) h = n;
      }
      if (tags['building:levels']) {
        const n = parseFloat(String(tags['building:levels']).split(';')[0]!);
        if (!Number.isNaN(n)) l = n;
      }
      const footprintM2 = footprintAreaFromRing(ring);
      const resolved = resolveBuildingHeight({
        measuredHeight: h,
        levels: l,
        buildingType: tags.building,
        footprintM2,
      });
      buildings.push({
        id: el.id,
        g: ring,
        h,
        l,
        height: resolved.height,
        heightSource: resolved.source,
        buildingType: tags.building,
        name: name,
        nameKn,
        footprintM2,
      });
    } else if (tags.highway) {
      roads.push({
        id: el.id,
        g: ring,
        c: String(tags.highway).slice(0, 12),
        name,
      });
    } else if (tags.railway === 'subway' || tags.railway === 'light_rail') {
      metro.push({
        id: el.id,
        g: ring,
        n: name || null,
        line: tags.ref || tags.name,
      });
    } else if (tags.natural === 'water' || tags.water) {
      water.push({ id: el.id, g: ring, n: name || null });
    } else if (tags.leisure === 'park') {
      parks.push({ id: el.id, g: ring, n: name || null });
    }
  }

  return {
    center: [...CITY_CENTER] as [number, number],
    source: 'overpass',
    buildings,
    roads,
    metro,
    water,
    parks,
    landmarks,
  };
}

export function mergeDatasets(base: CityDataset, extra: CityDataset): CityDataset {
  return {
    ...base,
    buildings: [...base.buildings, ...extra.buildings],
    roads: [...base.roads, ...extra.roads],
    metro: [...base.metro, ...extra.metro],
    water: [...base.water, ...extra.water],
    parks: [...base.parks, ...extra.parks],
    landmarks: [...base.landmarks, ...extra.landmarks],
    source: `${base.source}+${extra.source}`,
  };
}
