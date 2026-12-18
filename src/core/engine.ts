import * as THREE from 'three';
import { CityCamera } from './camera-controls';
import {
  applyQualityToRenderer,
  attachPasses,
  createRenderer,
  resizeRenderer,
  type RendererBundle,
} from './renderer';
import { FrameStats } from './stats';
import { getQuality, resolveAutoQuality } from './quality';
import { createSharedUniforms } from '@/shaders/uniforms';
import { createCityMaterials, setModeUniforms } from '@/shaders/materials';
import { buildBuildingsMesh } from '@/geometry/buildings';
import { buildRoadsMesh } from '@/geometry/roads';
import { buildAreaMeshes } from '@/geometry/areas';
import { buildMetroMesh, segmentsFromNetwork } from '@/geometry/metro';
import { buildLandmarkMarkers } from '@/geometry/landmarks';
import { loadCoreDataset, loadLandmarks, loadMetroNetwork } from '@/data/loaders';
import { TileManager } from '@/data/tile-manager';
import { getMode } from '@/modes/registry';
import { AppState } from '@/state/app-state';
import {
  applyUrlToHistory,
  mergeViewState,
  parseUrlState,
} from '@/state/url-state';
import type { VizModeId } from '@/data/types';
import { unproject } from '@/data/projection';

export class CityEngine {
  readonly state = new AppState();
  readonly scene = new THREE.Scene();
  private bundle: RendererBundle | null = null;
  private cameraCtrl: CityCamera | null = null;
  private materials: ReturnType<typeof createCityMaterials> | null = null;
  private uniforms = createSharedUniforms();
  private stats = new FrameStats();
  private root = new THREE.Group();
  private layers: Record<string, THREE.Object3D> = {};
  private tileManager: TileManager | null = null;
  private running = false;
  private visible = true;
  private clock = new THREE.Clock();
  private pulseT = -1;
  private urlTimer = 0;
  private particles: THREE.Points | null = null;
  private statsCb?: (s: ReturnType<FrameStats['tick']>) => void;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.scene.background = new THREE.Color(0x05080c);
    this.scene.fog = new THREE.FogExp2(0x05080c, 0.00008);
    this.scene.add(this.root);
  }

  supportsWebGL2(): boolean {
    return !!this.bundle?.supportsWebGL2;
  }

  async init(onStatus?: (msg: string) => void): Promise<boolean> {
    this.bundle = createRenderer(this.canvas);
    if (!this.bundle) return false;

    this.cameraCtrl = new CityCamera(this.canvas);
    attachPasses(this.bundle, this.scene, this.cameraCtrl.camera);

    this.scene.add(new THREE.AmbientLight(0x6a90a4, 0.55));
    const key = new THREE.DirectionalLight(0xb7dceb, 0.9);
    key.position.set(4000, 6000, 2000);
    this.scene.add(key);

    this.materials = createCityMaterials(this.uniforms);
    this.layers.ground = new THREE.Group();
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(20000, 64),
      this.materials.ground,
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    (this.layers.ground as THREE.Group).add(ground);
    const grid = new THREE.GridHelper(20000, 200, 0x1a4a58, 0x0c222c);
    grid.position.y = -1.5;
    (this.layers.ground as THREE.Group).add(grid);
    this.root.add(this.layers.ground);

    onStatus?.('Loading city data…');
    this.state.setStatus('Loading city data…');

    const [{ dataset, status }, landmarks, metroNet] = await Promise.all([
      loadCoreDataset(onStatus),
      loadLandmarks(),
      loadMetroNetwork(),
    ]);

    const quality = this.state.quality;
    const built = buildBuildingsMesh(dataset.buildings, this.materials.buildings, {
      limit: quality.maxBuildings,
    });
    this.layers.buildings = built.group;
    this.root.add(built.group);
    this.stats.buildings = built.count;
    this.stats.triangles = built.triangles;

    const roads = buildRoadsMesh(dataset.roads, this.materials.roads);
    this.layers.roads = roads.mesh;
    this.root.add(roads.mesh);
    this.stats.roads = roads.count;

    this.layers.water = buildAreaMeshes(dataset.water, this.materials.water, 0.4);
    this.layers.water.name = 'water';
    this.root.add(this.layers.water);

    this.layers.parks = buildAreaMeshes(dataset.parks, this.materials.parks, 0.6);
    this.layers.parks.name = 'parks';
    this.root.add(this.layers.parks);

    const allLandmarks: import('@/data/types').LandmarkFeature[] = (
      landmarks.length ? landmarks : dataset.landmarks
    ).map((lm, i) => ({
      id: String('id' in lm ? lm.id : `lm-${i}`),
      nameEn: ('nameEn' in lm && lm.nameEn) || ('name' in lm && lm.name) || 'Landmark',
      nameKn: ('nameKn' in lm && lm.nameKn) || '',
      lat: lm.lat,
      lon: lm.lon,
      category: ('category' in lm && lm.category) || ('kind' in lm && lm.kind) || 'landmark',
    }));
    this.layers.landmarks = buildLandmarkMarkers(allLandmarks);
    this.root.add(this.layers.landmarks);

    const metroSegs = segmentsFromNetwork(metroNet);
    // Also include OSM metro ways as operational
    for (const m of dataset.metro) {
      metroSegs.push({ g: m.g, status: 'operational' });
    }
    const metro = buildMetroMesh(metroSegs, this.materials.metro);
    this.layers.metro = metro.mesh;
    this.root.add(metro.mesh);
    this.stats.metroStations = metroNet.lines.reduce((n, l) => n + l.stations.length, 0);

    this.createTrafficParticles();

    // Progressive tiles
    this.tileManager = new TileManager({
      baseUrl: `${import.meta.env.BASE_URL}data`,
      maxLoadedTiles: 16,
      onTileLoaded: (id, tile) => {
        if (!tile.buildings.length || !this.materials) return;
        const mesh = buildBuildingsMesh(tile.buildings, this.materials.buildings, {
          limit: 1500,
        });
        mesh.group.name = `tile-${id}`;
        this.layers.buildings?.add(mesh.group);
        this.stats.buildings += mesh.count;
        this.stats.loadedTiles = this.tileManager?.loadedCount ?? 0;
      },
    });
    try {
      await this.tileManager.loadManifest();
      this.stats.loadedTiles = 0;
      this.stats.coveragePct = 12;
    } catch {
      /* core-only */
    }

    this.applyMode(this.state.mode);
    this.restoreFromUrl();
    this.state.setStatus(
      `${status.toUpperCase()} · ${this.stats.buildings.toLocaleString()} buildings`,
    );

    this.bindResize();
    document.addEventListener('visibilitychange', () => {
      this.visible = document.visibilityState === 'visible';
    });

    return true;
  }

  private createTrafficParticles(): void {
    const n = 1200;
    const positions = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 8000;
      positions[i * 3 + 1] = 4 + Math.random() * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8000;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf5a524,
      size: 6,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    this.particles = new THREE.Points(geo, mat);
    this.particles.name = 'simulated-traffic';
    this.particles.visible = false;
    this.root.add(this.particles);
    this.layers.traffic = this.particles;
  }

  start(onStats?: (s: ReturnType<FrameStats['tick']>) => void): void {
    this.statsCb = onStats;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      requestAnimationFrame(loop);
      this.frame();
    };
    requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
  }

  setMode(mode: VizModeId): void {
    this.state.setMode(mode);
    this.applyMode(mode);
  }

  setDayNight(v: number): void {
    this.state.setDayNight(v);
    this.uniforms.uDayNight.value = v;
    const night = v;
    this.scene.fog = new THREE.FogExp2(
      night > 0.55 ? 0x05080c : 0x1a2430,
      0.00006 + night * 0.00004,
    );
    (this.scene.background as THREE.Color).set(night > 0.55 ? 0x05080c : 0x87a0b4);
  }

  setQuality(id: Parameters<AppState['setQuality']>[0]): void {
    this.state.setQuality(id);
    if (this.bundle) {
      const mode = getMode(this.state.mode);
      applyQualityToRenderer(this.bundle, this.state.quality, mode.bloom);
    }
  }

  triggerPulse(): void {
    this.pulseT = 0;
    this.uniforms.uPulseOrigin.value.set(
      this.cameraCtrl!.controls.target.x,
      0,
      this.cameraCtrl!.controls.target.z,
    );
  }

  setXRay(layer: AppState['xrayLayer']): void {
    this.state.xrayLayer = layer;
    if (layer === 'off') {
      this.uniforms.uXRayPlane.value.set(0, 1, 0, 1e6);
      return;
    }
    // Horizontal scanning plane rising
    this.uniforms.uXRayPlane.value.set(0, 1, 0, 40);
  }

  focusLandmark(lat: number, lon: number, altitude?: number): void {
    this.cameraCtrl?.focusOn({ lat, lon, altitude });
  }

  getCamera(): CityCamera {
    return this.cameraCtrl!;
  }

  setLayerVisible(name: string, visible: boolean): void {
    if (this.layers[name]) this.layers[name]!.visible = visible;
  }

  private applyMode(modeId: VizModeId): void {
    const mode = getMode(modeId);
    setModeUniforms(this.uniforms, mode.index, mode.palette);
    this.uniforms.uDayNight.value = this.state.dayNight || mode.dayNightDefault;
    if (this.bundle) applyQualityToRenderer(this.bundle, this.state.quality, mode.bloom);
    for (const [k, on] of Object.entries(mode.layers)) {
      this.setLayerVisible(k, on);
    }
  }

  private restoreFromUrl(): void {
    const partial = parseUrlState();
    const view = mergeViewState({ ...partial, ...this.state.toUrlPartial() });
    if (partial.mode) this.setMode(partial.mode);
    if (partial.time != null) this.setDayNight(partial.time);
    this.cameraCtrl?.applyHeadingPitch(view.hdg, view.pitch, view.alt, view.lat, view.lon);
  }

  private syncUrl(dt: number): void {
    this.urlTimer += dt;
    if (this.urlTimer < 1.2 || !this.cameraCtrl) return;
    this.urlTimer = 0;
    const v = this.cameraCtrl.getViewLatLon();
    applyUrlToHistory({
      lat: v.lat,
      lon: v.lon,
      alt: v.alt,
      hdg: v.hdg,
      pitch: v.pitch,
      mode: this.state.mode,
      time: this.state.dayNight,
    });
  }

  private updateTiles(): void {
    if (!this.tileManager || !this.cameraCtrl) return;
    const [lat, lon] = unproject(
      this.cameraCtrl.controls.target.x,
      this.cameraCtrl.controls.target.z,
    );
    const span = 0.06;
    const ids = this.tileManager.selectTiles([lat - span, lon - span, lat + span, lon + span]);
    void this.tileManager.ensureTiles(ids.slice(0, 9));
    this.stats.loadedTiles = this.tileManager.loadedCount;
    this.stats.coveragePct = Math.min(100, 12 + this.stats.loadedTiles * 4);
  }

  private frame(): void {
    if (!this.bundle || !this.cameraCtrl || !this.visible) {
      this.cameraCtrl?.update(0.016);
      return;
    }
    const dt = this.clock.getDelta();
    const t = this.clock.elapsedTime;
    this.uniforms.uTime.value = t;
    this.uniforms.uCameraPos.value.copy(this.cameraCtrl.camera.position);

    if (this.pulseT >= 0) {
      this.pulseT += dt;
      this.uniforms.uPulseRadius.value = this.pulseT * 1800;
      if (this.pulseT > 6) {
        this.pulseT = -1;
        this.uniforms.uPulseRadius.value = -1;
      }
    }

    if (this.state.xrayLayer !== 'off') {
      const y = 20 + Math.sin(t * 0.6) * 80 + 60;
      this.uniforms.uXRayPlane.value.set(0, 1, 0, -y);
    }

    if (this.particles?.visible) {
      const pos = this.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i) + dt * (20 + (i % 5) * 8);
        if (x > 4000) x = -4000;
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }

    // Auto quality adapts from last measured FPS in state
    if (this.state.quality.id === 'auto') {
      const resolved = resolveAutoQuality(this.state.stats.fps || 60, getQuality('auto'));
      if (this.bundle) {
        applyQualityToRenderer(this.bundle, resolved, getMode(this.state.mode).bloom);
      }
    }

    this.cameraCtrl.update(dt);
    this.updateTiles();
    this.syncUrl(dt);
    this.bundle.renderer.info.reset();
    this.bundle.composer.render();

    // Count visible meshes as draw calls when composer zeroes renderer.info
    let draws = 0;
    this.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.visible && mesh.geometry) draws += 1;
      const lines = obj as THREE.LineSegments;
      if (lines.isLineSegments && lines.visible) draws += 1;
    });
    this.stats.drawCalls = Math.max(draws, this.bundle.renderer.info.render.calls || 0);

    const live = this.stats.tick(this.bundle.renderer);
    this.state.setStats(live);
    this.statsCb?.(live);
  }

  private bindResize(): void {
    const onResize = () => {
      if (!this.bundle || !this.cameraCtrl) return;
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      this.cameraCtrl.camera.aspect = w / h;
      this.cameraCtrl.camera.updateProjectionMatrix();
      resizeRenderer(this.bundle, w, h);
    };
    window.addEventListener('resize', onResize);
    onResize();
  }

  getMode(): VizModeId {
    return this.state.mode;
  }

  setLayer(layer: string, visible: boolean): void {
    this.setLayerVisible(layer, visible);
  }

  getLayers(): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    for (const [k, obj] of Object.entries(this.layers)) out[k] = obj.visible;
    return out;
  }

  getQuality(): AppState['quality']['id'] {
    return this.state.quality.id;
  }

  setTimeOfDay(t: number): void {
    this.setDayNight(t);
  }

  getTimeOfDay(): number {
    return this.state.dayNight;
  }

  flyTo(target: { lat: number; lon: number; alt?: number; durationMs?: number }): void {
    this.cameraCtrl?.focusOn({
      lat: target.lat,
      lon: target.lon,
      altitude: target.alt,
      durationMs: target.durationMs,
    });
  }

  resetCamera(): void {
    this.cameraCtrl?.reset();
  }

  getViewState() {
    const v = this.cameraCtrl?.getViewLatLon();
    return {
      lat: v?.lat ?? 12.9716,
      lon: v?.lon ?? 77.5946,
      alt: v?.alt ?? 1100,
      hdg: v?.hdg ?? 35,
      pitch: v?.pitch ?? 55,
      mode: this.state.mode,
      time: this.state.dayNight,
    };
  }

  setViewState(state: {
    lat?: number;
    lon?: number;
    alt?: number;
    hdg?: number;
    pitch?: number;
    mode?: VizModeId;
    time?: number;
  }): void {
    if (state.mode) this.setMode(state.mode);
    if (state.time != null) this.setDayNight(state.time);
    if (
      state.lat != null &&
      state.lon != null &&
      state.alt != null &&
      state.hdg != null &&
      state.pitch != null
    ) {
      this.cameraCtrl?.applyHeadingPitch(state.hdg, state.pitch, state.alt, state.lat, state.lon);
    } else if (state.lat != null && state.lon != null) {
      this.focusLandmark(state.lat, state.lon, state.alt);
    }
  }

  getStats() {
    return this.state.stats;
  }

  subscribeStats(cb: (s: ReturnType<FrameStats['tick']>) => void): () => void {
    this.statsCb = cb;
    return () => {
      if (this.statsCb === cb) this.statsCb = undefined;
    };
  }

  dispose(): void {
    this.stop();
    this.bundle?.renderer.dispose();
  }
}

export async function createEngine(
  canvas: HTMLCanvasElement,
  onStatus?: (msg: string) => void,
): Promise<CityEngine | null> {
  const engine = new CityEngine(canvas);
  const ok = await engine.init(onStatus);
  if (!ok) return null;
  engine.start();
  return engine;
}
