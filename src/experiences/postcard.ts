import type { CityEngine } from '@/core/engine';

export async function exportPostcard(engine: CityEngine): Promise<void> {
  const canvas = document.getElementById('viewport') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('Viewport canvas unavailable');

  const view = engine.getCamera().getViewLatLon();
  const width = canvas.width || 1280;
  const height = canvas.height || 720;
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height + 72;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('Postcard canvas unavailable');

  ctx.fillStyle = '#05080c';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0, width, height);

  ctx.fillStyle = '#05080c';
  ctx.fillRect(0, height, width, 72);
  ctx.strokeStyle = 'rgba(61,231,255,0.45)';
  ctx.strokeRect(8.5, 8.5, width - 17, height - 17);

  ctx.fillStyle = '#3de7ff';
  ctx.font = '600 18px Syne, sans-serif';
  ctx.fillText('BENGALURU 2077', 20, height + 28);
  ctx.fillStyle = '#8aa3ae';
  ctx.font = '12px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${view.lat.toFixed(4)} N  ${view.lon.toFixed(4)} E  ·  ${engine.state.mode}`,
    20,
    height + 50,
  );
  ctx.fillText('Map data © OpenStreetMap contributors', width - 320, height + 50);

  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG export failed');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bengaluru-2077-${Date.now()}.png`;
  a.click();
  URL.revokeObjectURL(url);
}
