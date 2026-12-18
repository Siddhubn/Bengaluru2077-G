import type { CityDataset } from '@/data/types';
import { NEIGHBOURHOODS } from '@/ui/catalog';
import { el, formatInt } from '@/ui/dom';

export interface DensityRow {
  id: string;
  name: string;
  buildings: number;
  areaKm2: number;
  perKm2: number;
}

export interface DensityHandle {
  root: HTMLElement;
  setDataset(dataset: CityDataset | null): void;
  setActive(on: boolean): void;
  dispose(): void;
}

export function compareNeighbourhoodDensity(dataset: CityDataset | null): DensityRow[] {
  return NEIGHBOURHOODS.map((hood) => {
    const [s, w, n, e] = hood.bbox;
    const buildings = (dataset?.buildings || []).filter((b) => {
      const g0 = b.g[0];
      if (!g0) return false;
      return g0[0] >= s && g0[0] <= n && g0[1] >= w && g0[1] <= e;
    }).length;
    const areaKm2 = bboxAreaKm2(hood.bbox);
    return {
      id: hood.id,
      name: hood.name,
      buildings,
      areaKm2,
      perKm2: areaKm2 > 0 ? buildings / areaKm2 : 0,
    };
  }).sort((a, b) => b.perKm2 - a.perKm2);
}

export function createDensityCompare(): DensityHandle {
  let dataset: CityDataset | null = null;
  const table = el('table', { class: 'density-table' });
  const closeBtn = el('button', { type: 'button', class: 'hud-btn', text: 'Close' });
  const root = el('section', {
    class: 'panel glass density-panel hud-interactive hidden',
    hidden: true,
    'aria-labelledby': 'density-title',
  });
  root.append(
    el('div', { class: 'panel-head' }, [
      el('h2', { class: 'panel-title', id: 'density-title', text: 'Density compare' }),
      closeBtn,
    ]),
    el('p', {
      class: 'note',
      text: 'Building footprint counts inside neighbourhood bounding boxes from the loaded OpenStreetMap snapshot. Not population density.',
    }),
    table,
  );

  function render(): void {
    const rows = compareNeighbourhoodDensity(dataset);
    table.replaceChildren();
    const head = el('tr');
    for (const label of ['Area', 'Buildings', '/ km²']) {
      head.append(el('th', { text: label }));
    }
    table.append(el('thead', {}, [head]));
    const body = el('tbody');
    for (const row of rows) {
      const tr = el('tr');
      tr.append(
        el('td', { text: row.name }),
        el('td', { text: formatInt(row.buildings) }),
        el('td', { text: formatInt(row.perKm2) }),
      );
      body.append(tr);
    }
    table.append(body);
  }

  closeBtn.addEventListener('click', () => setActive(false));

  function setActive(on: boolean): void {
    root.classList.toggle('hidden', !on);
    if (on) {
      root.removeAttribute('hidden');
      render();
    } else {
      root.setAttribute('hidden', '');
    }
  }

  return {
    root,
    setDataset(next) {
      dataset = next;
      if (!root.hasAttribute('hidden')) render();
    },
    setActive,
    dispose() {
      root.remove();
    },
  };
}

function bboxAreaKm2(bbox: [number, number, number, number]): number {
  const [s, w, n, e] = bbox;
  const midLat = (s + n) / 2;
  const heightKm = ((n - s) * 111.32);
  const widthKm = (e - w) * 111.32 * Math.cos((midLat * Math.PI) / 180);
  return Math.max(0.01, heightKm * widthKm);
}
