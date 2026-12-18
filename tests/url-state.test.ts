import { describe, expect, it } from 'vitest';
import {
  mergeViewState,
  parseUrlState,
  serializeUrlState,
  DEFAULT_VIEW,
} from '../src/state/url-state';

describe('url state', () => {
  it('serializes and parses roundtrip', () => {
    const s = {
      ...DEFAULT_VIEW,
      lat: 12.9784,
      lon: 77.6408,
      mode: 'metro' as const,
      time: 0.4,
    };
    const q = serializeUrlState(s);
    const partial = parseUrlState(q);
    const merged = mergeViewState(partial);
    expect(merged.lat).toBeCloseTo(12.9784, 4);
    expect(merged.lon).toBeCloseTo(77.6408, 4);
    expect(merged.mode).toBe('metro');
    expect(merged.time).toBeCloseTo(0.4, 2);
  });
});
