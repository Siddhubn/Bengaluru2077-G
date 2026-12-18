# BENGALURU 2077 — The City Beyond the Map

**Live demo:** https://siddhubn.github.io/Bengaluru2077-Grok/

Real-time interactive 3D digital twin of **all of Greater Bengaluru** (`12.78–13.24 N, 77.42–77.82 E` — Electronic City to Kempegowda International Airport, Kengeri to Whitefield) powered by Three.js, WebGL 2, custom GLSL shaders, OpenStreetMap geography, Vite, and GitHub Pages. No paid APIs, no backend, no credentials.

![Full Greater Bengaluru Overview](docs/screenshots/00-full-metro-overview.png)

## Features

- **Full Greater Bengaluru Metropolitan Coverage:** Two-tier real OpenStreetMap architecture — a city-wide macro layer (highways, Outer Ring Road, NICE Road, Airport Expressway, railways, Namma Metro, 320 lakes, 260 parks, KIA runways/terminals, and 3,125 skyline buildings) plus **120/120 populated spatial tiles** (75,732 buildings, 48,928 roads, 1,256 water bodies, 3,729 parks) streamed on demand and cached in IndexedDB.
- **11 Visualization Modes:** Reality, Cyberpunk 2077, Holographic, Urban Intelligence, Metro, Traffic Network, Density, Green Bengaluru, Blueprint, Satellite-inspired, and Cinematic — driven by shared GLSL `uMode` uniforms with zero shader recompilation.
- **Bengaluru Identity:** 25 verified landmarks with English + Kannada labels, Namma Metro operational / under-construction / proposed corridors, and instant neighbourhood quick-jump (Full Metro, Central, Indiranagar, Koramangala, Jayanagar, Whitefield, Electronic City, Hebbal / Manyata, KIA Airport).
- **Command-Centre HUD:** `Cmd/Ctrl+K` command palette, bilingual search, feature inspector (measured vs levels vs estimated heights), full-metro minimap + compass, straight-line distance measurement, and URL state sharing.
- **Signature Experiences:** *The City Awakens* intro, continuous Day-to-Night slider, Urban Pulse radar wave, City X-Ray clipping plane, 6 Cinematic Tours, Digital Postcard PNG export, and What-if Lab.
- **Honest Live Telemetry:** Real-time FPS, buildings, roads, metro stations, loaded tiles, triangles, draw calls, and tile coverage %.

## Screenshots

| View / Mode | Preview |
| --- | --- |
| Full Greater Bengaluru Overview | ![Full Metro](docs/screenshots/00-full-metro-overview.png) |
| Central Bengaluru (Cyberpunk 2077) | ![Cyberpunk](docs/screenshots/01-cyberpunk.png) |
| Whitefield / ITPL | ![Whitefield](docs/screenshots/13-whitefield-itpl.png) |
| Electronic City | ![Electronic City](docs/screenshots/14-electronic-city.png) |
| Hebbal / Manyata Tech Park | ![Hebbal](docs/screenshots/16-hebbal-manyata.png) |
| Kempegowda International Airport (Reality) | ![KIA Airport](docs/screenshots/17-kia-airport.png) |
| Indiranagar / Koramangala (Metro) | ![Metro](docs/screenshots/15-indiranagar-koramangala.png) |
| Mobile (Holographic) | ![Mobile](docs/screenshots/12-mobile-holographic.png) |

## Controls

| Input | Action |
| --- | --- |
| Drag / scroll / pinch | Orbit / zoom (up to 58 km full-metro overview) |
| Right-drag / two-finger | Pan across Greater Bengaluru |
| WASD / arrows | Move (altitude-scaled speed) |
| Q / E | Altitude |
| R / F | Target height |
| Ctrl/Cmd+K | Command palette |
| Mode buttons | Switch visualization |
| URL `?lat&lon&alt&hdg&pitch&mode&time` | Share / restore exact view |

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Data pipeline & licences: [docs/DATA.md](docs/DATA.md). Sizes & tests: [docs/BENCHMARKS.md](docs/BENCHMARKS.md).

```
src/core          engine, renderer, camera, quality
src/data          projection, OSM, two-tier loaders, tiles, IndexedDB
src/geometry      merged meshes + worker
src/shaders       GLSL library (shared uMode uniforms)
src/modes         11 mode registry
src/ui            command-centre HUD, minimap, search
src/experiences   intro, tours, pulse, xray, postcard
public/data       macro JSON + core JSON + 120 spatial tiles + landmarks + metro
scripts           extract-bengaluru-pbf.py, prepare-osm-data.mjs, report-bundle-size.mjs
```

## Bundle & data sizes (production build)

| Category | Raw | Gzip |
| --- | ---: | ---: |
| App JS/CSS (excl. Three) | 72.4 KB | **24.6 KB** |
| Three.js | 529.3 KB | **134.1 KB** |
| Macro city-wide layer | 1.32 MB | **315.4 KB** |
| Core + metadata | 499.1 KB | **112.5 KB** |
| 120 Spatial tiles + manifest | 17.22 MB | **3.63 MB** |
| **Total geographical data** | **19.02 MB** | **4.04 MB** |

## Local development

```bash
npm ci
# Optional: regenerate full Greater Bengaluru data from Geofabrik Southern India PBF
npm run prepare:data -- /path/to/southern-zone-latest.osm.pbf
npm run dev            # http://localhost:5173/Bengaluru2077-Grok/
npm test
npm run build
npm run preview
```

## Attribution

Map data © OpenStreetMap contributors (ODbL). See [docs/THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md).
