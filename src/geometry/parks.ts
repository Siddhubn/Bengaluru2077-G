import type * as THREE from 'three';
import { buildAreaMeshes } from './areas';
import type { AreaFeature } from '@/data/types';
import { CITY_CENTER } from '@/data/types';

export function buildParksMesh(
  parks: AreaFeature[],
  material: THREE.Material,
  center: readonly [number, number] = CITY_CENTER,
): THREE.Group {
  const group = buildAreaMeshes(parks, material, 0.6, center);
  group.name = 'parks';
  return group;
}
