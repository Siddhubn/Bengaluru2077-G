import { el } from './dom';

export interface AttributionModalHandle {
  root: HTMLElement;
  open(): void;
  close(): void;
  isOpen(): boolean;
  dispose(): void;
}

export function createAttributionModal(): AttributionModalHandle {
  const closeBtn = el('button', { type: 'button', class: 'hud-btn', text: 'Close' });
  const dialog = el('div', {
    class: 'modal glass',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'attr-title',
  });
  dialog.append(
    el('h2', { id: 'attr-title', text: 'Data and attribution' }),
    el('p', {
      class: 'note',
      text: 'Map geometry is derived from OpenStreetMap. Heights marked measured come from OSM height tags; levels use building:levels × 3.2 m; otherwise a deterministic estimate is used. Traffic particles, when shown, are simulated and are not live congestion.',
    }),
    el('p', {
      class: 'note',
      text: 'Satellite-inspired mode uses a terrain palette. It is not live satellite imagery. Hypothetical scenario overlays are labeled separately and are not OpenStreetMap features.',
    }),
    el('p', {}, [
      '© ',
      el('a', {
        href: 'https://www.openstreetmap.org/copyright',
        target: '_blank',
        rel: 'noreferrer',
        text: 'OpenStreetMap contributors',
      }),
      '. Data available under the Open Database License.',
    ]),
    closeBtn,
  );

  const root = el('div', { class: 'modal-backdrop hidden', hidden: true }, [dialog]);

  function open(): void {
    root.classList.remove('hidden');
    root.removeAttribute('hidden');
    closeBtn.focus();
  }

  function close(): void {
    root.classList.add('hidden');
    root.setAttribute('hidden', '');
  }

  closeBtn.addEventListener('click', close);
  root.addEventListener('click', (ev) => {
    if (ev.target === root) close();
  });
  root.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      close();
    }
  });

  return {
    root,
    open,
    close,
    isOpen: () => !root.hasAttribute('hidden'),
    dispose() {
      root.remove();
    },
  };
}
