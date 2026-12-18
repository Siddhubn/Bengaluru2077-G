import type { CityDataset } from '@/data/types';
import { CURATED_PLACES, type SearchPlace } from './catalog';
import { el } from './dom';

export interface SearchHit {
  id: string;
  nameEn: string;
  nameKn: string;
  lat: number;
  lon: number;
  category: string;
}

export interface SearchHandle {
  root: HTMLElement;
  input: HTMLInputElement;
  focus(): void;
  setDataset(dataset: CityDataset | null): void;
  dispose(): void;
}

export function createSearch(onPick: (hit: SearchHit) => void): SearchHandle {
  const input = el('input', {
    class: 'search-input',
    type: 'search',
    placeholder: 'Search places — English or ಕನ್ನಡ',
    'aria-label': 'Search landmarks and places in English or Kannada',
    autocomplete: 'off',
    spellcheck: 'false',
  }) as HTMLInputElement;

  const list = el('ul', {
    class: 'search-results glass hidden',
    role: 'listbox',
    id: 'place-search-results',
  });

  const root = el('div', { class: 'search-wrap hud-interactive' }, [input, list]);
  input.setAttribute('aria-controls', 'place-search-results');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');

  let datasetPlaces: SearchHit[] = [];
  let hits: SearchHit[] = [];
  let active = 0;

  function corpus(): SearchHit[] {
    const curated: SearchHit[] = CURATED_PLACES.map((p) => ({
      id: p.id,
      nameEn: p.nameEn,
      nameKn: p.nameKn,
      lat: p.lat,
      lon: p.lon,
      category: p.category,
    }));
    const seen = new Set(curated.map((h) => h.nameEn.toLowerCase()));
    const extra = datasetPlaces.filter((h) => !seen.has(h.nameEn.toLowerCase()));
    return [...curated, ...extra];
  }

  function render(): void {
    list.replaceChildren();
    if (!hits.length) {
      list.classList.add('hidden');
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    list.classList.remove('hidden');
    input.setAttribute('aria-expanded', 'true');
    hits.forEach((hit, i) => {
      const btn = el('button', {
        type: 'button',
        class: 'search-hit',
        role: 'option',
        'aria-selected': i === active ? 'true' : 'false',
      });
      btn.append(
        el('strong', { text: hit.nameEn }),
        el('span', { class: 'kn', text: hit.nameKn || hit.category }),
      );
      btn.addEventListener('click', () => choose(hit));
      list.append(el('li', {}, [btn]));
    });
  }

  function choose(hit: SearchHit): void {
    input.value = hit.nameEn;
    hits = [];
    render();
    onPick(hit);
  }

  function query(raw: string): void {
    const q = raw.trim().toLowerCase();
    if (q.length < 1) {
      hits = [];
      render();
      return;
    }
    hits = corpus()
      .filter((hit) => matches(hit, q))
      .slice(0, 8);
    active = 0;
    render();
  }

  input.addEventListener('input', () => query(input.value));
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      active = Math.min(hits.length - 1, active + 1);
      render();
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      active = Math.max(0, active - 1);
      render();
    } else if (ev.key === 'Enter' && hits[active]) {
      ev.preventDefault();
      choose(hits[active]!);
    } else if (ev.key === 'Escape') {
      hits = [];
      render();
    }
  });

  return {
    root,
    input,
    focus() {
      input.focus();
      input.select();
    },
    setDataset(dataset) {
      datasetPlaces = (dataset?.landmarks || []).map(fromLandmark);
      for (const park of dataset?.parks || []) {
        if (!park.n) continue;
        const c = centroid(park.g);
        datasetPlaces.push({
          id: `park-${park.id}`,
          nameEn: park.n,
          nameKn: '',
          lat: c.lat,
          lon: c.lon,
          category: 'park',
        });
      }
      for (const water of dataset?.water || []) {
        if (!water.n) continue;
        const c = centroid(water.g);
        datasetPlaces.push({
          id: `water-${water.id}`,
          nameEn: water.n,
          nameKn: '',
          lat: c.lat,
          lon: c.lon,
          category: 'lake',
        });
      }
    },
    dispose() {
      root.remove();
    },
  };
}

function matches(hit: SearchHit, q: string): boolean {
  const curated = CURATED_PLACES.find((p) => p.id === hit.id) as SearchPlace | undefined;
  const blob = [hit.nameEn, hit.nameKn, hit.category, ...(curated?.aliases || [])]
    .join(' ')
    .toLowerCase();
  return blob.includes(q);
}

function fromLandmark(lm: {
  id: string;
  name?: string;
  nameEn?: string;
  nameKn?: string;
  lat: number;
  lon: number;
  category?: string;
  kind?: string;
}): SearchHit {
  return {
    id: lm.id,
    nameEn: lm.nameEn || lm.name || 'Landmark',
    nameKn: lm.nameKn || '',
    lat: lm.lat,
    lon: lm.lon,
    category: lm.category || lm.kind || 'landmark',
  };
}

function centroid(ring: [number, number][]): { lat: number; lon: number } {
  if (!ring.length) return { lat: 12.9716, lon: 77.5946 };
  let lat = 0;
  let lon = 0;
  for (const [a, b] of ring) {
    lat += a;
    lon += b;
  }
  return { lat: lat / ring.length, lon: lon / ring.length };
}
