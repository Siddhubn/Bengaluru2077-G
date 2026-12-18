# Architecture

## Stack

- **Vite + TypeScript** (strict), static GitHub Pages (`base: '/Bengaluru2077-Grok/'`)
- **Three.js** + WebGL 2, custom GLSL materials
- **Web Worker** geometry helper (`src/geometry/geometry.worker.ts`)
- **IndexedDB** tile cache (`src/data/cache.ts`)
- Zero backend, zero API keys

## Runtime flow

```
main.ts
  └─ CityEngine.init()
       ├─ WebGL2 renderer + bloom (quality-gated)
       ├─ load core JSON + landmarks + metro network
       ├─ merge BufferGeometry meshes (buildings/roads/water/parks/metro)
       ├─ TileManager (bbox select → dedupe → abort → LRU eviction)
       └─ frame loop: uniforms, pulse, xray, URL sync, stats
  └─ mountHud() — command-centre UI, Cmd/Ctrl+K palette
```

## Modules

| Path | Role |
| --- | --- |
| `src/core/` | Renderer, camera, quality, stats, engine |
| `src/data/` | Projection, OSM parse, tiles, cache, loaders |
| `src/geometry/` | Mesh builders + worker |
| `src/shaders/` | Shared uniforms + building/road/water/ground/metro/density |
| `src/modes/` | 11 visualisation modes (`uMode` index, no recompile) |
| `src/ui/` | HUD, search, inspector, palette, minimap |
| `src/experiences/` | Intro, tours, pulse, xray, postcard, what-if |
| `src/state/` | App state + URL `?lat&lon&alt&hdg&pitch&mode&time` |
| `public/data/` | Core snapshot + tiles + landmarks + metro |

## Mode switching

All visualisation modes share one uniform bag (`uTime`, `uMode`, `uPalette`, `uDayNight`, `uPulse*`, `uXRayPlane`, selection ids). Switching modes mutates uniforms / layer visibility only — shaders are **not** recompiled.

## Performance levers

- Merged geometries, distance LOD via quality presets
- Adaptive DPR, idle visibility pause, frustum culling (Three.js)
- Progressive tiles with request cancellation
- Quality: Low / Medium / High / Ultra / Auto
