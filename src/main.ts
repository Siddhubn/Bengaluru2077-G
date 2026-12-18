import './styles/app.css';
import { CityEngine } from '@/core/engine';
import { mountHud } from '@/ui/hud';
import { loadLandmarks } from '@/data/loaders';
import { createIntro } from '@/experiences/intro';

async function boot(): Promise<void> {
  const canvas = document.getElementById('viewport') as HTMLCanvasElement | null;
  const hudRoot = document.getElementById('hud-root');
  const fallback = document.getElementById('fallback');
  if (!canvas || !hudRoot) return;

  const landmarks = await loadLandmarks().catch(() => []);
  const engine = new CityEngine(canvas);
  const hud = mountHud(hudRoot, { engine, landmarks });

  const ok = await engine.init((msg) => hud.setStatus(msg));
  if (!ok) {
    fallback?.classList.remove('hidden');
    hud.setStatus('WebGL 2 unavailable');
    return;
  }

  const skipIntro = new URLSearchParams(location.search).has('nointro');
  if (!skipIntro) {
    const intro = createIntro(hudRoot);
    await intro.play();
    intro.dispose();
  }

  hud.hideLoader();
  engine.start((stats) => {
    hud.updateStats(stats);
    const view = engine.getCamera().getViewLatLon();
    hud.updateCoords(view.lat, view.lon);
  });
}

boot().catch((err) => {
  console.error(err);
  const status = document.getElementById('status');
  if (status) status.textContent = `Failed · ${err instanceof Error ? err.message : String(err)}`;
  document.getElementById('fallback')?.classList.remove('hidden');
});
