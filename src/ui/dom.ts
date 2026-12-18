export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | boolean | undefined> = {},
  children: Array<Node | string | null | undefined> = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === 'class') {
      node.className = String(value);
      continue;
    }
    if (key === 'text') {
      node.textContent = String(value);
      continue;
    }
    if (value === true) {
      node.setAttribute(key, '');
      continue;
    }
    node.setAttribute(key, String(value));
  }
  for (const child of children) {
    if (child == null) continue;
    node.append(child);
  }
  return node;
}

export function qs<T extends Element>(root: ParentNode, selector: string): T {
  const found = root.querySelector(selector);
  if (!found) throw new Error(`Missing element: ${selector}`);
  return found as T;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function formatInt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return Math.round(n).toLocaleString('en-IN');
}

export function formatMetres(n: number): string {
  if (!Number.isFinite(n)) return 'unavailable';
  if (n >= 1000) return `${(n / 1000).toFixed(2)} km`;
  return `${n.toFixed(n >= 100 ? 0 : 1)} m`;
}

export function formatArea(m2: number): string {
  if (!Number.isFinite(m2)) return 'unavailable';
  if (m2 >= 1_000_000) return `${(m2 / 1_000_000).toFixed(2)} km²`;
  if (m2 >= 10_000) return `${(m2 / 10_000).toFixed(2)} ha`;
  return `${Math.round(m2).toLocaleString('en-IN')} m²`;
}

export function osmLink(opts: {
  lat: number;
  lon: number;
  osmType?: string;
  osmId?: string | number;
}): string {
  if (opts.osmType && opts.osmId != null) {
    return `https://www.openstreetmap.org/${opts.osmType}/${opts.osmId}`;
  }
  return `https://www.openstreetmap.org/?mlat=${opts.lat.toFixed(5)}&mlon=${opts.lon.toFixed(5)}#map=17/${opts.lat.toFixed(5)}/${opts.lon.toFixed(5)}`;
}
