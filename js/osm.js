/** OpenStreetMap loaders: baked snapshot first, live Overpass with mirrors as refresh. */

export const CITY_CENTER = [12.9716, 77.5946];

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const BBOX = '12.945,77.565,12.995,77.625';

function overpassQuery(bbox = BBOX) {
  return `[out:json][timeout:75];
(
  way["building"](${bbox});
  way["highway"~"motorway|trunk|primary|secondary|tertiary|residential"](${bbox});
  way["railway"~"subway|light_rail"](${bbox});
  way["natural"="water"](${bbox});
  way["leisure"="park"](${bbox});
);
out geom;`;
}

/**
 * Normalize baked or live OSM payloads into a shared city dataset shape.
 */
export function normalizeDataset(raw) {
  if (!raw) return emptyDataset();

  // Already baked
  if (Array.isArray(raw.buildings)) {
    return {
      center: raw.center || CITY_CENTER,
      buildings: raw.buildings,
      roads: raw.roads || [],
      metro: raw.metro || [],
      water: raw.water || [],
      parks: raw.parks || [],
      landmarks: raw.landmarks || [],
      source: raw.source || 'baked',
    };
  }

  // Live Overpass elements
  const elements = raw.elements || [];
  const buildings = [];
  const roads = [];
  const metro = [];
  const water = [];
  const parks = [];
  const landmarks = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const geom = el.geometry || [];
    if (geom.length < 2) continue;

    const name = tags.name || tags['name:en'];
    if (name && (tags.tourism || tags.wikidata || tags.amenity === 'townhall')) {
      const lat = geom.reduce((s, p) => s + p.lat, 0) / geom.length;
      const lon = geom.reduce((s, p) => s + p.lon, 0) / geom.length;
      landmarks.push({ name: String(name).slice(0, 48), lat, lon });
    }

    if (tags.building && geom.length >= 4) {
      let h = null;
      let l = null;
      if (tags.height) {
        const n = parseFloat(String(tags.height));
        if (!Number.isNaN(n)) h = n;
      }
      if (tags['building:levels']) {
        const n = parseFloat(String(tags['building:levels']).split(';')[0]);
        if (!Number.isNaN(n)) l = n;
      }
      buildings.push({
        g: geom.map((p) => [p.lat, p.lon]),
        h,
        l,
      });
    } else if (tags.highway) {
      roads.push({ g: geom.map((p) => [p.lat, p.lon]), c: String(tags.highway).slice(0, 3) });
    } else if (tags.railway === 'subway' || tags.railway === 'light_rail') {
      metro.push({ g: geom.map((p) => [p.lat, p.lon]), n: name || null });
    } else if (tags.natural === 'water' || tags.water) {
      water.push({ g: geom.map((p) => [p.lat, p.lon]), n: name || null });
    } else if (tags.leisure === 'park') {
      parks.push({ g: geom.map((p) => [p.lat, p.lon]), n: name || null });
    }
  }

  return {
    center: CITY_CENTER,
    buildings,
    roads,
    metro,
    water,
    parks,
    landmarks,
    source: 'overpass',
  };
}

function emptyDataset() {
  return {
    center: CITY_CENTER,
    buildings: [],
    roads: [],
    metro: [],
    water: [],
    parks: [],
    landmarks: [],
    source: 'empty',
  };
}

export async function loadBaked(url = './data/bengaluru-osm.json') {
  const res = await fetch(url, { cache: 'force-cache' });
  if (!res.ok) throw new Error(`Baked OSM HTTP ${res.status}`);
  return normalizeDataset(await res.json());
}

async function fetchOverpass(bbox) {
  const body = new URLSearchParams({ data: overpassQuery(bbox) });
  let lastErr;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 28000);
      const res = await fetch(endpoint, {
        method: 'POST',
        body,
        signal: ctrl.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Overpass unavailable');
}

/**
 * Prefer baked data for first paint. Optionally refresh from Overpass in background.
 */
export async function loadCityData({ onStatus, preferLive = false } = {}) {
  const report = (msg) => onStatus?.(msg);

  let baked = null;
  try {
    report('LOADING BAKED BENGALURU MESH…');
    baked = await loadBaked();
  } catch (err) {
    report(`BAKED DATA MISSING · ${err.message}`);
  }

  if (baked?.buildings?.length && !preferLive) {
    // Optional quiet background refresh; ignore rate-limits / 5xx
    setTimeout(() => {
      refreshLive().catch(() => {});
    }, 12000);
    return { dataset: baked, status: 'baked' };
  }

  try {
    report('FETCHING OPENSTREETMAP / OVERPASS…');
    const live = normalizeDataset(await fetchOverpass());
    if (live.buildings.length) {
      try {
        localStorage.setItem('blr2077-live-v1', JSON.stringify(live));
      } catch {
        /* quota */
      }
      return { dataset: live, status: 'live' };
    }
  } catch (err) {
    report(`OVERPASS UNAVAILABLE · ${err.message}`);
  }

  try {
    const cached = localStorage.getItem('blr2077-live-v1');
    if (cached) {
      return { dataset: normalizeDataset(JSON.parse(cached)), status: 'cache' };
    }
  } catch {
    /* ignore */
  }

  if (baked?.buildings?.length) {
    return { dataset: baked, status: 'baked' };
  }

  throw new Error('No city geometry available');
}

async function refreshLive() {
  const live = normalizeDataset(await fetchOverpass());
  if (live.buildings.length > 500) {
    try {
      localStorage.setItem('blr2077-live-v1', JSON.stringify(live));
    } catch {
      /* ignore */
    }
  }
}
