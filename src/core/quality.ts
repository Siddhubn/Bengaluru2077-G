import type { QualityPreset } from '@/data/types';

export const QUALITY_PRESETS: QualityPreset[] = [
  {
    id: 'low',
    label: 'Low',
    dprCap: 1,
    bloom: false,
    particles: false,
    maxBuildings: 2500,
    shadows: false,
  },
  {
    id: 'medium',
    label: 'Medium',
    dprCap: 1.25,
    bloom: true,
    particles: false,
    maxBuildings: 4500,
    shadows: false,
  },
  {
    id: 'high',
    label: 'High',
    dprCap: 1.5,
    bloom: true,
    particles: true,
    maxBuildings: 7000,
    shadows: false,
  },
  {
    id: 'ultra',
    label: 'Ultra',
    dprCap: 2,
    bloom: true,
    particles: true,
    maxBuildings: 10000,
    shadows: true,
  },
  {
    id: 'auto',
    label: 'Auto',
    dprCap: 1.5,
    bloom: true,
    particles: true,
    maxBuildings: 6000,
    shadows: false,
  },
];

export function resolveAutoQuality(fps: number, current: QualityPreset): QualityPreset {
  if (current.id !== 'auto') return current;
  if (fps > 0 && fps < 28) return QUALITY_PRESETS.find((p) => p.id === 'low')!;
  if (fps > 0 && fps < 45) return QUALITY_PRESETS.find((p) => p.id === 'medium')!;
  return QUALITY_PRESETS.find((p) => p.id === 'high')!;
}

export function getQuality(id: QualityPreset['id']): QualityPreset {
  return QUALITY_PRESETS.find((p) => p.id === id) ?? QUALITY_PRESETS[2]!;
}
