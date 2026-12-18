import type { CityEngine } from '@/ui/engine-api';
import { el } from '@/ui/dom';

export interface PulseHandle {
  root: HTMLElement;
  setActive(on: boolean): void;
  tick(dt: number): void;
  dispose(): void;
}

export function createUrbanPulse(engine: CityEngine): PulseHandle {
  let active = false;
  let radius = 200;
  const origin = { lat: 12.9716, lon: 77.5946 };

  const status = el('p', { class: 'note', text: 'Radar idle. Origin follows the camera target.' });
  const toggle = el('button', { type: 'button', class: 'hud-btn', 'aria-pressed': 'false', text: 'Start pulse' });
  const closeBtn = el('button', { type: 'button', class: 'hud-btn', text: 'Close' });
  const root = el('section', {
    class: 'panel glass pulse-panel hud-interactive hidden',
    hidden: true,
    'aria-labelledby': 'pulse-title',
  });
  root.append(
    el('div', { class: 'panel-head' }, [
      el('h2', { class: 'panel-title', id: 'pulse-title', text: 'Urban Pulse' }),
      closeBtn,
    ]),
    el('p', {
      class: 'note',
      text: 'A visual radar sweep over the twin. It is an experience overlay, not a live sensor feed.',
    }),
    toggle,
    status,
  );

  function apply(): void {
    engine.setPulse?.({
      lat: origin.lat,
      lon: origin.lon,
      radiusM: active ? radius : -1,
      enabled: active,
    });
    toggle.setAttribute('aria-pressed', active ? 'true' : 'false');
    toggle.textContent = active ? 'Stop pulse' : 'Start pulse';
    status.textContent = active
      ? `Sweeping from ${origin.lat.toFixed(4)}, ${origin.lon.toFixed(4)} · ${Math.round(radius)} m`
      : 'Radar idle. Origin follows the camera target.';
  }

  toggle.addEventListener('click', () => {
    active = !active;
    if (active) radius = 200;
    apply();
  });
  closeBtn.addEventListener('click', () => setActivePanel(false));

  function setActivePanel(on: boolean): void {
    root.classList.toggle('hidden', !on);
    if (on) root.removeAttribute('hidden');
    else {
      root.setAttribute('hidden', '');
      active = false;
      apply();
    }
  }

  return {
    root,
    setActive: setActivePanel,
    tick(dt) {
      if (!active) return;
      const view = engine.getViewState();
      origin.lat = view.lat;
      origin.lon = view.lon;
      radius += dt * 420;
      if (radius > 2800) radius = 180;
      apply();
    },
    dispose() {
      active = false;
      apply();
      root.remove();
    },
  };
}
