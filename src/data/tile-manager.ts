import { idbGet, idbSet, idbDelete } from './cache';
import { normalizeDataset } from './osm-parser';
import type { CityDataset, TileManifest } from './types';

export interface TileManagerOptions {
  baseUrl: string;
  maxLoadedTiles?: number;
  onTileLoaded?: (id: string, data: CityDataset) => void;
  onTileEvicted?: (id: string) => void;
}

interface Inflight {
  promise: Promise<CityDataset | null>;
  controller: AbortController;
}

export class TileManager {
  private manifest: TileManifest | null = null;
  private loaded = new Map<string, CityDataset>();
  private lru: string[] = [];
  private inflight = new Map<string, Inflight>();
  private readonly maxLoaded: number;
  private readonly baseUrl: string;
  private readonly onTileLoaded?: (id: string, data: CityDataset) => void;
  private readonly onTileEvicted?: (id: string) => void;

  constructor(opts: TileManagerOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, '');
    this.maxLoaded = opts.maxLoadedTiles ?? 24;
    this.onTileLoaded = opts.onTileLoaded;
    this.onTileEvicted = opts.onTileEvicted;
  }

  get loadedCount(): number {
    return this.loaded.size;
  }

  getManifest(): TileManifest | null {
    return this.manifest;
  }

  async loadManifest(): Promise<TileManifest> {
    const url = `${this.baseUrl}/tiles/manifest.json`;
    const res = await fetch(url, { cache: 'force-cache' });
    if (!res.ok) throw new Error(`Tile manifest HTTP ${res.status}`);
    this.manifest = (await res.json()) as TileManifest;
    return this.manifest;
  }

  /** Select tile ids whose bbox intersects the view bbox [s,w,n,e]. */
  selectTiles(viewBbox: [number, number, number, number]): string[] {
    if (!this.manifest) return [];
    const [vs, vw, vn, ve] = viewBbox;
    return this.manifest.tiles
      .filter((t) => {
        const [ts, tw, tn, te] = t.bbox;
        return !(te < vw || tw > ve || tn < vs || ts > vn);
      })
      .map((t) => t.id);
  }

  async ensureTiles(ids: string[]): Promise<void> {
    const wanted = new Set(ids);
    // Cancel obsolete inflight
    for (const [id, job] of this.inflight) {
      if (!wanted.has(id)) {
        job.controller.abort();
        this.inflight.delete(id);
      }
    }

    await Promise.all(ids.map((id) => this.loadTile(id)));
  }

  getTile(id: string): CityDataset | undefined {
    return this.loaded.get(id);
  }

  private async loadTile(id: string): Promise<CityDataset | null> {
    if (this.loaded.has(id)) {
      this.touch(id);
      return this.loaded.get(id)!;
    }
    const existing = this.inflight.get(id);
    if (existing) return existing.promise;

    const controller = new AbortController();
    const promise = this.fetchTile(id, controller.signal);
    this.inflight.set(id, { promise, controller });
    try {
      const data = await promise;
      if (data) {
        this.loaded.set(id, data);
        this.touch(id);
        this.evictIfNeeded();
        this.onTileLoaded?.(id, data);
      }
      return data;
    } finally {
      this.inflight.delete(id);
    }
  }

  private async fetchTile(id: string, signal: AbortSignal): Promise<CityDataset | null> {
    const cached = await idbGet<unknown>(`tile:${id}`);
    if (cached) return normalizeDataset(cached);

    const meta = this.manifest?.tiles.find((t) => t.id === id);
    if (!meta) return null;
    const url = meta.url.startsWith('http')
      ? meta.url
      : `${this.baseUrl}/${meta.url.replace(/^\//, '')}`;

    try {
      const res = await fetch(url, { signal, cache: 'force-cache' });
      if (!res.ok) return null;
      const raw = await res.json();
      await idbSet(`tile:${id}`, raw);
      return normalizeDataset(raw);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return null;
      return null;
    }
  }

  private touch(id: string): void {
    const idx = this.lru.indexOf(id);
    if (idx >= 0) this.lru.splice(idx, 1);
    this.lru.push(id);
  }

  private evictIfNeeded(): void {
    while (this.loaded.size > this.maxLoaded && this.lru.length) {
      const oldest = this.lru.shift()!;
      if (!this.loaded.has(oldest)) continue;
      this.loaded.delete(oldest);
      void idbDelete(`tile:${oldest}`);
      this.onTileEvicted?.(oldest);
    }
  }
}

/** Pure helper exported for unit tests. */
export function tilesIntersectingBbox(
  tiles: TileManifest['tiles'],
  viewBbox: [number, number, number, number],
): string[] {
  const [vs, vw, vn, ve] = viewBbox;
  return tiles
    .filter((t) => {
      const [ts, tw, tn, te] = t.bbox;
      return !(te < vw || tw > ve || tn < vs || ts > vn);
    })
    .map((t) => t.id);
}
