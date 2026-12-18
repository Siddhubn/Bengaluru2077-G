import type { HeightSource } from './types';

const LEVEL_HEIGHT_M = 3.2;
const MAX_HEIGHT_M = 240;
const MIN_HEIGHT_M = 4;

export interface HeightResult {
  height: number;
  source: HeightSource;
}

/** Deterministic height — never random skyscrapers. */
export function resolveBuildingHeight(opts: {
  measuredHeight: number | null | undefined;
  levels: number | null | undefined;
  buildingType?: string | null;
  footprintM2?: number;
}): HeightResult {
  const { measuredHeight, levels, buildingType, footprintM2 = 0 } = opts;

  if (measuredHeight != null && !Number.isNaN(measuredHeight) && measuredHeight > 0) {
    return {
      height: clamp(measuredHeight, MIN_HEIGHT_M, MAX_HEIGHT_M),
      source: 'measured',
    };
  }

  if (levels != null && !Number.isNaN(levels) && levels > 0) {
    return {
      height: clamp(levels * LEVEL_HEIGHT_M, MIN_HEIGHT_M, MAX_HEIGHT_M),
      source: 'levels',
    };
  }

  return {
    height: clamp(estimateByType(buildingType, footprintM2), MIN_HEIGHT_M, MAX_HEIGHT_M),
    source: 'estimated',
  };
}

function estimateByType(buildingType: string | null | undefined, footprintM2: number): number {
  const t = (buildingType || 'yes').toLowerCase();

  if (t.includes('tower') || t === 'skyscraper') return 72;
  if (t.includes('apartments') || t.includes('residential')) {
    if (footprintM2 > 2500) return 28;
    if (footprintM2 > 800) return 18;
    return 12;
  }
  if (t.includes('commercial') || t.includes('retail') || t.includes('office')) {
    if (footprintM2 > 4000) return 36;
    if (footprintM2 > 1200) return 22;
    return 14;
  }
  if (t.includes('industrial') || t.includes('warehouse')) return 10;
  if (t.includes('school') || t.includes('university') || t.includes('hospital')) return 16;
  if (t.includes('temple') || t.includes('church') || t.includes('mosque')) return 14;
  if (t.includes('garage') || t.includes('shed') || t.includes('hut')) return 5;
  if (t.includes('house') || t.includes('detached') || t.includes('semidetached')) return 8;

  // Footprint-driven default for generic building=yes
  if (footprintM2 > 5000) return 24;
  if (footprintM2 > 1500) return 14;
  if (footprintM2 > 400) return 9;
  return 7;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
