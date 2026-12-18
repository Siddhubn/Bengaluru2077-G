import * as THREE from 'three';
import { project } from '@/data/projection';
import type { MetroStatus } from '@/data/types';
import { CITY_CENTER } from '@/data/types';

export interface MetroSegment {
  g: [number, number][];
  status: MetroStatus;
}

const STATUS_IDX: Record<MetroStatus, number> = {
  operational: 0,
  under_construction: 1,
  proposed: 2,
  planned: 2,
  unknown: 0,
};

export function buildMetroMesh(
  segments: MetroSegment[],
  material: THREE.Material,
  center: readonly [number, number] = CITY_CENTER,
): { mesh: THREE.LineSegments; count: number } {
  const positions: number[] = [];
  const statuses: number[] = [];
  const dists: number[] = [];
  let travel = 0;

  for (const seg of segments) {
    const st = STATUS_IDX[seg.status] ?? 0;
    for (let i = 1; i < seg.g.length; i++) {
      const a = seg.g[i - 1]!;
      const b = seg.g[i]!;
      const [x0, z0] = project(a[0], a[1], center);
      const [x1, z1] = project(b[0], b[1], center);
      positions.push(x0, 0, z0, x1, 0, z1);
      statuses.push(st, st);
      dists.push(travel, travel + 1);
      travel += Math.hypot(x1 - x0, z1 - z0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aStatus', new THREE.Float32BufferAttribute(statuses, 1));
  geo.setAttribute('aDist', new THREE.Float32BufferAttribute(dists, 1));
  const mesh = new THREE.LineSegments(geo, material);
  mesh.name = 'metro';
  return { mesh, count: segments.length };
}

export function segmentsFromNetwork(network: {
  lines: Array<{
    status: MetroStatus;
    stations: Array<{ lat: number; lon: number }>;
  }>;
}): MetroSegment[] {
  return network.lines.map((line) => ({
    status: line.status,
    g: line.stations.map((s) => [s.lat, s.lon] as [number, number]),
  }));
}
