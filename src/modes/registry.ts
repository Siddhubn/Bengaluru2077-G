import type { VizModeId } from '@/data/types';
import { VIZ_MODE_INDEX } from '@/data/types';

export interface ModeDefinition {
  id: VizModeId;
  index: number;
  label: string;
  short: string;
  description: string;
  /** RGB palette hint for UI + uPalette */
  palette: [number, number, number];
  layers: {
    buildings: boolean;
    roads: boolean;
    metro: boolean;
    water: boolean;
    parks: boolean;
    landmarks: boolean;
    traffic: boolean;
    density: boolean;
  };
  bloom: number;
  dayNightDefault: number;
}

export const MODES: ModeDefinition[] = [
  {
    id: 'reality',
    index: VIZ_MODE_INDEX.reality,
    label: 'Reality Mode',
    short: 'Reality',
    description: 'Natural geographic colours with realistic building proportions.',
    palette: [0.45, 0.48, 0.5],
    layers: {
      buildings: true,
      roads: true,
      metro: true,
      water: true,
      parks: true,
      landmarks: true,
      traffic: false,
      density: false,
    },
    bloom: 0.15,
    dayNightDefault: 0.55,
  },
  {
    id: 'cyberpunk',
    index: VIZ_MODE_INDEX.cyberpunk,
    label: 'Cyberpunk 2077 Mode',
    short: 'Cyberpunk',
    description: 'Cinematic night neon roads, illuminated structures, atmospheric pulses.',
    palette: [0.05, 0.85, 0.95],
    layers: {
      buildings: true,
      roads: true,
      metro: true,
      water: true,
      parks: false,
      landmarks: true,
      traffic: false,
      density: false,
    },
    bloom: 0.7,
    dayNightDefault: 0.85,
  },
  {
    id: 'holographic',
    index: VIZ_MODE_INDEX.holographic,
    label: 'Holographic Mode',
    short: 'Hologram',
    description: 'Translucent wireframe buildings, vertical scan planes, geo grids.',
    palette: [0.2, 0.7, 1.0],
    layers: {
      buildings: true,
      roads: true,
      metro: true,
      water: true,
      parks: true,
      landmarks: true,
      traffic: false,
      density: false,
    },
    bloom: 0.55,
    dayNightDefault: 0.75,
  },
  {
    id: 'urbanIntel',
    index: VIZ_MODE_INDEX.urbanIntel,
    label: 'Urban Intelligence Mode',
    short: 'Urban Intel',
    description: 'Analytical colour-coding by category and height with infrastructure overlays.',
    palette: [0.95, 0.55, 0.15],
    layers: {
      buildings: true,
      roads: true,
      metro: true,
      water: true,
      parks: true,
      landmarks: true,
      traffic: false,
      density: false,
    },
    bloom: 0.25,
    dayNightDefault: 0.5,
  },
  {
    id: 'metro',
    index: VIZ_MODE_INDEX.metro,
    label: 'Metro Mode',
    short: 'Metro',
    description: 'Namma Metro operational, under-construction, and proposed corridors.',
    palette: [0.7, 0.3, 0.95],
    layers: {
      buildings: true,
      roads: false,
      metro: true,
      water: false,
      parks: false,
      landmarks: true,
      traffic: false,
      density: false,
    },
    bloom: 0.45,
    dayNightDefault: 0.7,
  },
  {
    id: 'traffic',
    index: VIZ_MODE_INDEX.traffic,
    label: 'Traffic Network Mode',
    short: 'Traffic',
    description: 'Road hierarchy with clearly labeled simulated traffic flow particles.',
    palette: [1.0, 0.65, 0.1],
    layers: {
      buildings: true,
      roads: true,
      metro: false,
      water: false,
      parks: false,
      landmarks: false,
      traffic: true,
      density: false,
    },
    bloom: 0.35,
    dayNightDefault: 0.6,
  },
  {
    id: 'density',
    index: VIZ_MODE_INDEX.density,
    label: 'Density Mode',
    short: 'Density',
    description: 'GPU-rendered heatmap of building, road, and amenity density.',
    palette: [1.0, 0.2, 0.05],
    layers: {
      buildings: true,
      roads: true,
      metro: false,
      water: false,
      parks: false,
      landmarks: false,
      traffic: false,
      density: true,
    },
    bloom: 0.2,
    dayNightDefault: 0.45,
  },
  {
    id: 'green',
    index: VIZ_MODE_INDEX.green,
    label: 'Green Bengaluru Mode',
    short: 'Green',
    description: 'Parks, lakes, vegetation corridors with data-backed green/water stats.',
    palette: [0.15, 0.85, 0.4],
    layers: {
      buildings: true,
      roads: false,
      metro: false,
      water: true,
      parks: true,
      landmarks: true,
      traffic: false,
      density: false,
    },
    bloom: 0.2,
    dayNightDefault: 0.4,
  },
  {
    id: 'blueprint',
    index: VIZ_MODE_INDEX.blueprint,
    label: 'Blueprint Mode',
    short: 'Blueprint',
    description: 'Technical architectural linework, footprints, contours, monochromatic grid.',
    palette: [0.55, 0.75, 1.0],
    layers: {
      buildings: true,
      roads: true,
      metro: true,
      water: true,
      parks: true,
      landmarks: true,
      traffic: false,
      density: false,
    },
    bloom: 0.1,
    dayNightDefault: 0.35,
  },
  {
    id: 'satellite',
    index: VIZ_MODE_INDEX.satellite,
    label: 'Satellite-inspired Mode',
    short: 'Satellite*',
    description:
      'Natural terrain/vegetation palette — satellite-inspired, not live satellite imagery.',
    palette: [0.35, 0.55, 0.25],
    layers: {
      buildings: true,
      roads: true,
      metro: false,
      water: true,
      parks: true,
      landmarks: false,
      traffic: false,
      density: false,
    },
    bloom: 0.05,
    dayNightDefault: 0.35,
  },
  {
    id: 'cinematic',
    index: VIZ_MODE_INDEX.cinematic,
    label: 'Cinematic Mode',
    short: 'Cinematic',
    description: 'Choreographed camera paths and tours across Bengaluru landmarks.',
    palette: [0.15, 0.7, 0.9],
    layers: {
      buildings: true,
      roads: true,
      metro: true,
      water: true,
      parks: true,
      landmarks: true,
      traffic: false,
      density: false,
    },
    bloom: 0.55,
    dayNightDefault: 0.8,
  },
];

export function getMode(id: VizModeId): ModeDefinition {
  return MODES.find((m) => m.id === id) ?? MODES[1]!;
}

export function getModeByIndex(index: number): ModeDefinition {
  return MODES.find((m) => m.index === index) ?? MODES[1]!;
}
