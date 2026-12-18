#!/usr/bin/env node
/**
 * Reproducible OSM tile preparation for Bengaluru 2077.
 * Input: data/bengaluru-osm.json (baked snapshot)
 * Output: public/data/{bengaluru-core.json,tiles/,landmarks.json,metro-network.json}
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'data', 'bengaluru-osm.json');
const OUT = join(ROOT, 'public', 'data');
const TILES = join(OUT, 'tiles');

const TILE_SIZE = 0.04; // degrees ≈ 4.4 km
const ORIGIN = [12.78, 77.42];
const METRO_BBOX = [12.78, 77.42, 13.24, 77.82];

const pbfArg = process.argv.slice(2).find((a) => a.endsWith('.pbf'));
if (pbfArg) {
  const script = join(__dirname, 'extract-bengaluru-pbf.py');
  const r = spawnSync('uv', ['run', '--with', 'osmium', 'python3', script, pbfArg], { stdio: 'inherit' });
  if (r.error) {
    const py = spawnSync('python3', [script, pbfArg], { stdio: 'inherit' });
    process.exit(py.status ?? 1);
  }
  process.exit(r.status ?? 0);
}
const CORE_BBOX = [12.945, 77.565, 12.995, 77.625];

const LANDMARKS = [
  { id: 'vidhana-soudha', nameEn: 'Vidhana Soudha', nameKn: 'ವಿಧಾನ ಸೌಧ', lat: 12.9796, lon: 77.5907, category: 'government' },
  { id: 'cubbon-park', nameEn: 'Cubbon Park', nameKn: 'ಕಬ್ಬನ್ ಪಾರ್ಕ್', lat: 12.9763, lon: 77.5929, category: 'park' },
  { id: 'lalbagh', nameEn: 'Lalbagh Botanical Garden', nameKn: 'ಲಾಲ್‌ಬಾಗ್ ಸಸ್ಯೋದ್ಯಾನ', lat: 12.9507, lon: 77.5848, category: 'park' },
  { id: 'bengaluru-palace', nameEn: 'Bengaluru Palace', nameKn: 'ಬೆಂಗಳೂರು ಅರಮನೆ', lat: 12.9987, lon: 77.592, category: 'heritage' },
  { id: 'ub-city', nameEn: 'UB City', nameKn: 'ಯುಬಿ ಸಿಟಿ', lat: 12.9716, lon: 77.5963, category: 'commercial' },
  { id: 'chinnaswamy', nameEn: 'M. Chinnaswamy Stadium', nameKn: 'ಎಂ. ಚಿನ್ನಸ್ವಾಮಿ ಸ್ಟೇಡಿಯಂ', lat: 12.9788, lon: 77.5995, category: 'stadium' },
  { id: 'visvesvaraya-museum', nameEn: 'Visvesvaraya Industrial and Technological Museum', nameKn: 'ವಿಶ್ವೇಶ್ವರಯ್ಯ ಕೈಗಾರಿಕಾ ಮತ್ತು ತಾಂತ್ರಿಕ ವಸ್ತುಸಂಗ್ರಹಾಲಯ', lat: 12.9752, lon: 77.5963, category: 'museum' },
  { id: 'iskcon', nameEn: 'ISKCON Temple', nameKn: 'ಇಸ್ಕಾನ್ ದೇವಾಲಯ', lat: 13.0098, lon: 77.5511, category: 'temple' },
  { id: 'iisc', nameEn: 'Indian Institute of Science', nameKn: 'ಭಾರತೀಯ ವಿಜ್ಞಾನ ಸಂಸ್ಥೆ', lat: 13.0217, lon: 77.5672, category: 'education' },
  { id: 'majestic', nameEn: 'Majestic', nameKn: 'ಮೆಜೆಸ್ಟಿಕ್', lat: 12.9767, lon: 77.5713, category: 'transport' },
  { id: 'mg-road', nameEn: 'MG Road', nameKn: 'ಎಂಜಿ ರೋಡ್', lat: 12.975, lon: 77.6065, category: 'commercial' },
  { id: 'church-street', nameEn: 'Church Street', nameKn: 'ಚರ್ಚ್ ಸ್ಟ್ರೀಟ್', lat: 12.9756, lon: 77.603, category: 'commercial' },
  { id: 'indiranagar', nameEn: 'Indiranagar', nameKn: 'ಇಂದಿರಾನಗರ', lat: 12.9784, lon: 77.6408, category: 'neighbourhood' },
  { id: 'koramangala', nameEn: 'Koramangala', nameKn: 'ಕೋರಮಂಗಲ', lat: 12.9352, lon: 77.6245, category: 'neighbourhood' },
  { id: 'jayanagar', nameEn: 'Jayanagar', nameKn: 'ಜಯನಗರ', lat: 12.9308, lon: 77.5838, category: 'neighbourhood' },
  { id: 'whitefield', nameEn: 'Whitefield', nameKn: 'ವೈಟ್‌ಫೀಲ್ಡ್', lat: 12.9698, lon: 77.75, category: 'tech' },
  { id: 'electronic-city', nameEn: 'Electronic City', nameKn: 'ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ', lat: 12.8452, lon: 77.6602, category: 'tech' },
  { id: 'manyata', nameEn: 'Manyata Tech Park', nameKn: 'ಮನ್ಯತಾ ಟೆಕ್ ಪಾರ್ಕ್', lat: 13.0475, lon: 77.6211, category: 'tech' },
  { id: 'orr', nameEn: 'Outer Ring Road', nameKn: 'ಹೊರ ವಲಯ ರಸ್ತೆ', lat: 12.935, lon: 77.69, category: 'transport' },
  { id: 'silk-board', nameEn: 'Silk Board Junction', nameKn: 'ಸಿಲ್ಕ್ ಬೋರ್ಡ್ ಜಂಕ್ಷನ್', lat: 12.9177, lon: 77.6238, category: 'transport' },
  { id: 'kr-puram', nameEn: 'KR Puram', nameKn: 'ಕೆ.ಆರ್. ಪುರಂ', lat: 13.0076, lon: 77.6964, category: 'neighbourhood' },
  { id: 'hebbal', nameEn: 'Hebbal', nameKn: 'ಹೆಬ್ಬಾಳ', lat: 13.0358, lon: 77.597, category: 'neighbourhood' },
  { id: 'bellandur-lake', nameEn: 'Bellandur Lake', nameKn: 'ಬೆಳ್ಳಂದೂರು ಕೆರೆ', lat: 12.935, lon: 77.667, category: 'water' },
  { id: 'ulsoor-lake', nameEn: 'Ulsoor Lake', nameKn: 'ಹಲಸೂರು ಕೆರೆ', lat: 12.9815, lon: 77.618, category: 'water' },
  { id: 'kia', nameEn: 'Kempegowda International Airport', nameKn: 'ಕೆಂಪೇಗೌಡ ಅಂತಾರಾಷ್ಟ್ರೀಯ ವಿಮಾನ ನಿಲ್ದಾಣ', lat: 13.1989, lon: 77.7069, category: 'airport' },
];

const METRO_NETWORK = {
  version: '2025-12',
  attribution: 'Namma Metro / BMRCL — status curated from public sources; verify against official maps.',
  statusDate: '2025-06',
  lines: [
    {
      id: 'purple',
      name: 'Purple Line',
      nameKn: 'ಪರ್ಪಲ್ ಲೈನ್',
      color: '#9b59b6',
      status: 'operational',
      statusDate: '2016-2023',
      stations: [
        { name: 'Baiyyappanahalli', lat: 12.9907, lon: 77.6525 },
        { name: 'Indiranagar', lat: 12.9784, lon: 77.6408 },
        { name: 'Halasuru', lat: 12.977, lon: 77.626 },
        { name: 'MG Road', lat: 12.9755, lon: 77.6065 },
        { name: 'Cubbon Park', lat: 12.9768, lon: 77.597 },
        { name: 'Vidhana Soudha', lat: 12.979, lon: 77.5915 },
        { name: 'Sir M. Visveshwaraya', lat: 12.975, lon: 77.584 },
        { name: 'Kempegowda Majestic', lat: 12.9767, lon: 77.5713 },
        { name: 'City Railway Station', lat: 12.9775, lon: 77.568 },
        { name: 'Magadi Road', lat: 12.975, lon: 77.555 },
        { name: 'Mysuru Road', lat: 12.95, lon: 77.52 },
        { name: 'Kengeri', lat: 12.908, lon: 77.485 },
      ],
    },
    {
      id: 'green',
      name: 'Green Line',
      nameKn: 'ಗ್ರೀನ್ ಲೈನ್',
      color: '#27ae60',
      status: 'operational',
      statusDate: '2017-2021',
      stations: [
        { name: 'Nagasandra', lat: 13.048, lon: 77.5005 },
        { name: 'Yeshwanthpur', lat: 13.0235, lon: 77.55 },
        { name: 'Sandal Soap Factory', lat: 13.01, lon: 77.55 },
        { name: 'Rajajinagar', lat: 12.991, lon: 77.555 },
        { name: 'Kempegowda Majestic', lat: 12.9767, lon: 77.5713, interchange: true },
        { name: 'Chickpete', lat: 12.97, lon: 77.575 },
        { name: 'National College', lat: 12.95, lon: 77.573 },
        { name: 'Lalbagh', lat: 12.9507, lon: 77.5848 },
        { name: 'South End Circle', lat: 12.94, lon: 77.58 },
        { name: 'Jayanagar', lat: 12.9308, lon: 77.5838 },
        { name: 'Banashankari', lat: 12.925, lon: 77.55 },
        { name: 'Yelachenahalli', lat: 12.9, lon: 77.57 },
      ],
    },
    {
      id: 'yellow',
      name: 'Yellow Line',
      nameKn: 'ಯೆಲ್ಲೋ ಲೈನ್',
      color: '#f1c40f',
      status: 'operational',
      statusDate: '2025-08',
      stations: [
        { name: 'RV Road', lat: 12.935, lon: 77.58 },
        { name: 'Ragigudda', lat: 12.92, lon: 77.585 },
        { name: 'Jayadeva Hospital', lat: 12.915, lon: 77.6 },
        { name: 'BTM Layout', lat: 12.916, lon: 77.61 },
        { name: 'Central Silk Board', lat: 12.9177, lon: 77.6238 },
        { name: 'Bommanahalli', lat: 12.9, lon: 77.63 },
        { name: 'Hongasandra', lat: 12.885, lon: 77.64 },
        { name: 'Kudlu Gate', lat: 12.87, lon: 77.645 },
        { name: 'Singasandra', lat: 12.86, lon: 77.65 },
        { name: 'Hosa Road', lat: 12.85, lon: 77.655 },
        { name: 'Electronics City', lat: 12.8452, lon: 77.6602 },
      ],
    },
    {
      id: 'pink',
      name: 'Pink Line',
      nameKn: 'ಪಿಂಕ್ ಲೈನ್',
      color: '#e91e8c',
      status: 'under_construction',
      statusDate: '2025-06',
      stations: [
        { name: 'Kalena Agrahara', lat: 12.87, lon: 77.58 },
        { name: 'Jayadeva Hospital', lat: 12.915, lon: 77.6, interchange: true },
        { name: 'MG Road', lat: 12.9755, lon: 77.6065, interchange: true },
        { name: 'Pottery Town', lat: 12.995, lon: 77.61 },
        { name: 'Nagawara', lat: 13.04, lon: 77.62 },
      ],
    },
    {
      id: 'blue',
      name: 'Blue Line (Airport)',
      nameKn: 'ಬ್ಲೂ ಲೈನ್',
      color: '#3498db',
      status: 'under_construction',
      statusDate: '2025-06',
      stations: [
        { name: 'KR Puram', lat: 13.0076, lon: 77.6964 },
        { name: 'Horamavu', lat: 13.03, lon: 77.66 },
        { name: 'Hebbal', lat: 13.0358, lon: 77.597 },
        { name: 'Yelahanka', lat: 13.1, lon: 77.6 },
        { name: 'Airport City', lat: 13.18, lon: 77.7 },
        { name: 'KIA Terminals', lat: 13.1989, lon: 77.7069 },
      ],
    },
    {
      id: 'orange',
      name: 'Orange Line (ORR)',
      nameKn: 'ಆರೆಂಜ್ ಲೈನ್',
      color: '#e67e22',
      status: 'proposed',
      statusDate: '2025-06',
      stations: [
        { name: 'Hebbal', lat: 13.0358, lon: 77.597 },
        { name: 'ORR Central', lat: 12.96, lon: 77.69 },
        { name: 'Bellandur', lat: 12.935, lon: 77.667 },
        { name: 'Silk Board', lat: 12.9177, lon: 77.6238 },
      ],
    },
  ],
};

function inBbox(lat, lon, [s, w, n, e]) {
  return lat >= s && lat <= n && lon >= w && lon <= e;
}

function featureCentroid(g) {
  if (!g?.length) return null;
  let lat = 0;
  let lon = 0;
  for (const p of g) {
    lat += p[0];
    lon += p[1];
  }
  return [lat / g.length, lon / g.length];
}

function featureInBbox(feat, bbox) {
  const c = featureCentroid(feat.g);
  return c ? inBbox(c[0], c[1], bbox) : false;
}

function tileIndex(lat, lon) {
  const iy = Math.floor((lat - ORIGIN[0]) / TILE_SIZE);
  const ix = Math.floor((lon - ORIGIN[1]) / TILE_SIZE);
  return { ix, iy, id: `t_${ix}_${iy}` };
}

function tileBbox(ix, iy) {
  const s = ORIGIN[0] + iy * TILE_SIZE;
  const w = ORIGIN[1] + ix * TILE_SIZE;
  return [s, w, s + TILE_SIZE, w + TILE_SIZE];
}

function ensureDir(p) {
  if (!existsSync(p)) mkdirSync(p, { recursive: true });
}

function compactBuilding(b, id) {
  return {
    id,
    g: b.g,
    h: b.h ?? null,
    l: b.l ?? null,
    t: b.t || b.building || undefined,
  };
}

function main() {
  if (!existsSync(SRC)) {
    console.error('Missing', SRC);
    process.exit(1);
  }
  ensureDir(TILES);
  const raw = JSON.parse(readFileSync(SRC, 'utf8'));
  console.log('Loaded', SRC);
  console.log('  buildings', raw.buildings?.length, 'roads', raw.roads?.length);

  const coreBuildings = (raw.buildings || []).filter((b) => featureInBbox(b, CORE_BBOX));
  const core = {
    version: '2.0.0',
    center: raw.center || [12.9716, 77.5946],
    bbox: CORE_BBOX,
    source: 'OpenStreetMap contributors (baked core snapshot)',
    snapshotNote: 'Derived from data/bengaluru-osm.json for instant first paint',
    buildings: coreBuildings.map((b, i) => compactBuilding(b, i + 1)),
    roads: (raw.roads || []).filter((r) => featureInBbox(r, CORE_BBOX)),
    metro: raw.metro || [],
    water: (raw.water || []).filter((w) => featureInBbox(w, CORE_BBOX)),
    parks: (raw.parks || []).filter((p) => featureInBbox(p, CORE_BBOX)),
    landmarks: LANDMARKS.filter((lm) => inBbox(lm.lat, lm.lon, CORE_BBOX)),
  };

  writeFileSync(join(OUT, 'bengaluru-core.json'), JSON.stringify(core));
  console.log('Wrote bengaluru-core.json', core.buildings.length, 'buildings');

  writeFileSync(join(OUT, 'landmarks.json'), JSON.stringify({ version: '1.0', landmarks: LANDMARKS }, null, 2));
  writeFileSync(join(OUT, 'metro-network.json'), JSON.stringify(METRO_NETWORK, null, 2));

  // Bucket features into tiles
  const buckets = new Map();
  function bucket(kind, feat) {
    const c = featureCentroid(feat.g);
    if (!c) return;
    if (!inBbox(c[0], c[1], METRO_BBOX)) return;
    const { id, ix, iy } = tileIndex(c[0], c[1]);
    if (!buckets.has(id)) {
      buckets.set(id, {
        id,
        ix,
        iy,
        bbox: tileBbox(ix, iy),
        buildings: [],
        roads: [],
        metro: [],
        water: [],
        parks: [],
      });
    }
    buckets.get(id)[kind].push(feat);
  }

  (raw.buildings || []).forEach((b, i) => bucket('buildings', compactBuilding(b, i + 1)));
  (raw.roads || []).forEach((r) => bucket('roads', r));
  (raw.metro || []).forEach((m) => bucket('metro', m));
  (raw.water || []).forEach((w) => bucket('water', w));
  (raw.parks || []).forEach((p) => bucket('parks', p));

  // Ensure empty coverage tiles across metro bbox for progressive loader
  const maxIy = Math.ceil((METRO_BBOX[2] - ORIGIN[0]) / TILE_SIZE);
  const maxIx = Math.ceil((METRO_BBOX[3] - ORIGIN[1]) / TILE_SIZE);
  for (let iy = 0; iy < maxIy; iy++) {
    for (let ix = 0; ix < maxIx; ix++) {
      const id = `t_${ix}_${iy}`;
      if (!buckets.has(id)) {
        buckets.set(id, {
          id,
          ix,
          iy,
          bbox: tileBbox(ix, iy),
          buildings: [],
          roads: [],
          metro: [],
          water: [],
          parks: [],
        });
      }
    }
  }

  const manifestTiles = [];
  for (const tile of buckets.values()) {
    const payload = {
      version: '2.0.0',
      center: raw.center || [12.9716, 77.5946],
      bbox: tile.bbox,
      source: 'OpenStreetMap contributors (tiled snapshot)',
      buildings: tile.buildings,
      roads: tile.roads,
      metro: tile.metro,
      water: tile.water,
      parks: tile.parks,
      landmarks: [],
    };
    const filename = `${tile.id}.json`;
    writeFileSync(join(TILES, filename), JSON.stringify(payload));
    manifestTiles.push({
      id: tile.id,
      ix: tile.ix,
      iy: tile.iy,
      bbox: tile.bbox,
      url: `tiles/${filename}`,
      buildingCount: tile.buildings.length,
      roadCount: tile.roads.length,
    });
  }

  const manifest = {
    version: '2.0.0',
    tileSizeDeg: TILE_SIZE,
    origin: ORIGIN,
    bbox: METRO_BBOX,
    tiles: manifestTiles.sort((a, b) => a.iy - b.iy || a.ix - b.ix),
  };
  writeFileSync(join(TILES, 'manifest.json'), JSON.stringify(manifest, null, 2));

  const withBuildings = manifestTiles.filter((t) => t.buildingCount > 0).length;
  console.log(
    `Tiles: ${manifestTiles.length} total, ${withBuildings} with buildings, landmarks ${LANDMARKS.length}`,
  );
}

main();
