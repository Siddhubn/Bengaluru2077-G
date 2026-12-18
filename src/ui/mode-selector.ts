import { MODES } from '@/modes/registry';
import type { VizModeId } from '@/data/types';
import { el } from './dom';

export interface ModeSelectorHandle {
  root: HTMLElement;
  setActive(id: VizModeId): void;
  dispose(): void;
}

export function createModeSelector(
  onSelect: (id: VizModeId) => void,
  initial: VizModeId,
): ModeSelectorHandle {
  const root = el('div', {
    class: 'mode-strip glass',
    role: 'toolbar',
    'aria-label': 'Visualization modes',
  });

  const buttons = new Map<VizModeId, HTMLButtonElement>();

  for (const mode of MODES) {
    const btn = el('button', {
      type: 'button',
      class: 'mode-btn',
      'data-mode': mode.id,
      title: mode.description,
      'aria-pressed': mode.id === initial ? 'true' : 'false',
    });
    btn.textContent = mode.short;
    btn.addEventListener('click', () => onSelect(mode.id));
    buttons.set(mode.id, btn);
    root.append(btn);
  }

  return {
    root,
    setActive(id) {
      for (const [modeId, btn] of buttons) {
        btn.setAttribute('aria-pressed', modeId === id ? 'true' : 'false');
      }
    },
    dispose() {
      root.remove();
    },
  };
}
