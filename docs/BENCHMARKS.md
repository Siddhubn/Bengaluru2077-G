# Benchmarks

Measured on the local Linux build host after `npm run build` (2026-12-19).

## Bundle & geographical data sizes

| Category | Files | Raw | Gzip |
| --- | ---: | ---: | ---: |
| App JS/CSS (excl. Three/vendor) | 2 | 72.4 KB | **24.6 KB** |
| Three.js vendor chunk | 1 | 529.3 KB | **134.1 KB** |
| Tier 1 Macro city-wide layer | 1 | 1.32 MB | **315.4 KB** |
| Core + landmarks + metro metadata | 3 | 499.1 KB | **112.5 KB** |
| Tier 2 Spatial tiles (12×10 metro + manifest) | 121 | 17.22 MB | **3.63 MB** |
| **Total geographical data (`public/data`)** | **125** | **19.02 MB** | **4.04 MB** |

Exact figures are regenerated into `docs/BUNDLE_SIZE.json` on every production build.

## Automated tests

- **Unit tests (`vitest run`):** 12/12 passed across 5 test files (projection, OSM height rules, tile selection & full 120-tile Greater Bengaluru manifest verification, URL state, distance/area measurement).
- **End-to-end Playwright verification (`playwright test`):** Passed against the production build served at `/Bengaluru2077-Grok/` covering the zoomed-out full Greater Bengaluru overview, all visualization modes, search, URL restoration, mobile viewport, and outer neighbourhoods (Whitefield/ITPL, Electronic City, Indiranagar/Koramangala, Hebbal/Manyata, and Kempegowda International Airport) with zero console/page errors.

## Runtime notes

- Startup loads the Tier 1 macro layer (315.4 KB gzip) + central core (~112 KB gzip) so the entire ~50 km metropolis renders immediately with zero external API calls.
- Progressive spatial tiles (~25–55 KB gzip each) stream on demand around the camera target, cache in IndexedDB, and evict distant GPU geometries cleanly when flying across the city.
- Altitude-aware exponential fog relaxes automatically as you zoom out so the full metropolitan overview stays crisp without clipping.
- Bloom and particle layers disable on Low quality; Auto steps down when FPS drops.

## Known limitations

- Per-tile feature caps (900 stratified buildings / 450 roads) trade exhaustive backyard shed geometry for fast static GitHub Pages delivery and smooth WebGL 2 frame times.
- No surveyed DEM — ground uses a shaded 84 km disc + grid.
- Metro status is curated and may lag future BMRCL updates.
- Traffic particles are simulated (not live traffic), and Satellite-inspired mode is a colour palette rather than licensed imagery.
