# Data sources & processing

## Licence

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, licensed under the [Open Data Commons Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).

## Snapshot

| Item | Value |
| --- | --- |
| Source file | `data/bengaluru-osm.json` (baked Overpass extract) |
| Derived outputs | `public/data/bengaluru-core.json`, `public/data/tiles/*`, `landmarks.json`, `metro-network.json` |
| Prep script | `npm run prepare:data` → `scripts/prepare-osm-data.mjs` |
| Core bbox | ~12.945–12.995 N, 77.565–77.625 E (central Bengaluru) |
| Metro tile grid | ~12.84–13.20 N, 77.45–77.78 E, 0.04° tiles |

The core JSON is loaded first for an immediate 3D view with **zero external API dependency**. Spatial tiles load progressively as the camera moves. Optional Overpass enrichment is best-effort and fails closed to baked data.

## Building heights

| Source | Rule |
| --- | --- |
| **Measured** | OSM `height` tag (metres) |
| **Levels** | OSM `building:levels` × 3.2 m |
| **Estimated** | Deterministic by building type + footprint area — **never random** |

The feature inspector badges which source was used. Simplified landmark markers are **not** architectural scans.

## Feature coverage

- Building footprints (extruded)
- Roads by highway hierarchy (motorway → service)
- Railway / Namma Metro ways from OSM plus curated corridor status
- Lakes & water bodies, parks & green spaces
- 25 verified landmarks with English + Kannada labels
- Curated tech parks, education, hospitals, transport hubs in search/nearby tools
- Subtle ground grid (not a DEM survey)

## Namma Metro status

`public/data/metro-network.json` distinguishes **operational**, **under-construction**, and **proposed** corridors with a `statusDate`. Status is curated from public BMRCL information and may lag official maps — always verify against [bmrc.co.in](https://english.bmrc.co.in/) for operational decisions.

## Traffic & satellite modes

- Traffic particles are **simulated** visualisation aids, not live traffic.
- Satellite-inspired mode is a **palette**, not live satellite imagery.

## Coverage limitations

- Dense geometry is concentrated in the central baked extract; outer metro tiles may be empty until re-run of the prepare script against a wider Overpass extract.
- Terrain elevation is stylised (flat ground + fog), not a surveyed DEM.
- Amenities outside OSM tags may be incomplete.
