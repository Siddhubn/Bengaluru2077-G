import * as THREE from 'three';
import { project } from '@/data/projection';
import type { LandmarkFeature } from '@/data/types';
import { CITY_CENTER } from '@/data/types';

export function buildLandmarkMarkers(
  landmarks: LandmarkFeature[],
  center: readonly [number, number] = CITY_CENTER,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'landmarks';
  const mat = new THREE.MeshBasicMaterial({
    color: 0xb8e7f5,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x3de7ff,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (const lm of landmarks) {
    const [x, z] = project(lm.lat, lm.lon, center);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 140, 6), mat);
    stem.position.set(x, 70, z);
    stem.userData.landmark = lm;
    group.add(stem);

    const ring = new THREE.Mesh(new THREE.RingGeometry(22, 28, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 2, z);
    ring.userData.landmark = lm;
    group.add(ring);
  }
  return group;
}
