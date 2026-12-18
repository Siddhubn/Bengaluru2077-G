import { MODES } from '@/modes/registry';
import { QUALITY_PRESETS } from '@/core/quality';
import type { CityEngine } from '@/core/engine';
import type { LandmarkFeature, LiveStats } from '@/data/types';
import { createCommandPalette } from './command-palette';
import { TOURS } from '@/experiences/tours';
import { NEIGHBOURHOODS, CURATED_PLACES } from '@/ui/catalog';
import { exportPostcard } from '@/experiences/postcard';
import { haversineMetres } from '@/data/projection';

export interface HudApi {
  engine: CityEngine;
  landmarks: LandmarkFeature[];
}

export function mountHud(root: HTMLElement, api: HudApi): {
  setStatus: (msg: string) => void;
  hideLoader: () => void;
  updateStats: (s: LiveStats) => void;
  updateCoords: (lat: number, lon: number) => void;
} {
  const places =
    api.landmarks.length > 0
      ? api.landmarks
      : CURATED_PLACES.map((p) => ({
          id: p.id,
          nameEn: p.nameEn,
          nameKn: p.nameKn,
          lat: p.lat,
          lon: p.lon,
          category: p.category,
        }));

  root.innerHTML = `
    <div class="load-veil" id="loadVeil" role="status" aria-live="polite">
      <div class="load-inner">
        <div class="load-code">BENGALURU 2077</div>
        <div class="load-msg" id="status">Initializing city mesh…</div>
      </div>
    </div>

    <header class="hud-top">
      <div class="brand glass">
        <div class="brand-title">BENGALURU 2077</div>
        <div class="brand-sub">THE CITY BEYOND THE MAP</div>
        <div class="brand-coords" id="coords">12.9716 N · 77.5946 E</div>
      </div>
      <div class="stats-chip glass" id="statsChip" aria-live="polite">
        FPS <strong id="stFps">—</strong> · BLD <strong id="stBld">—</strong> · RDS <strong id="stRds">—</strong><br/>
        METRO <strong id="stMetro">—</strong> · TILES <strong id="stTiles">—</strong> · TRI <strong id="stTri">—</strong><br/>
        DRAW <strong id="stDraw">—</strong> · COV <strong id="stCov">—</strong>%
      </div>
    </header>

    <aside class="hud-left" aria-label="Modes and layers">
      <section class="panel glass">
        <h2>VISUALIZATION</h2>
        <div class="mode-grid" id="modeGrid"></div>
      </section>
      <section class="panel glass">
        <h2>LAYERS</h2>
        <div class="layer-row" id="layerRow"></div>
      </section>
      <section class="panel glass">
        <h2>SEARCH</h2>
        <div class="search-row">
          <input id="searchInput" type="search" placeholder="English / ಕನ್ನಡ" aria-label="Search locations" />
        </div>
        <div id="searchResults" class="layer-row" style="margin-top:8px"></div>
      </section>
      <section class="panel glass inspector" id="inspector">
        <h2>INSPECTOR</h2>
        <p style="margin:0;font-size:0.68rem;color:var(--muted)">Search or select a landmark to inspect.</p>
      </section>
    </aside>

    <aside class="hud-right" aria-label="Tools and tours">
      <section class="panel glass">
        <h2>NEIGHBOURHOODS</h2>
        <div class="layer-row" id="hoodRow"></div>
      </section>
      <section class="panel glass">
        <h2>SIGNATURE</h2>
        <div class="layer-row">
          <button type="button" class="tool-btn" data-action="pulse">Urban Pulse</button>
          <button type="button" class="tool-btn" data-action="xray">City X-Ray</button>
          <button type="button" class="tool-btn" data-action="postcard">Postcard</button>
          <button type="button" class="tool-btn" data-action="whatif">What-if Lab</button>
          <button type="button" class="tool-btn" data-action="street">Street Level</button>
          <button type="button" class="tool-btn" data-action="reset">Reset Camera</button>
          <button type="button" class="tool-btn" data-action="fullscreen">Fullscreen</button>
          <button type="button" class="tool-btn" data-action="attrs">Data / Attribution</button>
        </div>
      </section>
      <section class="panel glass">
        <h2>CINEMATIC TOURS</h2>
        <div class="layer-row" id="tourRow"></div>
      </section>
      <section class="panel glass">
        <h2>MEASURE</h2>
        <p style="margin:0 0 6px;font-size:0.64rem;color:var(--muted)">Straight-line only — not navigable routing.</p>
        <div class="layer-row">
          <button type="button" class="tool-btn" id="measureBtn">Distance A→B</button>
        </div>
        <div id="measureOut" style="margin-top:6px;font-size:0.68rem;color:var(--amber)"></div>
      </section>
    </aside>

    <div class="tour-caption glass hidden" id="tourCaption"></div>

    <footer class="hud-bottom">
      <div class="control-bar glass">
        <label class="sr-only" for="timeSlider">Time of day</label>
        <input class="slider" id="timeSlider" type="range" min="0" max="100" value="72" title="Day to night" />
        <select id="qualitySelect" aria-label="Quality preset"></select>
        <button type="button" class="tool-btn" id="paletteBtn" title="Command palette (Ctrl+K)">⌘K</button>
        <a class="tool-btn" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OSM</a>
      </div>
      <div class="minimap-wrap glass">
        <canvas id="minimap" width="140" height="140" aria-label="Minimap"></canvas>
        <div class="compass" aria-hidden="true"><span id="compassNeedle">N</span></div>
      </div>
    </footer>

    <div class="palette-overlay hidden" id="paletteOverlay">
      <div class="palette glass">
        <input id="paletteInput" placeholder="Type a command…" aria-label="Command palette" />
        <div class="cmd-list" id="cmdList"></div>
      </div>
    </div>

    <div class="modal hidden" id="attrModal" role="dialog" aria-modal="true" aria-labelledby="attrTitle">
      <div class="modal-card glass">
        <h3 id="attrTitle">Data & Attribution</h3>
        <p>Map data © OpenStreetMap contributors (ODbL). Building heights use measured OSM <code>height</code> / <code>building:levels</code> when present; otherwise deterministic estimates by type/footprint — never random.</p>
        <p>Metro corridor status is curated from public BMRCL information and may lag official updates. Traffic particles are <strong>simulated</strong>, not live. Satellite mode is palette-inspired, not live imagery.</p>
        <p>What-if overlays are hypothetical scenarios, kept separate from verified OSM geometry.</p>
        <button type="button" class="tool-btn" id="attrClose">Close</button>
      </div>
    </div>
  `;

  const modeGrid = root.querySelector('#modeGrid')!;
  for (const m of MODES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mode-btn${m.id === api.engine.state.mode ? ' active' : ''}`;
    btn.textContent = m.short;
    btn.title = m.description;
    btn.addEventListener('click', () => {
      api.engine.setMode(m.id);
      modeGrid.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
    modeGrid.appendChild(btn);
  }

  const layers = ['buildings', 'roads', 'metro', 'water', 'parks', 'landmarks', 'traffic'];
  const layerRow = root.querySelector('#layerRow')!;
  for (const name of layers) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'layer-btn active';
    btn.textContent = name.slice(0, 5).toUpperCase();
    btn.setAttribute('aria-pressed', 'true');
    btn.addEventListener('click', () => {
      const on = !btn.classList.contains('active');
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      api.engine.setLayerVisible(name, on);
    });
    layerRow.appendChild(btn);
  }

  const hoodRow = root.querySelector('#hoodRow')!;
  for (const n of NEIGHBOURHOODS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn';
    btn.textContent = n.name;
    btn.addEventListener('click', () => api.engine.focusLandmark(n.lat, n.lon, n.alt));
    hoodRow.appendChild(btn);
  }

  const tourRow = root.querySelector('#tourRow')!;
  const caption = root.querySelector('#tourCaption') as HTMLElement;
  for (const tour of TOURS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool-btn';
    btn.textContent = tour.name;
    btn.addEventListener('click', () => void runTour(api, tour.id, caption));
    tourRow.appendChild(btn);
  }

  const qualitySelect = root.querySelector('#qualitySelect') as HTMLSelectElement;
  for (const q of QUALITY_PRESETS) {
    const opt = document.createElement('option');
    opt.value = q.id;
    opt.textContent = q.label;
    if (q.id === 'auto') opt.selected = true;
    qualitySelect.appendChild(opt);
  }
  qualitySelect.addEventListener('change', () => {
    api.engine.setQuality(qualitySelect.value as 'auto');
  });

  const timeSlider = root.querySelector('#timeSlider') as HTMLInputElement;
  timeSlider.addEventListener('input', () => {
    api.engine.setDayNight(Number(timeSlider.value) / 100);
  });

  const searchInput = root.querySelector('#searchInput') as HTMLInputElement;
  const searchResults = root.querySelector('#searchResults')!;
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    searchResults.innerHTML = '';
    if (q.length < 2) return;
    const hits = places
      .filter(
        (l) =>
          l.nameEn.toLowerCase().includes(q) ||
          l.nameKn.includes(searchInput.value.trim()) ||
          l.nameKn.toLowerCase().includes(q),
      )
      .slice(0, 8);
    for (const hit of hits) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-btn';
      btn.textContent = hit.nameEn;
      btn.addEventListener('click', () => {
        api.engine.focusLandmark(hit.lat, hit.lon, 900);
        showInspector(root.querySelector('#inspector')!, hit);
      });
      searchResults.appendChild(btn);
    }
  });

  root.querySelectorAll('[data-action]').forEach((el) => {
    el.addEventListener('click', () => {
      const action = (el as HTMLElement).dataset.action;
      if (action === 'pulse') api.engine.triggerPulse();
      if (action === 'xray') {
        const next = api.engine.state.xrayLayer === 'off' ? 'buildings' : 'off';
        api.engine.setXRay(next);
      }
      if (action === 'postcard') void exportPostcard(api.engine);
      if (action === 'whatif') {
        api.engine.state.whatIf =
          api.engine.state.whatIf === 'off' ? 'metroExpansion' : 'off';
        if (api.engine.state.whatIf !== 'off') api.engine.setMode('metro');
      }
      if (action === 'street') {
        const cam = api.engine.getCamera();
        cam.setStreetLevel(!cam.isStreetLevel());
      }
      if (action === 'reset') api.engine.getCamera().reset();
      if (action === 'fullscreen') {
        if (!document.fullscreenElement) void document.documentElement.requestFullscreen();
        else void document.exitFullscreen();
      }
      if (action === 'attrs') root.querySelector('#attrModal')!.classList.remove('hidden');
    });
  });
  root.querySelector('#attrClose')?.addEventListener('click', () => {
    root.querySelector('#attrModal')!.classList.add('hidden');
  });

  let measureA: LandmarkFeature | null = null;
  root.querySelector('#measureBtn')?.addEventListener('click', () => {
    const out = root.querySelector('#measureOut')!;
    out.textContent = 'Select two landmarks via search — next two focuses define A and B.';
    const orig = api.engine.focusLandmark.bind(api.engine);
    let step = 0;
    api.engine.focusLandmark = (lat: number, lon: number, alt?: number) => {
      orig(lat, lon, alt);
      const lm = places.find((l) => Math.abs(l.lat - lat) < 1e-4 && Math.abs(l.lon - lon) < 1e-4);
      if (!lm) return;
      if (step === 0) {
        measureA = lm;
        step = 1;
        out.textContent = `A: ${lm.nameEn} — select B`;
      } else if (measureA) {
        const metres = haversineMetres(measureA.lat, measureA.lon, lm.lat, lm.lon);
        out.textContent = `Straight-line ${measureA.nameEn} → ${lm.nameEn}: ${(metres / 1000).toFixed(2)} km (not a driving route)`;
        api.engine.focusLandmark = orig;
        step = 0;
      }
    };
  });

  createCommandPalette(root, { ...api, landmarks: places });

  const mini = root.querySelector('#minimap') as HTMLCanvasElement;
  const mctx = mini.getContext('2d')!;
  const drawMini = (lat: number, lon: number, hdg: number) => {
    mctx.clearRect(0, 0, 140, 140);
    mctx.fillStyle = '#071018';
    mctx.fillRect(0, 0, 140, 140);
    mctx.strokeStyle = 'rgba(61,231,255,0.25)';
    for (let i = 0; i < 140; i += 14) {
      mctx.beginPath();
      mctx.moveTo(i, 0);
      mctx.lineTo(i, 140);
      mctx.stroke();
      mctx.beginPath();
      mctx.moveTo(0, i);
      mctx.lineTo(140, i);
      mctx.stroke();
    }
    for (const lm of places) {
      const x = ((lm.lon - 77.45) / (77.78 - 77.45)) * 140;
      const y = (1 - (lm.lat - 12.84) / (13.2 - 12.84)) * 140;
      mctx.fillStyle = '#3de7ff';
      mctx.fillRect(x - 1, y - 1, 2, 2);
    }
    const cx = ((lon - 77.45) / (77.78 - 77.45)) * 140;
    const cy = (1 - (lat - 12.84) / (13.2 - 12.84)) * 140;
    mctx.fillStyle = '#f5a524';
    mctx.beginPath();
    mctx.arc(cx, cy, 3, 0, Math.PI * 2);
    mctx.fill();
    const needle = root.querySelector('#compassNeedle') as HTMLElement;
    needle.style.transform = `rotate(${-hdg}deg)`;
  };

  mini.addEventListener('click', (e) => {
    const rect = mini.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const lon = 77.45 + x * (77.78 - 77.45);
    const lat = 13.2 - y * (13.2 - 12.84);
    api.engine.focusLandmark(lat, lon, 1400);
  });

  return {
    setStatus(msg: string) {
      const el = root.querySelector('#status');
      if (el) el.textContent = msg;
    },
    hideLoader() {
      const veil = root.querySelector('#loadVeil');
      if (!veil) return;
      veil.classList.add('hide');
      veil.setAttribute('aria-hidden', 'true');
      (veil as HTMLElement).style.pointerEvents = 'none';
      window.setTimeout(() => veil.remove(), 450);
    },
    updateStats(s: LiveStats) {
      const set = (id: string, v: string) => {
        const el = root.querySelector(id);
        if (el) el.textContent = v;
      };
      set('#stFps', String(s.fps || '—'));
      set('#stBld', s.buildings.toLocaleString());
      set('#stRds', s.roads.toLocaleString());
      set('#stMetro', String(s.metroStations));
      set('#stTiles', String(s.loadedTiles));
      set('#stTri', s.triangles.toLocaleString());
      set('#stDraw', String(s.drawCalls));
      set('#stCov', String(Math.round(s.coveragePct)));
    },
    updateCoords(lat: number, lon: number) {
      const el = root.querySelector('#coords');
      if (el) el.textContent = `${lat.toFixed(4)} N · ${lon.toFixed(4)} E`;
      const view = api.engine.getCamera().getViewLatLon();
      drawMini(lat, lon, view.hdg);
    },
  };
}

function showInspector(el: Element, lm: LandmarkFeature): void {
  el.innerHTML = `
    <h2>INSPECTOR</h2>
    <dl>
      <dt>Name</dt><dd>${lm.nameEn}</dd>
      <dt>ಕನ್ನಡ</dt><dd>${lm.nameKn || '—'}</dd>
      <dt>Category</dt><dd>${lm.category}</dd>
      <dt>Coords</dt><dd>${lm.lat.toFixed(5)}, ${lm.lon.toFixed(5)}</dd>
      <dt>OSM</dt><dd><a href="https://www.openstreetmap.org/#map=17/${lm.lat}/${lm.lon}" target="_blank" rel="noopener noreferrer">Open map</a></dd>
    </dl>
  `;
}

async function runTour(api: HudApi, tourId: string, caption: HTMLElement): Promise<void> {
  const tour = TOURS.find((t) => t.id === tourId);
  if (!tour) return;
  api.engine.setMode('cinematic');
  caption.classList.remove('hidden');
  for (const stop of tour.waypoints) {
    caption.textContent = stop.caption;
    api.engine.focusLandmark(stop.lat, stop.lon, stop.alt);
    await wait(3200);
  }
  caption.classList.add('hidden');
}

function wait(ms: number): Promise<void> {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return new Promise((r) => setTimeout(r, reduce ? Math.min(ms, 400) : ms));
}
