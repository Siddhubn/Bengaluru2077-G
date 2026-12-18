import { unproject } from './city.js';
import { MODE } from './shaders.js';

export const SECTORS = {
  S1: {
    id: 'S1',
    name: 'CENTRAL / VIDHANA SOUDHA',
    lat: 12.9796,
    lon: 77.5907,
    cam: { x: 900, y: 1100, z: 1600 },
  },
  S2: {
    id: 'S2',
    name: 'INDIRANAGAR',
    lat: 12.9784,
    lon: 77.6408,
    cam: { x: 4200, y: 1200, z: 900 },
  },
  S3: {
    id: 'S3',
    name: 'KORAMANGALA',
    lat: 12.9352,
    lon: 77.6245,
    cam: { x: 2800, y: 1300, z: 4200 },
  },
  S4: {
    id: 'S4',
    name: 'ELECTRONIC CITY / ORR',
    lat: 12.845,
    lon: 77.663,
    cam: { x: 6200, y: 1800, z: 9800 },
  },
};

function pad(n, w = 2) {
  return String(n).padStart(w, '0');
}

export function createHud(api) {
  const els = {
    clock: document.getElementById('clock'),
    coords: document.getElementById('coords'),
    sectorLine: document.getElementById('sectorLine'),
    fpsTelem: document.getElementById('fpsTelem'),
    altMarker: document.getElementById('altMarker'),
    altValue: document.getElementById('altValue'),
    fov: document.getElementById('fov'),
    hdg: document.getElementById('hdg'),
    rng: document.getElementById('rng'),
    status: document.getElementById('status'),
    loadVeil: document.getElementById('loadVeil'),
    flyBtn: document.getElementById('flyBtn'),
  };

  let activeSector = 'S1';
  let osmStatus = 'INIT';
  let frames = 0;
  let fps = 0;
  let lastFpsT = performance.now();

  function setStatus(msg) {
    if (els.status) els.status.textContent = msg;
  }

  function hideLoader() {
    els.loadVeil?.classList.add('hide');
  }

  function setOsmStatus(status) {
    osmStatus = String(status || 'OSM').toUpperCase();
    updateSectorLine();
  }

  function updateSectorLine() {
    if (els.sectorLine) {
      els.sectorLine.textContent = `SECTOR ${activeSector} · OSM ${osmStatus}`;
    }
  }

  function setActiveSector(id) {
    activeSector = id;
    document.querySelectorAll('.sector').forEach((btn) => {
      const on = btn.dataset.sector === id;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const state = btn.querySelector('.sstate');
      if (state) state.textContent = on ? 'ACT' : 'PEND';
    });
    updateSectorLine();
  }

  // Mode buttons
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = Number(btn.dataset.mode);
      api.setMode(mode);
      document.querySelectorAll('[data-mode]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  els.flyBtn?.addEventListener('click', () => {
    const next = !api.getFly();
    api.setFly(next);
    els.flyBtn.classList.toggle('active', next);
    els.flyBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
  });

  document.querySelectorAll('[data-layer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layer = btn.dataset.layer;
      const next = !btn.classList.contains('active');
      btn.classList.toggle('active', next);
      btn.setAttribute('aria-pressed', next ? 'true' : 'false');
      api.setLayer(layer, next);
    });
  });

  document.querySelectorAll('.sector').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.sector;
      const sector = SECTORS[id];
      if (!sector) return;
      setActiveSector(id);
      api.flyToSector(sector);
    });
  });

  function tickClock() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const get = (t) => parts.find((p) => p.type === t)?.value || '00';
    if (els.clock) els.clock.textContent = `${get('hour')}:${get('minute')}:${get('second')}`;
  }

  function updateFrame(camera, controls, objectCount) {
    frames += 1;
    const t = performance.now();
    if (t - lastFpsT >= 500) {
      fps = Math.round((frames * 1000) / (t - lastFpsT));
      frames = 0;
      lastFpsT = t;
      if (els.fpsTelem) {
        els.fpsTelem.textContent = `FPS ${pad(fps, 2)} · OBJ ${objectCount}`;
      }
    }

    const target = controls.target;
    const [lat, lon] = unproject(target.x, target.z);
    if (els.coords) {
      els.coords.textContent = `${lat.toFixed(4)} N ${lon.toFixed(4)} E`;
    }

    const alt = Math.max(0, Math.min(1000, camera.position.y));
    const pct = 1 - alt / 1000;
    if (els.altMarker) {
      els.altMarker.style.insetBlockStart = `${pct * 100}%`;
    }
    if (els.altValue) {
      els.altValue.textContent = `+${Math.round(alt)} M`;
    }

    if (els.fov) els.fov.textContent = camera.fov.toFixed(1);

    const dx = target.x - camera.position.x;
    const dz = target.z - camera.position.z;
    let hdg = (Math.atan2(dx, -dz) * 180) / Math.PI;
    if (hdg < 0) hdg += 360;
    if (els.hdg) els.hdg.textContent = pad(Math.round(hdg), 3);

    const rng = Math.hypot(
      camera.position.x - target.x,
      camera.position.y - target.y,
      camera.position.z - target.z,
    );
    if (els.rng) els.rng.textContent = String(Math.round(rng)).padStart(4, '0');
  }

  // Clock interval
  tickClock();
  const clockId = setInterval(tickClock, 1000);

  setActiveSector('S1');

  return {
    setStatus,
    hideLoader,
    setOsmStatus,
    setActiveSector,
    updateFrame,
    dispose() {
      clearInterval(clockId);
    },
    MODE,
  };
}
