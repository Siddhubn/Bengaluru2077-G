/** Shared city dataset types for the Bengaluru 2077 engine. */

export const CITY_CENTER_LAT = 12.9716;
export const CITY_CENTER_LON = 77.5946;
export const CITY_CENTER: readonly [number, number] = [CITY_CENTER_LAT, CITY_CENTER_LON];

export type LatLon = [lat: number, lon: number];

/** Axis-aligned bbox in geographic degrees: south, west, north, east. */
export type GeoBBox = [south: number, west: number, north: number, east: number];

export type HeightSource = 'measured' | 'levels' | 'estimated' | 'unavailable';

export type DatasetSource = 'baked' | 'overpass' | 'cache' | 'tiles' | 'empty' | 'merged' | string;

export enum VizMode {
  Reality = 0,
  Cyberpunk2077 = 1,
  Holographic = 2,
  UrbanIntelligence = 3,
  Metro = 4,
  TrafficNetwork = 5,
  Density = 6,
  GreenBengaluru = 7,
  Blueprint = 8,
  SatelliteInspired = 9,
  Cinematic = 10,
}

export type VizModeId =
  | 'reality'
  | 'cyberpunk'
  | 'holographic'
  | 'urbanIntel'
  | 'metro'
  | 'traffic'
  | 'density'
  | 'green'
  | 'blueprint'
  | 'satellite'
  | 'cinematic';

export const VIZ_MODE_COUNT = 11;

export const VIZ_MODE_INDEX: Record<VizModeId, number> = {
  reality: VizMode.Reality,
  cyberpunk: VizMode.Cyberpunk2077,
  holographic: VizMode.Holographic,
  urbanIntel: VizMode.UrbanIntelligence,
  metro: VizMode.Metro,
  traffic: VizMode.TrafficNetwork,
  density: VizMode.Density,
  green: VizMode.GreenBengaluru,
  blueprint: VizMode.Blueprint,
  satellite: VizMode.SatelliteInspired,
  cinematic: VizMode.Cinematic,
};

export const VIZ_MODE_NAMES: Record<VizMode, string> = {
  [VizMode.Reality]: 'Reality',
  [VizMode.Cyberpunk2077]: 'Cyberpunk 2077',
  [VizMode.Holographic]: 'Holographic',
  [VizMode.UrbanIntelligence]: 'Urban Intelligence',
  [VizMode.Metro]: 'Metro',
  [VizMode.TrafficNetwork]: 'Traffic Network',
  [VizMode.Density]: 'Density',
  [VizMode.GreenBengaluru]: 'Green Bengaluru',
  [VizMode.Blueprint]: 'Blueprint',
  [VizMode.SatelliteInspired]: 'Satellite Inspired',
  [VizMode.Cinematic]: 'Cinematic',
};

export interface BuildingFeature {
  id: string | number;
  /** Footprint ring as [lat, lon] pairs. */
  g: LatLon[];
  height: number;
  heightSource: HeightSource;
  /** OSM height tag in metres when measured. */
  h: number | null;
  /** OSM building:levels when present. */
  l: number | null;
  building?: string;
  buildingType?: string;
  name?: string;
  nameKn?: string;
  areaM2?: number;
  footprintM2?: number;
}

export type RoadClass =
  | 'motorway'
  | 'trunk'
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'residential'
  | 'service'
  | 'other';

export interface RoadFeature {
  id: string | number;
  g: LatLon[];
  /** Compact OSM highway class token (e.g. pri, res). */
  c: string;
  klass?: RoadClass;
  widthM?: number;
  name?: string;
}

export type MetroLineId = 'purple' | 'green' | 'yellow' | 'pink' | 'blue' | 'other';

export type MetroStatus =
  | 'operational'
  | 'under_construction'
  | 'proposed'
  | 'planned'
  | 'unknown';

export interface MetroFeature {
  id: string | number;
  g: LatLon[];
  n: string | null;
  line?: MetroLineId | string;
  status?: MetroStatus;
}

export type MetroWayFeature = MetroFeature;

export interface WaterFeature {
  id: string | number;
  g: LatLon[];
  n: string | null;
}

export interface ParkFeature {
  id: string | number;
  g: LatLon[];
  n: string | null;
}

export type AreaFeature = WaterFeature;

export interface Landmark {
  id: string;
  name: string;
  nameEn?: string;
  nameKn?: string;
  lat: number;
  lon: number;
  kind?: string;
  category?: string;
}

export interface LandmarkFeature {
  id: string;
  nameEn: string;
  nameKn: string;
  lat: number;
  lon: number;
  category: string;
  name?: string;
  enhanced?: boolean;
}

export interface CityDataset {
  center: LatLon | [number, number];
  bbox?: GeoBBox | [number, number, number, number];
  buildings: BuildingFeature[];
  roads: RoadFeature[];
  metro: MetroFeature[];
  water: WaterFeature[];
  parks: ParkFeature[];
  landmarks: Array<Landmark | LandmarkFeature>;
  source: DatasetSource;
}

export interface TileRef {
  id: string;
  bbox: GeoBBox | [number, number, number, number];
  url: string;
  lod?: number;
  count?: number;
  roads?: number;
  water?: number;
  parks?: number;
  bytes?: number;
  buildingCount?: number;
  roadCount?: number;
  hash?: string;
  ix?: number;
  iy?: number;
}

export interface TileManifest {
  version: number | string;
  center?: LatLon | [number, number];
  bbox: GeoBBox | [number, number, number, number];
  tileSize?: number;
  tileSizeDeg?: number;
  origin?: [number, number];
  rows?: number;
  cols?: number;
  totalTiles?: number;
  populatedTiles?: number;
  totals?: {
    buildings: number;
    roads: number;
    water: number;
    parks: number;
  };
  tiles: TileRef[];
}

export interface TilePayload {
  id: string;
  buildings: unknown[];
  roads: unknown[];
  metro?: unknown[];
  water?: unknown[];
  parks?: unknown[];
  landmarks?: unknown[];
}

export interface LatLonPoint {
  lat: number;
  lon: number;
}

export interface UrlViewState {
  lat: number;
  lon: number;
  alt: number;
  hdg: number;
  pitch: number;
  mode: VizModeId;
  time: number;
}

export interface QualityPreset {
  id: 'low' | 'medium' | 'high' | 'ultra' | 'auto';
  label: string;
  dprCap: number;
  bloom: boolean;
  particles: boolean;
  maxBuildings: number;
  shadows: boolean;
}

export interface LiveStats {
  fps: number;
  buildings: number;
  roads: number;
  metroStations: number;
  loadedTiles: number;
  triangles: number;
  drawCalls: number;
  coveragePct: number;
}
