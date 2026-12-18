import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBuildingMaterial, createGroundMaterial } from './shaders.js';
import { CITY_CENTER } from './osm.js';

const M_PER_DEG_LAT = 111320;
const M_PER_DEG_LON = 108500;

export function project(lat, lon, center = CITY_CENTER) {
  const x = (lon - center[1]) * M_PER_DEG_LON;
  const z = -(lat - center[0]) * M_PER_DEG_LAT;
  return [x, z];
}

export function unproject(x, z, center = CITY_CENTER) {
  const lon = x / M_PER_DEG_LON + center[1];
  const lat = -z / M_PER_DEG_LAT + center[0];
  return [lat, lon];
}

function lineGeometry(ways, y, center) {
  const pts = [];
  for (const w of ways) {
    const g = w.g || [];
    for (let i = 1; i < g.length; i++) {
      const [x0, z0] = project(g[i - 1][0], g[i - 1][1], center);
      const [x1, z1] = project(g[i][0], g[i][1], center);
      pts.push(x0, y, z0, x1, y, z1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

function buildingHeight(b, index) {
  if (b.h != null && !Number.isNaN(b.h)) return Math.min(240, Math.max(4, b.h));
  if (b.l != null && !Number.isNaN(b.l)) return Math.min(240, Math.max(4, b.l * 3.2));
  return 6 + (index % 9) * 2.8;
}

function extrudeBuilding(b, h, center) {
  const pts = (b.g || []).map(([lat, lon]) => {
    const [x, z] = project(lat, lon, center);
    return new THREE.Vector2(x, -z);
  });
  if (pts.length < 3) return null;
  // close ring
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (first.distanceToSquared(last) > 1e-6) pts.push(first.clone());

  const shape = new THREE.Shape(pts);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function densityGrid(buildings, center) {
  const cells = new Map();
  for (const b of buildings) {
    const g0 = b.g?.[0];
    if (!g0) continue;
    const [x, z] = project(g0[0], g0[1], center);
    const key = `${Math.floor(x / 180)},${Math.floor(z / 180)}`;
    cells.set(key, (cells.get(key) || 0) + 1);
  }
  return cells;
}

export function buildCity(dataset) {
  const center = dataset.center || CITY_CENTER;
  const root = new THREE.Group();
  root.name = 'city';

  const layers = {
    buildings: new THREE.Group(),
    roads: new THREE.Group(),
    metro: new THREE.Group(),
    water: new THREE.Group(),
    parks: new THREE.Group(),
    landmarks: new THREE.Group(),
    ground: new THREE.Group(),
  };
  Object.values(layers).forEach((g) => root.add(g));

  const buildingMat = createBuildingMaterial();
  const groundMat = createGroundMaterial();

  const ground = new THREE.Mesh(new THREE.CircleGeometry(16000, 64), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -2;
  layers.ground.add(ground);

  const grid = new THREE.GridHelper(18000, 180, 0x1a4a58, 0x0c222c);
  grid.position.y = -1.5;
  layers.ground.add(grid);

  const buildings = dataset.buildings || [];
  const cells = densityGrid(buildings, center);
  const geos = [];
  const BATCH = 1200;
  // Cap for interactive frame times on mid-range GPUs
  const limit = Math.min(buildings.length, 5500);

  for (let i = 0; i < limit; i++) {
    const b = buildings[i];
    try {
      const h = buildingHeight(b, i);
      let geo = null;
      // Tiny footprints → box proxy (faster merge)
      if ((b.g?.length || 0) <= 5) {
        const xs = [];
        const zs = [];
        for (const [lat, lon] of b.g) {
          const [x, z] = project(lat, lon, center);
          xs.push(x);
          zs.push(z);
        }
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minZ = Math.min(...zs);
        const maxZ = Math.max(...zs);
        const w = Math.max(4, maxX - minX);
        const dpth = Math.max(4, maxZ - minZ);
        geo = new THREE.BoxGeometry(w, h, dpth);
        geo.translate((minX + maxX) / 2, h / 2, (minZ + maxZ) / 2);
      } else {
        geo = extrudeBuilding(b, h, center);
      }
      if (!geo) continue;
      const g0 = b.g[0];
      const [x, z] = project(g0[0], g0[1], center);
      const d = Math.min(1, (cells.get(`${Math.floor(x / 180)},${Math.floor(z / 180)}`) || 1) / 28);
      const count = geo.attributes.position.count;
      geo.setAttribute('localDensity', new THREE.Float32BufferAttribute(new Float32Array(count).fill(d), 1));
      // Drop unused attrs that break mergeGeometries across Box vs Extrude
      if (geo.getIndex()) geo = geo.toNonIndexed();
      geos.push(geo);
    } catch {
      /* skip bad polygons */
    }

    if (geos.length >= BATCH) {
      const batch = geos.splice(0, geos.length);
      const merged = mergeGeometries(batch, false);
      batch.forEach((g) => g.dispose());
      if (merged) layers.buildings.add(new THREE.Mesh(merged, buildingMat));
    }
  }
  if (geos.length) {
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (merged) layers.buildings.add(new THREE.Mesh(merged, buildingMat));
  }

  // Roads
  if (dataset.roads?.length) {
    const roadGeo = lineGeometry(dataset.roads, 1.5, center);
    const roadMat = new THREE.LineBasicMaterial({
      color: 0x2a8aa8,
      transparent: true,
      opacity: 0.72,
    });
    layers.roads.add(new THREE.LineSegments(roadGeo, roadMat));
  }

  // Metro — color by line hint when present
  const metroByLine = { purple: [], green: [], yellow: [], other: [] };
  for (const m of dataset.metro || []) {
    const line = (m.line || '').toLowerCase();
    if (line.includes('purple') || line === 'purple') metroByLine.purple.push(m);
    else if (line.includes('green') || line === 'green') metroByLine.green.push(m);
    else if (line.includes('yellow') || line === 'yellow') metroByLine.yellow.push(m);
    else metroByLine.other.push(m);
  }
  const metroColors = {
    purple: 0xb44cff,
    green: 0x2adf7a,
    yellow: 0xe8c23a,
    other: 0xd16cff,
  };
  for (const [key, ways] of Object.entries(metroByLine)) {
    if (!ways.length) continue;
    const geo = lineGeometry(ways, 8, center);
    const mat = new THREE.LineBasicMaterial({
      color: metroColors[key],
      transparent: true,
      opacity: 0.92,
    });
    mat.userData.baseColor = metroColors[key];
    layers.metro.add(new THREE.LineSegments(geo, mat));
  }

  // Water
  if (dataset.water?.length) {
    const geo = lineGeometry(dataset.water, 0.8, center);
    layers.water.add(
      new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({ color: 0x2a7fff, transparent: true, opacity: 0.75 }),
      ),
    );
  }

  // Parks
  if (dataset.parks?.length) {
    const geo = lineGeometry(dataset.parks, 1.2, center);
    layers.parks.add(
      new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({ color: 0x1fa86a, transparent: true, opacity: 0.55 }),
      ),
    );
  }

  // Landmarks — thin vertical markers + labels as sprites-lite (points)
  const lm = dataset.landmarks || [];
  if (lm.length) {
    const positions = [];
    for (const mark of lm) {
      const [x, z] = project(mark.lat, mark.lon, center);
      positions.push(x, 40, z, x, 180, z);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(28, 34, 24),
        new THREE.MeshBasicMaterial({
          color: 0x9fd4e8,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 2, z);
      layers.landmarks.add(ring);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.6, 160, 6),
        new THREE.MeshBasicMaterial({ color: 0xb8e7f5, transparent: true, opacity: 0.65 }),
      );
      stem.position.set(x, 80, z);
      layers.landmarks.add(stem);
    }
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    layers.landmarks.add(
      new THREE.LineSegments(
        beamGeo,
        new THREE.LineBasicMaterial({ color: 0xd7f4ff, transparent: true, opacity: 0.35 }),
      ),
    );
  }

  return {
    root,
    layers,
    buildingMat,
    groundMat,
    stats: {
      buildings: Math.min(buildings.length, limit),
      roads: dataset.roads?.length || 0,
      metro: dataset.metro?.length || 0,
      landmarks: lm.length,
      sourceBuildings: buildings.length,
    },
  };
}

export function setLayerVisible(layers, name, visible) {
  if (layers[name]) layers[name].visible = visible;
}
