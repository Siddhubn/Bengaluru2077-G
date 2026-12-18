import type { InspectedFeature } from './engine-api';
import { el, formatArea, formatMetres, osmLink } from './dom';

export interface InspectorHandle {
  root: HTMLElement;
  show(feature: InspectedFeature | null): void;
  dispose(): void;
}

export function createInspector(): InspectorHandle {
  const root = el('aside', {
    class: 'panel glass inspector hud-interactive hidden',
    hidden: true,
    'aria-live': 'polite',
    'aria-labelledby': 'inspector-title',
  });

  const title = el('h2', { class: 'panel-title', id: 'inspector-title', text: 'Feature' });
  const close = el('button', { type: 'button', class: 'hud-btn', text: 'Close' });
  const kn = el('p', { class: 'note', id: 'inspector-kn' });
  const grid = el('dl', { class: 'inspector-grid' });
  const osm = el('a', {
    id: 'inspector-osm',
    target: '_blank',
    rel: 'noreferrer',
    text: 'Open in OpenStreetMap',
  });

  root.append(el('div', { class: 'panel-head' }, [title, close]), kn, grid, osm);

  function row(label: string, value: Node | string): void {
    grid.append(el('dt', { text: label }), el('dd', {}, [typeof value === 'string' ? value : value]));
  }

  function show(feature: InspectedFeature | null): void {
    if (!feature) {
      root.classList.add('hidden');
      root.setAttribute('hidden', '');
      return;
    }
    root.classList.remove('hidden');
    root.removeAttribute('hidden');
    title.textContent = feature.name || `${feature.kind} ${feature.id}`;
    kn.textContent = feature.nameKn || '';
    grid.replaceChildren();

    row('Category', feature.category || feature.kind);
    row('Coords', `${feature.lat.toFixed(5)} N, ${feature.lon.toFixed(5)} E`);

    const heightLabel = document.createDocumentFragment();
    if (feature.height != null && Number.isFinite(feature.height)) {
      heightLabel.append(`${feature.height.toFixed(1)} m `);
    } else {
      heightLabel.append('unavailable ');
    }
    const source = feature.heightSource || (feature.height == null ? 'unavailable' : 'estimated');
    heightLabel.append(
      el('span', { class: `badge badge-${source}`, text: source }),
    );
    row('Height', heightLabel);

    row('Floors', feature.floors != null ? String(feature.floors) : 'unavailable');
    row(
      'Footprint',
      feature.footprintM2 != null ? formatArea(feature.footprintM2) : 'unavailable',
    );
    row('Road class', feature.roadClass || '—');
    row(
      'Nearby metro',
      feature.nearbyMetro
        ? `${feature.nearbyMetro.name} · ${formatMetres(feature.nearbyMetro.distanceM)}`
        : 'unavailable',
    );

    osm.href = osmLink({
      lat: feature.lat,
      lon: feature.lon,
      osmType: feature.osmType,
      osmId: feature.osmId,
    });
  }

  close.addEventListener('click', () => show(null));

  return {
    root,
    show,
    dispose() {
      root.remove();
    },
  };
}
