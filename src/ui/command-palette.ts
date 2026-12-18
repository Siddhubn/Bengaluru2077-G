import type { HudApi } from './hud';
import { MODES } from '@/modes/registry';
import { NEIGHBOURHOODS } from '@/ui/catalog';
import { TOURS } from '@/experiences/tours';

interface Cmd {
  id: string;
  label: string;
  run: () => void;
}

export function createCommandPalette(root: HTMLElement, api: HudApi): void {
  const overlay = root.querySelector('#paletteOverlay') as HTMLElement;
  const input = root.querySelector('#paletteInput') as HTMLInputElement;
  const list = root.querySelector('#cmdList') as HTMLElement;
  const openBtn = root.querySelector('#paletteBtn');

  const commands: Cmd[] = [
    ...MODES.map((m) => ({
      id: `mode-${m.id}`,
      label: `Mode: ${m.label}`,
      run: () => api.engine.setMode(m.id),
    })),
    ...NEIGHBOURHOODS.map((n) => ({
      id: `hood-${n.id}`,
      label: `Go to ${n.name}`,
      run: () => api.engine.focusLandmark(n.lat, n.lon, n.alt),
    })),
    ...TOURS.map((t) => ({
      id: `tour-${t.id}`,
      label: `Tour: ${t.name}`,
      run: () => {
        const stop = t.waypoints[0];
        if (stop) api.engine.focusLandmark(stop.lat, stop.lon, stop.alt);
        api.engine.setMode('cinematic');
      },
    })),
    {
      id: 'pulse',
      label: 'Trigger Urban Pulse',
      run: () => api.engine.triggerPulse(),
    },
    {
      id: 'reset',
      label: 'Reset camera',
      run: () => api.engine.getCamera().reset(),
    },
    {
      id: 'attrs',
      label: 'Open data attribution',
      run: () => root.querySelector('#attrModal')?.classList.remove('hidden'),
    },
  ];

  const render = (q = '') => {
    const qq = q.toLowerCase();
    list.innerHTML = '';
    commands
      .filter((c) => !qq || c.label.toLowerCase().includes(qq))
      .slice(0, 12)
      .forEach((c) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cmd-item';
        btn.textContent = c.label;
        btn.addEventListener('click', () => {
          c.run();
          close();
        });
        list.appendChild(btn);
      });
  };

  const open = () => {
    overlay.classList.remove('hidden');
    input.value = '';
    render();
    input.focus();
  };
  const close = () => overlay.classList.add('hidden');

  openBtn?.addEventListener('click', open);
  input.addEventListener('input', () => render(input.value));
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (overlay.classList.contains('hidden')) open();
      else close();
    }
    if (e.key === 'Escape') close();
  });
}
