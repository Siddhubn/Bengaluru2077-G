/**
 * Local contracts for the city engine while @/core is still landing.
 * HUD, tools, and experiences talk to this surface only.
 *
 * TODO: once @/core/engine exports a matching createEngine, prefer that instance
 * and keep this file as the UI-facing adapter.
 */

import type {
  CityDataset,
  HeightSource,
  LiveStats,
  QualityPreset,
  UrlViewState,
  VizModeId,
} from '@/data/types';

export type LayerId =
  | 'buildings'
  | 'roads'
  | 'metro'
  | 'water'
  | 'parks'
  | 'landmarks'
  | 'traffic'
  | 'density';

export type FeatureKind =
  | 'building'
  | 'road'
  | 'metro'
  | 'landmark'
  | 'park'
  | 'water'
  | 'place';

export interface InspectedFeature {
  id: string | number;
  kind: FeatureKind;
  name?: string;
  nameKn?: string;
  category?: string;
  lat: number;
  lon: number;
  height?: number | null;
  heightSource?: HeightSource;
  floors?: number | null;
  footprintM2?: number | null;
  roadClass?: string;
  nearbyMetro?: { name: string; distanceM: number } | null;
  osmType?: 'node' | 'way' | 'relation';
  osmId?: string | number;
}

export interface GeoPoint {
  lat: number;
  lon: number;
}

export interface FlyToTarget {
  lat: number;
  lon: number;
  alt?: number;
  hdg?: number;
  pitch?: number;
  durationMs?: number;
}

export interface XRayPlane {
  nx: number;
  ny: number;
  nz: number;
  d: number;
  enabled: boolean;
}

export interface PulseState {
  lat: number;
  lon: number;
  radiusM: number;
  enabled: boolean;
}

export interface WhatIfOverlay {
  id: string;
  label: string;
  enabled: boolean;
}

export interface EngineStatsListener {
  (stats: LiveStats): void;
}

export interface EnginePickListener {
  (feature: InspectedFeature | null): void;
}

/**
 * Expected engine surface. Real @/core/engine may expose a subset;
 * adapters fill gaps without hardcoding HUD stats.
 */
export interface CityEngine {
  readonly canvas: HTMLCanvasElement;
  setMode(id: VizModeId): void;
  getMode(): VizModeId;
  setLayer(layer: LayerId, visible: boolean): void;
  getLayers(): Record<LayerId, boolean>;
  setQuality(preset: QualityPreset['id']): void;
  getQuality(): QualityPreset['id'];
  setTimeOfDay(t: number): void;
  getTimeOfDay(): number;
  flyTo(target: FlyToTarget): void;
  resetCamera(): void;
  getViewState(): UrlViewState;
  setViewState(state: Partial<UrlViewState>): void;
  getStats(): LiveStats;
  onStats(cb: EngineStatsListener): () => void;
  onPick(cb: EnginePickListener): () => void;
  loadCoreData(): Promise<CityDataset | null>;
  getDataset(): CityDataset | null;
  start(): void;
  stop(): void;
  dispose(): void;
  screenToGeo?(clientX: number, clientY: number): GeoPoint | null;
  geoToScreen?(lat: number, lon: number): { x: number; y: number } | null;
  setPulse?(state: PulseState): void;
  setXRay?(plane: XRayPlane): void;
  setWhatIfOverlay?(overlay: WhatIfOverlay): void;
  captureFrame?(): HTMLCanvasElement | null;
  pickAt?(clientX: number, clientY: number): InspectedFeature | null;
}

export const EMPTY_STATS: LiveStats = {
  fps: 0,
  buildings: 0,
  roads: 0,
  metroStations: 0,
  loadedTiles: 0,
  triangles: 0,
  drawCalls: 0,
  coveragePct: 0,
};

export const QUALITY_PRESETS: QualityPreset[] = [
  { id: 'auto', label: 'Auto', dprCap: 1.5, bloom: true, particles: true, maxBuildings: 120000, shadows: false },
  { id: 'low', label: 'Low', dprCap: 1, bloom: false, particles: false, maxBuildings: 25000, shadows: false },
  { id: 'medium', label: 'Med', dprCap: 1.25, bloom: true, particles: false, maxBuildings: 60000, shadows: false },
  { id: 'high', label: 'High', dprCap: 1.5, bloom: true, particles: true, maxBuildings: 120000, shadows: false },
  { id: 'ultra', label: 'Ultra', dprCap: 2, bloom: true, particles: true, maxBuildings: 250000, shadows: true },
];
