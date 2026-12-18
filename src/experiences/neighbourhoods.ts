import { NEIGHBOURHOODS } from '@/ui/catalog';
import type { CityEngine } from '@/ui/engine-api';
import { el, prefersReducedMotion } from '@/ui/dom';

export interface NeighbourhoodHandle {
  root: HTMLElement;
  focus(id: string): void;
  dispose(): void;
}

export function createNeighbourhoodExplorer(
  engine: CityEngine,
  host: HTMLElement,
): NeighbourhoodHandle {
  const root = el('div', {
    class: 'hood-row glass hud-interactive',
    role: 'toolbar',
    'aria-label': 'Neighbourhood quick focus',
  });

  function focus(id: string): void {
    const hood = NEIGHBOURHOODS.find((h) => h.id === id);
    if (!hood) return;
    engine.flyTo({
      lat: hood.lat,
      lon: hood.lon,
      alt: hood.alt,
      durationMs: prefersReducedMotion() ? 0 : 1400,
    });
    for (const btn of root.querySelectorAll('button')) {
      btn.setAttribute('aria-current', btn.getAttribute('data-hood') === id ? 'true' : 'false');
    }
  }

  for (const hood of NEIGHBOURHOODS) {
    const btn = el('button', {
      type: 'button',
      class: 'hood-btn',
      'data-hood': hood.id,
      text: hood.name,
    });
    btn.addEventListener('click', () => focus(hood.id));
    root.append(btn);
  }

  host.append(root);
  return {
    root,
    focus,
    dispose() {
      root.remove();
    },
  };
}
