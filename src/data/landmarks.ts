import type { LandmarkFeature } from './types';

const BASE = import.meta.env.BASE_URL;

export async function loadLandmarks(): Promise<LandmarkFeature[]> {
  try {
    const res = await fetch(`${BASE}data/landmarks.json`, { cache: 'force-cache' });
    if (!res.ok) return [];
    const json = (await res.json()) as { landmarks?: LandmarkFeature[] } | LandmarkFeature[];
    if (Array.isArray(json)) return json;
    return json.landmarks ?? [];
  } catch {
    return [];
  }
}
