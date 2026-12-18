import type { LiveStats, QualityPreset, UrlViewState, VizModeId } from '@/data/types';
import { DEFAULT_VIEW } from './url-state';
import { getQuality } from '@/core/quality';

type Listener = () => void;

export class AppState {
  mode: VizModeId = DEFAULT_VIEW.mode;
  dayNight = DEFAULT_VIEW.time;
  quality: QualityPreset = getQuality('auto');
  labelsKn = true;
  streetLevel = false;
  pulseActive = false;
  xrayLayer: 'off' | 'buildings' | 'transport' | 'water' | 'vegetation' | 'metro' = 'off';
  whatIf: 'off' | 'greenCorridors' | 'metroExpansion' = 'off';
  stats: LiveStats = {
    fps: 0,
    buildings: 0,
    roads: 0,
    metroStations: 0,
    loadedTiles: 0,
    triangles: 0,
    drawCalls: 0,
    coveragePct: 0,
  };
  selectedId: number | null = null;
  status = 'Booting…';
  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }

  setMode(mode: VizModeId): void {
    this.mode = mode;
    this.emit();
  }

  setDayNight(v: number): void {
    this.dayNight = Math.min(1, Math.max(0, v));
    this.emit();
  }

  setQuality(id: QualityPreset['id']): void {
    this.quality = getQuality(id);
    this.emit();
  }

  setStats(stats: LiveStats): void {
    this.stats = stats;
    this.emit();
  }

  setStatus(msg: string): void {
    this.status = msg;
    this.emit();
  }

  toUrlPartial(): Pick<UrlViewState, 'mode' | 'time'> {
    return {
      mode: this.mode,
      time: this.dayNight,
    };
  }
}
