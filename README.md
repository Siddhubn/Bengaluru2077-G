# BENGALURU 2077 — The City Beyond the Map

**Live demo:** https://siddhubn.github.io/Bengaluru2077-Grok/

Real-time interactive 3D digital twin of Bengaluru — Three.js, WebGL 2, custom GLSL shaders, OpenStreetMap geography, Vite, and GitHub Pages. No paid APIs, no backend, no credentials.

![Cyberpunk mode](docs/screenshots/01-cyberpunk.png)

## Features

- Geographically accurate central Bengaluru with progressive spatial tiles
- 11 visualisation modes (Reality → Cyberpunk → Holographic → Urban Intel → Metro → Traffic → Density → Green → Blueprint → Satellite-inspired → Cinematic)
- Shared GLSL uniforms — mode switches without shader recompilation
- 25 verified landmarks with English + Kannada labels
- Namma Metro corridors with operational / under-construction / proposed status
- Command-centre HUD, Cmd/Ctrl+K palette, search, inspector, minimap, URL state sharing
- Signature experiences: City Awakens intro, Urban Pulse, City X-Ray, cinematic tours, digital postcard, What-if Lab
- Live render stats (FPS, buildings, roads, metro, tiles, triangles, draw calls) — never hardcoded

## Screenshots

| Mode | Preview |
| --- | --- |
| Cyberpunk 2077 | ![Cyberpunk](docs/screenshots/01-cyberpunk.png) |
| Reality | ![Reality](docs/screenshots/02-reality.png) |
| Holographic | ![Hologram](docs/screenshots/03-hologram.png) |
| Metro | ![Metro](docs/screenshots/04-metro.png) |
| Blueprint | ![Blueprint](docs/screenshots/05-blueprint.png) |
| Mobile | ![Mobile](docs/screenshots/12-mobile-holographic.png) |

## Controls

| Input | Action |
| --- | --- |
| Drag / scroll / pinch | Orbit / zoom |
| Right-drag / two-finger | Pan |
| WASD / arrows | Move |
| Q / E | Altitude |
| R / F | Target height |
| Ctrl/Cmd+K | Command palette |
| Mode buttons | Switch visualisation |
| URL `?lat&lon&alt&hdg&pitch&mode&time` | Share / restore exact view |

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Data pipeline & licences: [docs/DATA.md](docs/DATA.md). Sizes: [docs/BENCHMARKS.md](docs/BENCHMARKS.md).

```
src/core          engine, renderer, camera, quality
src/data          projection, OSM, tiles, IndexedDB
src/geometry      merged meshes + worker
src/shaders       GLSL library (shared uMode uniforms)
src/modes         11 mode registry
src/ui            command-centre HUD
src/experiences   intro, tours, pulse, xray, postcard
public/data       core JSON + tiles + landmarks + metro
```

## Bundle sizes (gzip, production build)

| Category | Gzip |
| --- | ---: |
| App (excl. Three) | ~23 KB |
| Three.js | ~134 KB |
| Geographical data | ~443 KB |

## Local development

```bash
npm ci
npm run prepare:data   # regenerate public/data from baked OSM
npm run dev            # http://localhost:5173/Bengaluru2077-Grok/
npm test
npm run build
npm run preview
```

## Attribution

Map data © OpenStreetMap contributors (ODbL). See [docs/THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md).
