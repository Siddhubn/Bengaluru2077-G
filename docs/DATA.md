# Data sources & processing

## Licence

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, licensed under the [Open Data Commons Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).

## Full Greater Bengaluru Metropolitan Extract

| Item | Value |
| --- | --- |
| Primary source | Geofabrik Southern India OSM PBF (`southern-zone-latest.osm.pbf`, clipped to Greater Bengaluru) |
| Greater Bengaluru bbox | **12.78–13.24 N, 77.42–77.82 E** (~51 km N–S × ~43.5 km E–W: Electronic City to Kempegowda International Airport, Kengeri to Whitefield) |
| Raw OSM features scanned | 827,472 buildings, 173,340 roads, 1,256 water bodies, 3,896 parks, 833 rail ways, 614 metro ways, 255 airport runways/taxiways |
| Tier 1 — City-wide macro layer | `public/data/bengaluru-macro.json` (3,125 skyline/landmark buildings, 4,200 highways/arterials/runways, 320 lakes, 260 parks; 1.32 MB raw / 315.4 KB gzip) |
| Tier 2 — Central core | `public/data/bengaluru-core.json` (1,838 buildings, 1,062 roads; 0.48 MB raw) |
| Tier 2 — Spatial tile grid | `public/data/tiles/` — **12 × 10 = 120 tiles** (0.04° ≈ 4.4 km each), **120/120 populated** (75,732 buildings, 48,928 roads, 1,256 lakes/water bodies, 3,729 parks; 17.22 MB raw / 3.63 MB gzip) |
| Reproducible prep scripts | `scripts/extract-bengaluru-pbf.py` and `npm run prepare:data -- /path/to/southern-zone-latest.osm.pbf` |

### Two-tier progressive loading

1. **Tier 1 (Macro):** `bengaluru-macro.json` loads immediately on startup alongside `bengaluru-core.json` so zooming out renders the entire ~50 km Bengaluru metropolitan area at once (Outer Ring Road, NICE Road, Hosur Rd, Tumkur Rd, Bellary Rd/Airport Expressway, Old Madras Rd, Mysuru Rd, Bannerghatta Rd, railways, Namma Metro, major lakes, major parks, and Kempegowda International Airport runways/terminals).
2. **Tier 2 (Detail Tiles):** As the camera pans or flies to any neighbourhood (Whitefield, Electronic City, Indiranagar, Koramangala, Jayanagar, Hebbal/Manyata, KIA Airport, Yelahanka, Kengeri, Bellandur, etc.), `TileManager` streams the nearest spatial tiles, caches them in IndexedDB, and evicts distant meshes cleanly from GPU memory while keeping IndexedDB warm.

## Building heights

| Source | Rule |
| --- | --- |
| **Measured** | OSM `height` tag (metres) |
| **Levels** | OSM `building:levels` × 3.2 m |
| **Estimated** | Deterministic by building type + footprint area — **never random** |

The feature inspector badges which source was used. Simplified landmark markers are **not** architectural scans.

## Feature coverage

- Real OSM building footprints across all 120 Greater Bengaluru tiles (spatially stratified so high-importance landmarks, tech campuses, terminals, and local neighbourhood blocks all render cleanly)
- Highways, expressways, arterials, and local streets (`motorway` → `service`)
- Kempegowda International Airport (BLR) & HAL Airport runways, taxiways, and terminals
- Railway & Namma Metro corridors from OSM plus curated operational / under-construction / proposed status
- Lakes & reservoirs (Bellandur, Varthur, Ulsoor, Hebbal, Agara, Madiwala, Nagavara, Sankey, Yelahanka, Hesaraghatta, Jakkur, etc.) and parks / green spaces
- 25 verified landmarks with English + Kannada labels

## Namma Metro status

`public/data/metro-network.json` distinguishes **operational**, **under-construction**, and **proposed** corridors with a `statusDate`. Status is curated from public BMRCL information and may lag official maps — always verify against [bmrc.co.in](https://english.bmrc.co.in/) for operational decisions.

## Traffic & satellite modes

- Traffic particles are **simulated** visualisation aids, not live traffic.
- Satellite-inspired mode is a **palette**, not live satellite imagery.

## Coverage limitations

- Individual spatial tiles are capped at 900 stratified buildings and 450 roads per ~19 km² tile so total static assets stay lean (~4.04 MB gzipped across all 125 JSON files) for fast free GitHub Pages hosting and smooth browser memory usage.
- Terrain elevation is stylised (flat ground disc + grid + altitude-aware fog), not a surveyed DEM.
- Amenities outside OSM tags may be incomplete.
