import { haversineMetres } from '@/data/projection';
import { allAmenities, type AmenityPlace } from '@/ui/catalog';
import { el, formatMetres } from '@/ui/dom';

export interface NearbyHit extends AmenityPlace {
  distanceM: number;
}

export interface NearbyHandle {
  root: HTMLElement;
  setOrigin(lat: number, lon: number): void;
  setActive(on: boolean): void;
  dispose(): void;
}

const CATS: Array<AmenityPlace['category'] | 'all'> = ['all', 'metro', 'hospital', 'park', 'education'];

export function createNearbyTool(onPick: (hit: NearbyHit) => void): NearbyHandle {
  let origin = { lat: 12.9716, lon: 77.5946 };
  let category: AmenityPlace['category'] | 'all' = 'all';

  const list = el('div', { class: 'layers-body' });
  const filters = el('div', { class: 'tool-row' });
  const closeBtn = el('button', { type: 'button', class: 'hud-btn', text: 'Close' });
  const root = el('section', {
    class: 'panel glass nearby-panel hud-interactive hidden',
    hidden: true,
    'aria-labelledby': 'nearby-title',
  });

  const buttons = new Map<string, HTMLButtonElement>();
  for (const cat of CATS) {
    const btn = el('button', {
      type: 'button',
      class: 'hud-btn',
      'aria-pressed': cat === 'all' ? 'true' : 'false',
      text: cat,
    });
    btn.addEventListener('click', () => {
      category = cat;
      for (const [id, b] of buttons) b.setAttribute('aria-pressed', id === cat ? 'true' : 'false');
      render();
    });
    buttons.set(cat, btn);
    filters.append(btn);
  }

  root.append(
    el('div', { class: 'panel-head' }, [
      el('h2', { class: 'panel-title', id: 'nearby-title', text: 'Nearby' }),
      closeBtn,
    ]),
    el('p', {
      class: 'note',
      text: 'Straight-line distance from the current camera target. Curated metro, hospital, park, and education points.',
    }),
    filters,
    list,
  );

  function render(): void {
    list.replaceChildren();
    const hits = allAmenities()
      .filter((a) => category === 'all' || a.category === category)
      .map((a) => ({
        ...a,
        distanceM: haversineMetres(origin.lat, origin.lon, a.lat, a.lon),
      }))
      .sort((a, b) => a.distanceM - b.distanceM)
      .slice(0, 8);

    for (const hit of hits) {
      const btn = el('button', { type: 'button', class: 'layer-btn' });
      btn.append(
        el('span', { text: hit.nameEn }),
        el('span', { text: formatMetres(hit.distanceM) }),
      );
      btn.addEventListener('click', () => onPick(hit));
      list.append(btn);
    }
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

  render();

  return {
    root,
    setOrigin(lat, lon) {
      origin = { lat, lon };
      if (!root.hasAttribute('hidden')) render();
    },
    setActive,
    dispose() {
      root.remove();
    },
  };
}

export function nearestMetro(lat: number, lon: number): { name: string; distanceM: number } | null {
  let best: { name: string; distanceM: number } | null = null;
  for (const station of allAmenities().filter((a) => a.category === 'metro')) {
    const distanceM = haversineMetres(lat, lon, station.lat, station.lon);
    if (!best || distanceM < best.distanceM) best = { name: station.nameEn, distanceM };
  }
  return best;
}
