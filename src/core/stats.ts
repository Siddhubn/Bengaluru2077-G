import type { LiveStats } from '@/data/types';
import type { WebGLRenderer } from 'three';

export class FrameStats {
  private frames = 0;
  private lastT = performance.now();
  private fps = 0;
  buildings = 0;
  roads = 0;
  metroStations = 0;
  loadedTiles = 0;
  triangles = 0;
  coveragePct = 0;

  drawCalls = 0;

  tick(renderer: WebGLRenderer): LiveStats {
    this.frames += 1;
    const now = performance.now();
    if (now - this.lastT >= 500) {
      this.fps = Math.round((this.frames * 1000) / (now - this.lastT));
      this.frames = 0;
      this.lastT = now;
    }
    const info = renderer.info;
    // EffectComposer can zero per-pass counters; prefer accumulated mesh stats.
    const tri = Math.max(this.triangles, info.render.triangles || 0);
    const draws = Math.max(this.drawCalls, info.render.calls || 0);
    return {
      fps: this.fps,
      buildings: this.buildings,
      roads: this.roads,
      metroStations: this.metroStations,
      loadedTiles: this.loadedTiles,
      triangles: tri,
      drawCalls: draws,
      coveragePct: this.coveragePct,
    };
  }
}
