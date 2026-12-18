import type { UrlViewState, VizModeId } from '@/data/types';
import { VIZ_MODE_INDEX } from '@/data/types';

const MODE_BY_INDEX = Object.fromEntries(
  Object.entries(VIZ_MODE_INDEX).map(([k, v]) => [v, k]),
) as Record<number, VizModeId>;

const MODE_BY_NAME = new Set<string>(Object.keys(VIZ_MODE_INDEX));

export const DEFAULT_VIEW: UrlViewState = {
  lat: 12.9716,
  lon: 77.5946,
  alt: 1100,
  hdg: 35,
  pitch: 55,
  mode: 'cyberpunk',
  time: 0.72,
};

export function parseUrlState(search = window.location.search): Partial<UrlViewState> {
  const params = new URLSearchParams(search);
  const out: Partial<UrlViewState> = {};

  const lat = num(params.get('lat'));
  const lon = num(params.get('lon'));
  const alt = num(params.get('alt'));
  const hdg = num(params.get('hdg'));
  const pitch = num(params.get('pitch'));
  const time = num(params.get('time'));
  const modeRaw = params.get('mode');

  if (lat != null) out.lat = clamp(lat, -90, 90);
  if (lon != null) out.lon = clamp(lon, -180, 180);
  if (alt != null) out.alt = clamp(alt, 20, 25000);
  if (hdg != null) out.hdg = ((hdg % 360) + 360) % 360;
  if (pitch != null) out.pitch = clamp(pitch, 5, 89);
  if (time != null) out.time = clamp(time, 0, 1);

  if (modeRaw) {
    if (MODE_BY_NAME.has(modeRaw)) {
      out.mode = modeRaw as VizModeId;
    } else {
      const idx = Number(modeRaw);
      if (!Number.isNaN(idx) && MODE_BY_INDEX[idx]) out.mode = MODE_BY_INDEX[idx];
    }
  }

  return out;
}

export function serializeUrlState(state: UrlViewState): string {
  const params = new URLSearchParams();
  params.set('lat', state.lat.toFixed(5));
  params.set('lon', state.lon.toFixed(5));
  params.set('alt', String(Math.round(state.alt)));
  params.set('hdg', String(Math.round(state.hdg)));
  params.set('pitch', String(Math.round(state.pitch)));
  params.set('mode', state.mode);
  params.set('time', state.time.toFixed(3));
  return `?${params.toString()}`;
}

export function applyUrlToHistory(state: UrlViewState, replace = true): void {
  const url = `${window.location.pathname}${serializeUrlState(state)}${window.location.hash}`;
  if (replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
}

export function mergeViewState(
  partial: Partial<UrlViewState>,
  base: UrlViewState = DEFAULT_VIEW,
): UrlViewState {
  return { ...base, ...partial };
}

function num(v: string | null): number | null {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
