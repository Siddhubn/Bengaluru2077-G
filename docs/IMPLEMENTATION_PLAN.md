# Bengaluru 2077 — Implementation Plan

Flagship rebuild of the CDN prototype into a Vite + TypeScript + Three.js / WebGL 2 digital twin.

**Live demo (after merge):** https://siddhubn.github.io/Bengaluru2077-Grok/

## Baseline (inspected on `main`)

| Asset | Notes |
| --- | --- |
| `data/bengaluru-osm.json` (~1.5 MB) | Baked OSM: 7k buildings, 3.8k roads, metro/water/parks/landmarks |
| `js/shaders.js` | 4 modes (Grid / Hologram / Signal / Heat); expand → 11 via `uMode` |
| `js/city.js` | Merged extrusions, projection helpers — redesign for tiles + workers |
| `js/hud.js` + `css/hud.css` | Tactical HUD — replace with command-centre UI |
| `.github/workflows/deploy.yml` | Uploads repo root; must build `dist/` + run tests |

## Constraints (non-negotiable)

- Static GitHub Pages only (`base: '/Bengaluru2077-Grok/'`)
- Zero paid APIs / keys / backends / credentials
- Real-time WebGL rendering (no pre-rendered city video)
- Measured vs estimated heights clearly labeled
- Simulated traffic never claimed as live
- Satellite-inspired mode labeled as inspired (not live imagery)

## Phases

### Phase 0 — Plan & scaffold ✅

- [x] Inspect existing repo
- [x] This plan document
- [ ] Vite + TypeScript strict project, path aliases, Pages base
- [ ] Update deploy workflow (`npm ci` → test → build → `dist/`)

### Phase 1 — Data architecture

- [ ] `scripts/prepare-osm-data.mjs` (reproducible tile prep from baked OSM + optional Overpass)
- [ ] `public/data/` core snapshot + `tiles/manifest.json` + spatial tiles
- [ ] Verified 25 landmarks (EN + KN), metro status corridors
- [ ] IndexedDB cache, tile manager (bbox select, dedupe, abort, eviction)
- [ ] Web Worker geometry extrusion
- [ ] `docs/DATA.md`

### Phase 2 — Core engine & shaders

- [ ] WebGL 2 renderer, adaptive DPR, context-loss recovery
- [ ] Shared GLSL uniform library (`uTime`, `uMode`, …) — no mode recompile
- [ ] Building / road / water / ground / density / metro shaders
- [ ] All 11 visualization modes
- [ ] LOD, frustum culling, InstancedMesh / merged BufferGeometry
- [ ] Day–night continuum, fog, bloom (quality-gated)

### Phase 3 — Interaction & HUD

- [ ] Orbit/pan/zoom + WASD/QERF + touch
- [ ] Search (EN/KN), inspector, measure tools, nearby finder
- [ ] Command-centre HUD + Cmd/Ctrl+K palette
- [ ] Minimap, compass, quality presets, URL state sync
- [ ] Reduced-motion + a11y + mobile layout

### Phase 4 — Signature experiences

- [ ] City Awakens intro
- [ ] Urban Pulse, City X-Ray, What-if Lab
- [ ] Neighbourhood Explorer + 6 cinematic tours
- [ ] Digital Postcard PNG export

### Phase 5 — Docs, tests, verification

- [ ] README, ARCHITECTURE, BENCHMARKS, THIRD_PARTY_NOTICES
- [ ] Unit tests (projection, parser, tiles, measure, URL state)
- [ ] Playwright E2E against `/Bengaluru2077-Grok/`
- [ ] Real screenshots → `docs/screenshots/` + `/opt/cursor/artifacts/`
- [ ] Bundle size report (app / vendor / geo data)
- [ ] PR with benchmarks & known limitations

## Module map

```
src/
  main.ts                 boot + lifecycle
  core/                   renderer, scene, camera, quality, stats
  data/                   projection, osm, tiles, cache, landmarks, metro
  geometry/               builders + worker
  shaders/                GLSL library + materials
  modes/                  mode registry (11)
  ui/                     HUD, palette, inspector, search, minimap
  experiences/            intro, tours, pulse, xray, postcard, whatif
  tools/                  measure, nearby, density compare
  state/                  app state + URL serialization
public/data/              core JSON + tiles + metro + landmarks
scripts/                  prepare-osm-data, report-bundle-size
```

## Progress log

| Date | Milestone |
| --- | --- |
| 2026-12-18 | Inspected `main`; plan authored; flagship rebuild started |
