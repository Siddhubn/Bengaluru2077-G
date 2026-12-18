export {
  resolveBuildingHeight,
  type HeightResult,
} from '@/data/height';

export function heightSourceLabel(source: 'measured' | 'levels' | 'estimated'): string {
  if (source === 'measured') return 'Measured OSM height';
  if (source === 'levels') return 'Derived from building:levels';
  return 'Estimated from type and footprint';
}

export function heightSourceIndex(source: 'measured' | 'levels' | 'estimated'): number {
  if (source === 'measured') return 0;
  if (source === 'levels') return 1;
  return 2;
}
