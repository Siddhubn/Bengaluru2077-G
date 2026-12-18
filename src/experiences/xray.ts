import type { CityEngine } from '@/ui/engine-api';
import { el } from '@/ui/dom';

export interface XRayHandle {
  root: HTMLElement;
  setActive(on: boolean): void;
  dispose(): void;
}

export function createCityXRay(engine: CityEngine): XRayHandle {
  let enabled = false;
  let axis: 'x' | 'y' | 'z' = 'y';
  let offset = 40;

  const axisSel = el('select', { class: 'search-input', 'aria-label': 'Clipping axis' }) as HTMLSelectElement;
  for (const value of ['x', 'y', 'z'] as const) {
    const opt = el('option', { value, text: value.toUpperCase() });
    axisSel.append(opt);
  }
  axisSel.value = 'y';

  const slider = el('input', {
    type: 'range',
    min: '-400',
    max: '400',
    value: String(offset),
    'aria-label': 'Clipping plane offset in metres',
  }) as HTMLInputElement;

  const toggle = el('button', { type: 'button', class: 'hud-btn', 'aria-pressed': 'false', text: 'Enable clip' });
  const closeBtn = el('button', { type: 'button', class: 'hud-btn', text: 'Close' });
  const readout = el('p', { class: 'note' });

  const root = el('section', {
    class: 'panel glass xray-panel hud-interactive hidden',
    hidden: true,
    'aria-labelledby': 'xray-title',
  });
  root.append(
    el('div', { class: 'panel-head' }, [
      el('h2', { class: 'panel-title', id: 'xray-title', text: 'City X-Ray' }),
      closeBtn,
    ]),
    el('p', { class: 'note', text: 'A clipping plane cuts the twin so interiors and stacked fabric can be inspected.' }),
    axisSel,
    el('label', { class: 'slider-field' }, [el('span', { class: 'kicker', text: 'Offset m' }), slider]),
    toggle,
    readout,
  );

  function apply(): void {
    const n = axis === 'x' ? [1, 0, 0] : axis === 'y' ? [0, 1, 0] : [0, 0, 1];
    engine.setXRay?.({
      nx: n[0]!,
      ny: n[1]!,
      nz: n[2]!,
      d: offset,
      enabled,
    });
    toggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    toggle.textContent = enabled ? 'Disable clip' : 'Enable clip';
    readout.textContent = enabled ? `Plane ${axis.toUpperCase()} · offset ${offset} m` : 'Clipping off';
  }

  axisSel.addEventListener('change', () => {
    axis = axisSel.value as 'x' | 'y' | 'z';
    apply();
  });
  slider.addEventListener('input', () => {
    offset = Number(slider.value);
    apply();
  });
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    apply();
  });
  closeBtn.addEventListener('click', () => setActive(false));

  function setActive(on: boolean): void {
    root.classList.toggle('hidden', !on);
    if (on) root.removeAttribute('hidden');
    else {
      root.setAttribute('hidden', '');
      enabled = false;
      apply();
    }
  }

  apply();

  return {
    root,
    setActive,
    dispose() {
      enabled = false;
      apply();
      root.remove();
    },
  };
}
