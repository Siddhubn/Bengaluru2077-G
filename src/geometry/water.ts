import type * as THREE from 'three';
import { buildAreaMeshes } from './areas';
import type { AreaFeature } from '@/data/types';
import { CITY_CENTER } from '@/data/types';

export function buildWaterMesh(
  water: AreaFeature[],
  material: THREE.Material,
  center: readonly [number, number] = CITY_CENTER,
): THREE.Group {
  const group = buildAreaMeshes(water, material, 0.4, center);
  group.name = 'water';
  return group;
}
