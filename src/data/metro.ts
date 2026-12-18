export type MetroNetworkStatus = 'operational' | 'under_construction' | 'proposed';

export interface MetroStation {
  name: string;
  lat: number;
  lon: number;
  interchange?: boolean;
}

export interface MetroLine {
  id: string;
  name: string;
  nameKn?: string;
  color: string;
  status: MetroNetworkStatus;
  statusDate?: string;
  stations: MetroStation[];
}

export interface MetroNetwork {
  version?: string;
  attribution?: string;
  statusDate?: string;
  lines: MetroLine[];
}

const BASE = import.meta.env.BASE_URL;

export async function loadMetroNetwork(): Promise<MetroNetwork> {
  try {
    const res = await fetch(`${BASE}data/metro-network.json`, { cache: 'force-cache' });
    if (!res.ok) return { lines: [] };
    return (await res.json()) as MetroNetwork;
  } catch {
    return { lines: [] };
  }
}
