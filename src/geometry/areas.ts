import * as THREE from 'three';
import { project } from '@/data/projection';
import type { AreaFeature } from '@/data/types';
import { CITY_CENTER } from '@/data/types';

function shapeFromRing(
  ring: [number, number][],
  center: readonly [number, number],
): THREE.Shape | null {
  if (ring.length < 3) return null;
  const pts = ring.map(([lat, lon]) => {
    const [x, z] = project(lat, lon, center);
    return new THREE.Vector2(x, -z);
  });
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  if (first.distanceToSquared(last) > 1e-6) pts.push(first.clone());
  return new THREE.Shape(pts);
}

export function buildAreaMeshes(
  areas: AreaFeature[],
  material: THREE.Material,
  y: number,
  center: readonly [number, number] = CITY_CENTER,
): THREE.Group {
  const group = new THREE.Group();
  for (const area of areas) {
    const shape = shapeFromRing(area.g, center);
    if (!shape) continue;
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.y = y;
    group.add(mesh);
  }
  return group;
}
