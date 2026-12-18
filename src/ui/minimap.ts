import type { CityDataset, UrlViewState } from '@/data/types';
import { el, prefersReducedMotion } from './dom';

export interface MinimapHandle {
  root: HTMLElement;
  setDataset(dataset: CityDataset | null): void;
  updateView(view: UrlViewState): void;
  dispose(): void;
}

const SIZE = 168;

export function createMinimap(onJump: (lat: number, lon: number) => void): MinimapHandle {
  const canvas = el('canvas', {
    class: 'minimap-canvas hud-interactive',
    width: String(SIZE),
    height: String(SIZE),
    role: 'img',
    'aria-label': 'Interactive city minimap. Click to fly the camera.',
    tabindex: '0',
  }) as HTMLCanvasElement;

  const needle = el('span', { class: 'compass-needle' });
  const compass = el('div', {
    class: 'compass hud-interactive',
    role: 'img',
    'aria-label': 'Compass heading',
  }, [needle, el('span', { text: 'N' })]);

  const root = el('div', { class: 'minimap-wrap' }, [compass, canvas]);
  const ctx = canvas.getContext('2d');

  let dataset: CityDataset | null = null;
  let view: UrlViewState | null = null;
  let bbox: [number, number, number, number] = [12.78, 77.42, 13.24, 77.82];

  function project(lat: number, lon: number): [number, number] {
    const [s, w, n, e] = bbox;
    const x = ((lon - w) / (e - w)) * SIZE;
    const y = ((n - lat) / (n - s)) * SIZE;
    return [x, y];
  }

  function unproject(x: number, y: number): { lat: number; lon: number } {
    const [s, w, n, e] = bbox;
    return {
      lon: w + (x / SIZE) * (e - w),
      lat: n - (y / SIZE) * (n - s),
    };
  }

  function draw(): void {
    if (!ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = 'rgba(5,8,12,0.88)';
    ctx.fillRect(0, 0, SIZE, SIZE);

    ctx.strokeStyle = 'rgba(61,231,255,0.18)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const p = (SIZE / 4) * i;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, SIZE);
      ctx.moveTo(0, p);
      ctx.lineTo(SIZE, p);
      ctx.stroke();
    }

    if (dataset) {
      ctx.strokeStyle = 'rgba(61,231,255,0.35)';
      ctx.lineWidth = 0.6;
      for (const road of dataset.roads) {
        strokeRing(ctx, road.g, project, false);
      }
      ctx.strokeStyle = 'rgba(139,92,246,0.7)';
      ctx.lineWidth = 1.2;
      for (const metro of dataset.metro) {
        strokeRing(ctx, metro.g, project, false);
      }
      ctx.fillStyle = 'rgba(61,231,255,0.22)';
      for (const b of dataset.buildings) {
        const g0 = b.g[0];
        if (!g0) continue;
        const [x, y] = project(g0[0], g0[1]);
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }

    if (view) {
      const [x, y] = project(view.lat, view.lon);
      ctx.fillStyle = '#f5a524';
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function jumpFromEvent(clientX: number, clientY: number): void {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * SIZE;
    const y = ((clientY - rect.top) / rect.height) * SIZE;
    const geo = unproject(x, y);
    onJump(geo.lat, geo.lon);
  }

  canvas.addEventListener('click', (ev) => jumpFromEvent(ev.clientX, ev.clientY));
  canvas.addEventListener('keydown', (ev) => {
    if (!view) return;
    const step = 0.004;
    if (ev.key === 'ArrowUp') onJump(view.lat + step, view.lon);
    else if (ev.key === 'ArrowDown') onJump(view.lat - step, view.lon);
    else if (ev.key === 'ArrowLeft') onJump(view.lat, view.lon - step);
    else if (ev.key === 'ArrowRight') onJump(view.lat, view.lon + step);
    else return;
    ev.preventDefault();
  });

  return {
    root,
    setDataset(next) {
      dataset = next;
      if (next?.bbox) bbox = next.bbox;
      draw();
    },
    updateView(next) {
      view = next;
      const deg = prefersReducedMotion() ? 0 : next.hdg;
      needle.style.transform = `rotate(${deg}deg)`;
      compass.setAttribute('aria-label', `Compass heading ${Math.round(next.hdg)} degrees`);
      draw();
    },
    dispose() {
      root.remove();
    },
  };
}

function strokeRing(
  ctx: CanvasRenderingContext2D,
  ring: [number, number][],
  project: (lat: number, lon: number) => [number, number],
  close: boolean,
): void {
  if (ring.length < 2) return;
  ctx.beginPath();
  ring.forEach(([lat, lon], i) => {
    const [x, y] = project(lat, lon);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  if (close) ctx.closePath();
  ctx.stroke();
}
