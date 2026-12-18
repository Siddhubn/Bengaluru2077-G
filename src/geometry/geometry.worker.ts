/// <reference lib="webworker" />

import { project } from '@/data/projection';
import { CITY_CENTER } from '@/data/types';

export interface WorkerBuilding {
  id: number;
  g: Array<[number, number]>;
  height: number;
  buildingType?: string;
}

export interface ExtrudeRequest {
  id: number;
  type: 'extrude-buildings';
  buildings: WorkerBuilding[];
  center?: [number, number];
}

export interface ExtrudeResponse {
  id: number;
  type: 'extrude-buildings';
  positions: Float32Array;
  normals: Float32Array;
  ids: Float32Array;
  categories: Float32Array;
  buildingCount: number;
}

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

function ringXZ(
  g: Array<[number, number]>,
  center: readonly [number, number],
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (const [lat, lon] of g) {
    const p = project(lat, lon, center);
    pts.push([p[0], p[1]]);
  }
  if (pts.length >= 2) {
    const a = pts[0]!;
    const b = pts[pts.length - 1]!;
    if (a[0] !== b[0] || a[1] !== b[1]) pts.push([a[0], a[1]]);
  }
  return pts;
}

function pushTri(
  positions: number[],
  normals: number[],
  ids: number[],
  cats: number[],
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  n: [number, number, number],
  id: number,
  cat: number,
): void {
  positions.push(...a, ...b, ...c);
  normals.push(...n, ...n, ...n);
  ids.push(id, id, id);
  cats.push(cat, cat, cat);
}

function extrudeBuilding(
  b: WorkerBuilding,
  center: readonly [number, number],
  positions: number[],
  normals: number[],
  ids: number[],
  cats: number[],
): void {
  const ring = ringXZ(b.g, center);
  if (ring.length < 4) return;
  const h = Math.max(4, b.height);
  const cat = CATEGORY_MAP[(b.buildingType || 'yes').toLowerCase()] ?? 0;
  const id = b.id;

  let cx = 0;
  let cz = 0;
  const nRing = ring.length - 1;
  for (let i = 0; i < nRing; i++) {
    cx += ring[i]![0];
    cz += ring[i]![1];
  }
  cx /= nRing;
  cz /= nRing;

  for (let i = 0; i < nRing; i++) {
    const p0 = ring[i]!;
    const p1 = ring[i + 1]!;
    const roofA: [number, number, number] = [cx, h, cz];
    const roofB: [number, number, number] = [p0[0], h, p0[1]];
    const roofC: [number, number, number] = [p1[0], h, p1[1]];
    pushTri(positions, normals, ids, cats, roofA, roofB, roofC, [0, 1, 0], id, cat);

    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz) || 1;
    const nx = dz / len;
    const nz = -dx / len;
    const bl: [number, number, number] = [p0[0], 0, p0[1]];
    const br: [number, number, number] = [p1[0], 0, p1[1]];
    const tr: [number, number, number] = [p1[0], h, p1[1]];
    const tl: [number, number, number] = [p0[0], h, p0[1]];
    pushTri(positions, normals, ids, cats, bl, br, tr, [nx, 0, nz], id, cat);
    pushTri(positions, normals, ids, cats, bl, tr, tl, [nx, 0, nz], id, cat);
  }
}

self.onmessage = (ev: MessageEvent<ExtrudeRequest>) => {
  const msg = ev.data;
  if (!msg || msg.type !== 'extrude-buildings') return;
  const center = msg.center ?? ([CITY_CENTER[0], CITY_CENTER[1]] as [number, number]);
  const positions: number[] = [];
  const normals: number[] = [];
  const ids: number[] = [];
  const cats: number[] = [];
  for (const b of msg.buildings) {
    try {
      extrudeBuilding(b, center, positions, normals, ids, cats);
    } catch {
      /* skip bad ring */
    }
  }
  const response: ExtrudeResponse = {
    id: msg.id,
    type: 'extrude-buildings',
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    ids: new Float32Array(ids),
    categories: new Float32Array(cats),
    buildingCount: msg.buildings.length,
  };
  (self as DedicatedWorkerGlobalScope).postMessage(response, [
    response.positions.buffer,
    response.normals.buffer,
    response.ids.buffer,
    response.categories.buffer,
  ]);
};
