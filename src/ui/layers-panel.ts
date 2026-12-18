import type { LayerId } from './engine-api';
import { el } from './dom';

const LAYERS: Array<{ id: LayerId; label: string }> = [
  { id: 'buildings', label: 'Buildings' },
  { id: 'roads', label: 'Roads' },
  { id: 'metro', label: 'Metro' },
  { id: 'water', label: 'Water' },
  { id: 'parks', label: 'Parks' },
  { id: 'landmarks', label: 'Landmarks' },
  { id: 'traffic', label: 'Simulated traffic' },
  { id: 'density', label: 'Density' },
];

export interface LayersPanelHandle {
  root: HTMLElement;
  setLayer(id: LayerId, on: boolean): void;
  dispose(): void;
}

export function createLayersPanel(
  initial: Record<LayerId, boolean>,
  onToggle: (id: LayerId, on: boolean) => void,
): LayersPanelHandle {
  const root = el('section', {
    class: 'panel glass layers-panel hud-interactive',
    'aria-labelledby': 'layers-title',
  });

  const title = el('h2', { class: 'panel-title', id: 'layers-title', text: 'Layers' });
  const collapse = el('button', {
    type: 'button',
    class: 'hud-btn',
    'aria-expanded': 'true',
    'aria-controls': 'layers-body',
    text: 'Hide',
  });
  const head = el('div', { class: 'panel-head' }, [title, collapse]);
  const body = el('div', { class: 'layers-body', id: 'layers-body' });

  const buttons = new Map<LayerId, HTMLButtonElement>();

  for (const layer of LAYERS) {
    const on = initial[layer.id] !== false;
    const btn = el('button', {
      type: 'button',
      class: 'layer-btn',
      'aria-pressed': on ? 'true' : 'false',
    });
    btn.append(layer.label, el('span', { text: on ? 'ON' : 'OFF' }));
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('aria-pressed') !== 'true';
      onToggle(layer.id, next);
    });
    buttons.set(layer.id, btn);
    body.append(btn);
  }

  collapse.addEventListener('click', () => {
    const collapsed = root.classList.toggle('is-collapsed');
    collapse.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    collapse.textContent = collapsed ? 'Show' : 'Hide';
  });

  root.append(head, body);

  return {
    root,
    setLayer(id, on) {
      const btn = buttons.get(id);
      if (!btn) return;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const state = btn.querySelector('span');
      if (state) state.textContent = on ? 'ON' : 'OFF';
    },
    dispose() {
      root.remove();
    },
  };
}
