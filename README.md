# Bengaluru 2077

**Live Demo:** https://siddhubn.github.io/Bengaluru2077-Grok/

A tactical 3D view of central Bengaluru built with Three.js, WebGL, GLSL shaders, and OpenStreetMap data. The site is a static frontend and deploys on GitHub Pages with no backend or API keys.

## Features

- Merged building meshes with GLSL modes: **Grid**, **Hologram**, **Signal Scan**, and **Heat Map**
- Road network, Namma Metro corridors (Purple / Green / Yellow), parks, lakes, and landmark markers
- Baked OpenStreetMap snapshot for instant first load, plus live Overpass fetch with mirror fallbacks
- Dark HUD inspired by a sci-fi city telemetry frame: IST clock, altitude ruler, sector fly-tos, layer toggles, cinematic orbit
- Responsive layout for desktop and mobile

## Controls

| Input | Action |
| --- | --- |
| Drag | Orbit |
| Scroll / pinch | Zoom |
| Right-drag / two-finger drag | Pan |
| `SECTORS` (S1–S4) | Smooth camera fly to Central, Indiranagar, Koramangala, Electronic City / ORR |
| Mode buttons | Switch GLSL visual mode |
| `CINEMATIC` | Toggle fly-through orbit |
| `BLD` / `RDS` / `METRO` / `LND` | Toggle map layers |

## Architecture

```
index.html          HUD shell
css/hud.css         Tactical overlay styles
js/main.js          Scene, bloom, animation loop
js/city.js          OSM → Three.js geometries (merged meshes)
js/shaders.js       Building + ground GLSL materials
js/osm.js           Baked load + Overpass mirrors
js/hud.js           Clock, telemetry, sectors, controls
data/bengaluru-osm.json   Lightweight baked OSM snapshot
```

Relative asset paths are used so the app works under `https://siddhubn.github.io/Bengaluru2077-Grok/`.

## Local development

Serve the repo root over HTTP (ES modules will not load from `file://`):

```bash
python3 -m http.server 8000
```

Open http://localhost:8000

Internet is needed for the Three.js CDN. The baked dataset renders without Overpass; live refresh uses public Overpass endpoints and may be rate-limited.

## OpenStreetMap

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Building heights are estimated from OSM tags (`height` / `building:levels`) when present; otherwise a stable procedural height is used. Metro lines combine mapped railway ways with curated corridor hints. Density in Heat Map mode is footprint count per cell, not live traffic.

## Deploy

Pushes to `main` run `.github/workflows/deploy.yml`, which publishes the repository root to GitHub Pages via `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4`. Enable GitHub Pages with the **GitHub Actions** source in the repository settings.
