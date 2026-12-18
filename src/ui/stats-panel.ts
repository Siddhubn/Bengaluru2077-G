import type { LiveStats } from '@/data/types';
import { el, formatInt } from './dom';

const FIELDS: Array<{ key: keyof LiveStats; label: string }> = [
  { key: 'fps', label: 'FPS' },
  { key: 'buildings', label: 'Buildings' },
  { key: 'roads', label: 'Roads' },
  { key: 'metroStations', label: 'Metro' },
  { key: 'loadedTiles', label: 'Tiles' },
  { key: 'triangles', label: 'Triangles' },
  { key: 'drawCalls', label: 'Draws' },
];

export interface StatsPanelHandle {
  root: HTMLElement;
  update(stats: LiveStats): void;
  dispose(): void;
}

export function createStatsPanel(): StatsPanelHandle {
  const root = el('aside', {
    class: 'stats-panel glass',
    'aria-label': 'Live render statistics',
  });
  const values = new Map<keyof LiveStats, HTMLElement>();

  for (const field of FIELDS) {
    const value = el('span', { class: 'v', text: '—' });
    values.set(field.key, value);
    root.append(
      el('div', { class: 'stat' }, [
        el('span', { class: 'kicker', text: field.label }),
        value,
      ]),
    );
  }

  return {
    root,
    update(stats) {
      for (const field of FIELDS) {
        const node = values.get(field.key);
        if (!node) continue;
        const raw = stats[field.key];
        node.textContent = typeof raw === 'number' ? formatInt(raw) : '—';
      }
    },
    dispose() {
      root.remove();
    },
  };
}
