# Benchmarks

Measured on the Cloud Agent build host after `npm run build` (2026-12-18).

## Bundle sizes (gzip)

| Category | Raw | Gzip |
| --- | ---: | ---: |
| App JS/CSS (excl. Three) | ~69 KB | **~23 KB** |
| Three.js chunk | ~529 KB | **~134 KB** |
| Geographical data (`public/data`) | ~2.1 MB | **~443 KB** |

Exact figures are regenerated into `docs/BUNDLE_SIZE.json` on every production build.

## Unit tests

```
vitest run → 11 passed (projection, OSM height rules, tiles, URL state, measure)
```

## Runtime notes

- First paint uses `bengaluru-core.json` only (~600 KB raw) for immediate central city geometry.
- Progressive tiles expand coverage as the camera moves; empty outer tiles are cheap JSON stubs.
- Bloom and particle layers disable on Low quality; Auto steps down when FPS drops.

## Known limitations

- Outer metropolitan tiles sparse until a wider Overpass bake is prepared.
- No true DEM — ground is a shaded disc + grid.
- Metro status curated; may lag BMRCL.
- Simulated traffic ≠ live feeds.
