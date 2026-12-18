/**
 * Equirectangular city projection around Bengaluru centre plus geodesic helpers.
 * Local frame: +X east, +Y up, +Z south (north is −Z), metres.
 */

import { CITY_CENTER_LAT, CITY_CENTER_LON, type LatLon } from '@/data/types';

export const EARTH_RADIUS_M = 6_371_008.8;

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function metersPerDegree(latDeg: number): { lat: number; lon: number } {
  const lat = latDeg * DEG2RAD;
  const mLat = 111_132.92 - 559.82 * Math.cos(2 * lat) + 1.175 * Math.cos(4 * lat) - 0.0023 * Math.cos(6 * lat);
  const mLon = 111_412.84 * Math.cos(lat) - 93.5 * Math.cos(3 * lat) + 0.118 * Math.cos(5 * lat);
  return { lat: mLat, lon: mLon };
}

export const CITY_METERS = metersPerDegree(CITY_CENTER_LAT);

type CenterArg = number | readonly [number, number] | undefined;

function resolveCenter(
  center?: CenterArg,
  centerLon?: number,
): { lat: number; lon: number } {
  if (Array.isArray(center)) {
    return { lat: center[0], lon: center[1] };
  }
  if (typeof center === 'number') {
    return { lat: center, lon: centerLon ?? CITY_CENTER_LON };
  }
  return { lat: CITY_CENTER_LAT, lon: CITY_CENTER_LON };
}

/** Tuple [x, z] that also exposes .x / .z for both call styles. */
export type ProjectedXZ = [x: number, z: number] & { x: number; z: number };
export type UnprojectedLL = [lat: number, lon: number] & { lat: number; lon: number };

function projected(x: number, z: number): ProjectedXZ {
  const out = [x, z] as ProjectedXZ;
  out.x = x;
  out.z = z;
  return out;
}

function unprojected(lat: number, lon: number): UnprojectedLL {
  const out = [lat, lon] as UnprojectedLL;
  out.lat = lat;
  out.lon = lon;
  return out;
}

export function project(
  lat: number,
  lon: number,
  center?: CenterArg,
  centerLon?: number,
): ProjectedXZ {
  const c = resolveCenter(center, centerLon);
  const m = c.lat === CITY_CENTER_LAT ? CITY_METERS : metersPerDegree(c.lat);
  return projected((lon - c.lon) * m.lon, -(lat - c.lat) * m.lat);
}

export function unproject(
  x: number,
  z: number,
  center?: CenterArg,
  centerLon?: number,
): UnprojectedLL {
  const c = resolveCenter(center, centerLon);
  const m = c.lat === CITY_CENTER_LAT ? CITY_METERS : metersPerDegree(c.lat);
  return unprojected(c.lat - z / m.lat, c.lon + x / m.lon);
}

export function projectRing(
  ring: LatLon[],
  center?: CenterArg,
  centerLon?: number,
): ProjectedXZ[] {
  return ring.map(([lat, lon]) => project(lat, lon, center, centerLon));
}

/** Parser helper: footprint area in m². `center` is accepted for call-site compatibility. */
export function footprintAreaFromRing(
  ring: Array<[number, number]>,
  _center?: readonly [number, number],
): number {
  return polygonAreaM2(ring as LatLon[]);
}

/** Great-circle distance in metres (Haversine). */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const φ1 = lat1 * DEG2RAD;
  const φ2 = lat2 * DEG2RAD;
  const Δφ = (lat2 - lat1) * DEG2RAD;
  const Δλ = (lon2 - lon1) * DEG2RAD;
  const sΔφ = Math.sin(Δφ / 2);
  const sΔλ = Math.sin(Δλ / 2);
  const a = sΔφ * sΔφ + Math.cos(φ1) * Math.cos(φ2) * sΔλ * sΔλ;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function haversineLatLon(a: LatLon, b: LatLon): number {
  return haversineDistance(a[0], a[1], b[0], b[1]);
}

/** Alias used by measure tools / HUD. */
export const haversineMetres = haversineDistance;

/**
 * Geodesic-approximate polygon area (m²).
 * Uses local equirectangular projection + shoelace, which is accurate at city scale.
 * Ring may be open or closed; orientation is ignored (absolute area).
 */
export function polygonAreaM2(ring: LatLon[]): number {
  if (ring.length < 3) return 0;
  const pts = ring.slice();
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    pts.push([first[0], first[1]]);
  }
  const originLat = pts[0][0];
  const originLon = pts[0][1];
  const m = metersPerDegree(originLat);
  let sum = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const x1 = (pts[i][1] - originLon) * m.lon;
    const y1 = (pts[i][0] - originLat) * m.lat;
    const x2 = (pts[i + 1][1] - originLon) * m.lon;
    const y2 = (pts[i + 1][0] - originLat) * m.lat;
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) * 0.5;
}

/** Spherical excess area on the authalic sphere — used as a cross-check for large rings. */
export function sphericalPolygonAreaM2(ring: LatLon[]): number {
  if (ring.length < 3) return 0;
  const pts = ring.slice();
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) pts.push([first[0], first[1]]);

  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const lon1 = pts[i][1] * DEG2RAD;
    const lat1 = pts[i][0] * DEG2RAD;
    const lon2 = pts[i + 1][1] * DEG2RAD;
    const lat2 = pts[i + 1][0] * DEG2RAD;
    total += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }
  return Math.abs((total * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
}

export function ringCentroid(ring: LatLon[]): LatLon {
  if (ring.length === 0) return [CITY_CENTER_LAT, CITY_CENTER_LON];
  let lat = 0;
  let lon = 0;
  const n = ring.length;
  const closed = n > 1 && ring[0][0] === ring[n - 1][0] && ring[0][1] === ring[n - 1][1];
  const count = closed ? n - 1 : n;
  for (let i = 0; i < count; i++) {
    lat += ring[i][0];
    lon += ring[i][1];
  }
  return [lat / count, lon / count];
}

export function ringBBox(ring: LatLon[]): [number, number, number, number] {
  let south = Infinity;
  let west = Infinity;
  let north = -Infinity;
  let east = -Infinity;
  for (const [lat, lon] of ring) {
    if (lat < south) south = lat;
    if (lat > north) north = lat;
    if (lon < west) west = lon;
    if (lon > east) east = lon;
  }
  return [south, west, north, east];
}

export function headingFromDelta(dx: number, dz: number): number {
  // 0° north, clockwise, matching camera heading convention.
  const deg = Math.atan2(dx, -dz) * RAD2DEG;
  return (deg + 360) % 360;
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
