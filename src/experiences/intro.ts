import { el, prefersReducedMotion } from '@/ui/dom';

export interface IntroHandle {
  play(): Promise<void>;
  skip(): void;
  dispose(): void;
}

export function createIntro(host: HTMLElement): IntroHandle {
  let resolvePlay: (() => void) | null = null;
  let timer = 0;
  let veil: HTMLElement | null = null;

  function finish(): void {
    window.clearTimeout(timer);
    veil?.remove();
    veil = null;
    resolvePlay?.();
    resolvePlay = null;
  }

  return {
    play() {
      if (prefersReducedMotion()) return Promise.resolve();
      return new Promise((resolve) => {
        resolvePlay = resolve;
        const skip = el('button', { type: 'button', class: 'hud-btn', text: 'Skip intro' });
        skip.addEventListener('click', finish);
        veil = el('div', { class: 'intro-veil', role: 'dialog', 'aria-label': 'City Awakens intro' }, [
          el('div', { class: 'intro-card glass' }, [
            el('p', { class: 'kicker', text: 'City Awakens' }),
            el('h1', { text: 'BENGALURU 2077' }),
            el('p', {
              class: 'note',
              text: 'A real-time digital twin waking over the mapped city. Skip at any time.',
            }),
            skip,
          ]),
        ]);
        host.append(veil);
        skip.focus();
        timer = window.setTimeout(finish, 4200);
      });
    },
    skip: finish,
    dispose: finish,
  };
}
