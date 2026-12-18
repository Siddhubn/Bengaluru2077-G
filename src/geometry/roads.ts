import * as THREE from 'three';
import { project } from '@/data/projection';
import type { RoadFeature } from '@/data/types';
import { CITY_CENTER } from '@/data/types';

const CLASS_WEIGHT: Record<string, number> = {
  motorway: 5,
  trunk: 4.5,
  primary: 4,
  secondary: 3,
  tertiary: 2,
  residential: 1,
  service: 0.5,
  mot: 5,
  tru: 4.5,
  pri: 4,
  sec: 3,
  ter: 2,
  res: 1,
  ser: 0.5,
};

export function buildRoadsMesh(
  roads: RoadFeature[],
  material: THREE.Material,
  center: readonly [number, number] = CITY_CENTER,
): { mesh: THREE.LineSegments; count: number } {
  const positions: number[] = [];
  const classes: number[] = [];
  let travel = 0;

  for (const road of roads) {
    const g = road.g;
    const w = CLASS_WEIGHT[road.c] ?? CLASS_WEIGHT[road.c.slice(0, 3)] ?? 1;
    for (let i = 1; i < g.length; i++) {
      const a = g[i - 1]!;
      const b = g[i]!;
      const [x0, z0] = project(a[0], a[1], center);
      const [x1, z1] = project(b[0], b[1], center);
      // encode travel distance in y for shader flow, flattened in shader
      positions.push(x0, travel, z0, x1, travel + 1, z1);
      classes.push(w, w);
      travel += Math.hypot(x1 - x0, z1 - z0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aClass', new THREE.Float32BufferAttribute(classes, 1));
  const mesh = new THREE.LineSegments(geo, material);
  mesh.name = 'roads';
  return { mesh, count: roads.length };
}
