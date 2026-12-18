import { haversineMetres, polygonAreaM2 } from '@/data/projection';

/** Straight-line distance in metres (not a navigable route). */
export function straightLineDistanceM(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
): number {
  return haversineMetres(a.lat, a.lon, b.lat, b.lon);
}

/** Approximate planar polygon area in m² from lat/lon ring. */
export function approximateAreaM2(ring: Array<[number, number]>): number {
  return polygonAreaM2(ring);
}
