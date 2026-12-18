import type { CityEngine } from '@/ui/engine-api';
import { el } from '@/ui/dom';

export interface WhatIfScenario {
  id: string;
  label: string;
  note: string;
}

export const WHAT_IF_SCENARIOS: WhatIfScenario[] = [
  {
    id: 'metro-phase3',
    label: 'Metro Phase 3 sketch',
    note: 'Hypothetical corridor sketch. Not an official alignment and not OpenStreetMap data.',
  },
  {
    id: 'lake-buffer',
    label: 'Lake buffer 30 m',
    note: 'Hypothetical protection buffer around mapped water. Illustrative only.',
  },
  {
    id: 'green-spine',
    label: 'Green spine infill',
    note: 'Hypothetical tree-corridor overlay. Separate from OSM parks.',
  },
];

export interface WhatIfHandle {
  root: HTMLElement;
  banner: HTMLElement;
  setActive(on: boolean): void;
  dispose(): void;
}

export function createWhatIfLab(engine: CityEngine): WhatIfHandle {
  let current: string | null = null;
  const note = el('p', { class: 'note' });
  const list = el('div', { class: 'layers-body' });
  const closeBtn = el('button', { type: 'button', class: 'hud-btn', text: 'Close' });
  const banner = el('div', {
    class: 'whatif-banner glass hidden',
    hidden: true,
    role: 'status',
    text: 'Hypothetical scenario — not OpenStreetMap',
  });

  const root = el('section', {
    class: 'panel glass whatif-panel hud-interactive hidden',
    hidden: true,
    'aria-labelledby': 'whatif-title',
  });
  root.append(
    el('div', { class: 'panel-head' }, [
      el('h2', { class: 'panel-title', id: 'whatif-title', text: 'What-if Lab' }),
      closeBtn,
    ]),
    el('p', {
      class: 'note',
      text: 'Overlays here are labeled hypothetical. They are not observed city features.',
    }),
    list,
    note,
  );

  function apply(id: string | null): void {
    current = id;
    const scenario = WHAT_IF_SCENARIOS.find((s) => s.id === id) || null;
    engine.setWhatIfOverlay?.({
      id: scenario?.id || 'none',
      label: scenario?.label || 'None',
      enabled: Boolean(scenario),
    });
    banner.classList.toggle('hidden', !scenario);
    if (scenario) {
      banner.removeAttribute('hidden');
      banner.textContent = `Hypothetical: ${scenario.label} — not OSM`;
      note.textContent = scenario.note;
    } else {
      banner.setAttribute('hidden', '');
      note.textContent = 'No hypothetical overlay.';
    }
    for (const btn of list.querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-id') === id ? 'true' : 'false');
    }
  }

  for (const scenario of WHAT_IF_SCENARIOS) {
    const btn = el('button', {
      type: 'button',
      class: 'layer-btn',
      'data-id': scenario.id,
      'aria-pressed': 'false',
      text: scenario.label,
    });
    btn.addEventListener('click', () => apply(current === scenario.id ? null : scenario.id));
    list.append(btn);
  }

  closeBtn.addEventListener('click', () => setActive(false));

  function setActive(on: boolean): void {
    root.classList.toggle('hidden', !on);
    if (on) root.removeAttribute('hidden');
    else {
      root.setAttribute('hidden', '');
      apply(null);
    }
  }

  apply(null);

  return {
    root,
    banner,
    setActive,
    dispose() {
      apply(null);
      root.remove();
      banner.remove();
    },
  };
}
