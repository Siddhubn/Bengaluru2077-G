import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { project } from '@/data/projection';
import type { BuildingFeature } from '@/data/types';
import { CITY_CENTER } from '@/data/types';

const CATEGORY_MAP: Record<string, number> = {
  apartments: 1,
  residential: 1,
  house: 1,
  commercial: 2,
  retail: 2,
  office: 3,
  industrial: 4,
  school: 5,
  university: 5,
  hospital: 5,
  yes: 0,
};

function categoryOf(b: BuildingFeature): number {
  return CATEGORY_MAP[(b.buildingType || 'yes').toLowerCase()] ?? 0;
}

function densityGrid(buildings: BuildingFeature[], center: readonly [number, number]) {
  const cells = new Map<string, number>();
  for (const b of buildings) {
    const g0 = b.g[0];
    if (!g0) continue;
    const [x, z] = project(g0[0], g0[1], center);
    const key = `${Math.floor(x / 180)},${Math.floor(z / 180)}`;
    cells.set(key, (cells.get(key) || 0) + 1);
  }
  return cells;
}

function extrude(b: BuildingFeature, center: readonly [number, number]): THREE.BufferGeometry | null {
  const h = b.height;
  const pts = b.g.map(([lat, lon]) => {
    const [x, z] = project(lat, lon, center);
    return new THREE.Vector2(x, -z);
  });
  if (pts.length < 3) return null;
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  if (first.distanceToSquared(last) > 1e-6) pts.push(first.clone());

  if (pts.length <= 5) {
    const xs: number[] = [];
    const zs: number[] = [];
    for (const [lat, lon] of b.g) {
      const [x, z] = project(lat, lon, center);
      xs.push(x);
      zs.push(z);
    }
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);
    const geo = new THREE.BoxGeometry(
      Math.max(4, maxX - minX),
      h,
      Math.max(4, maxZ - minZ),
    );
    geo.translate((minX + maxX) / 2, h / 2, (minZ + maxZ) / 2);
    return geo;
  }

  const shape = new THREE.Shape(pts);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function buildBuildingsMesh(
  buildings: BuildingFeature[],
  material: THREE.Material,
  opts: { center?: readonly [number, number]; limit?: number } = {},
): { group: THREE.Group; count: number; triangles: number } {
  const center = opts.center ?? CITY_CENTER;
  const limit = Math.min(buildings.length, opts.limit ?? 8000);
  const cells = densityGrid(buildings.slice(0, limit), center);
  const group = new THREE.Group();
  group.name = 'buildings';
  const geos: THREE.BufferGeometry[] = [];
  let triangles = 0;
  const BATCH = 800;

  const flush = () => {
    if (!geos.length) return;
    const batch = geos.splice(0, geos.length);
    const merged = mergeGeometries(batch, false);
    batch.forEach((g) => g.dispose());
    if (merged) {
      const idx = merged.index;
      triangles += idx ? idx.count / 3 : (merged.getAttribute('position')?.count || 0) / 3;
      group.add(new THREE.Mesh(merged, material));
    }
  };

  for (let i = 0; i < limit; i++) {
    const b = buildings[i]!;
    try {
      let geo = extrude(b, center);
      if (!geo) continue;
      const g0 = b.g[0]!;
      const [x, z] = project(g0[0], g0[1], center);
      const d = Math.min(1, (cells.get(`${Math.floor(x / 180)},${Math.floor(z / 180)}`) || 1) / 28);
      const count = geo.attributes.position!.count;
      const ids = new Float32Array(count).fill(Number(b.id) || i + 1);
      const dens = new Float32Array(count).fill(d);
      const cats = new Float32Array(count).fill(categoryOf(b));
      geo.setAttribute('aId', new THREE.BufferAttribute(ids, 1));
      geo.setAttribute('aDensity', new THREE.BufferAttribute(dens, 1));
      geo.setAttribute('aCategory', new THREE.BufferAttribute(cats, 1));
      if (geo.getIndex()) geo = geo.toNonIndexed();
      geos.push(geo);
      if (geos.length >= BATCH) flush();
    } catch {
      /* skip */
    }
  }
  flush();

  return { group, count: limit, triangles: Math.floor(triangles) };
}
