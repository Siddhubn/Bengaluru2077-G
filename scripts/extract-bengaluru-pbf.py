#!/usr/bin/env python3
"""
Extract real OpenStreetMap data for Greater Bengaluru (12.78-13.24 N, 77.42-77.82 E)
from a Geofabrik .osm.pbf extract using pyosmium, and emit:
  - public/data/bengaluru-macro.json   (Tier 1 city-wide macro layer)
  - public/data/bengaluru-core.json    (Immediate central Bengaluru detail)
  - public/data/tiles/manifest.json    (Full metro spatial tile manifest)
  - public/data/tiles/t_<r>_<c>.json   (Tier 2 spatial tiles across Greater Bengaluru)

Usage:
  uv run --with osmium python3 scripts/extract-bengaluru-pbf.py /tmp/southern-zone-latest.osm.pbf
"""
import json
import math
import os
import sys
import time
from collections import defaultdict
import osmium

# Full Greater Bengaluru Metropolitan Area
SOUTH, WEST, NORTH, EAST = 12.78, 77.42, 13.24, 77.82
CORE_S, CORE_W, CORE_N, CORE_E = 12.945, 77.565, 12.995, 77.625
CENTER = [12.9716, 77.5946]

TILE_SIZE = 0.04
ROWS = math.ceil((NORTH - SOUTH) / TILE_SIZE)  # 12
COLS = math.ceil((EAST - WEST) / TILE_SIZE)    # 10

COS_LAT = math.cos(math.radians(12.9716))
M_PER_DEG_LAT = 111320.0
M_PER_DEG_LON = 111320.0 * COS_LAT

ROAD_CODE = {
    "motorway": "mot",
    "motorway_link": "mot",
    "trunk": "trk",
    "trunk_link": "trk",
    "primary": "pri",
    "primary_link": "pri",
    "secondary": "sec",
    "secondary_link": "sec",
    "tertiary": "ter",
    "tertiary_link": "ter",
    "residential": "res",
    "unclassified": "res",
    "living_street": "res",
    "service": "srv",
}

MACRO_ROAD_CODES = {"mot", "trk", "pri", "sec"}
ROAD_PRIORITY = {"mot": 6, "trk": 5, "pri": 4, "sec": 3, "ter": 2, "res": 1, "srv": 0}


def in_bbox(lat, lon):
    return SOUTH <= lat <= NORTH and WEST <= lon <= EAST


def ring_area_m2(ring):
    if len(ring) < 3:
        return 0.0
    area = 0.0
    n = len(ring)
    for i in range(n):
        lat1, lon1 = ring[i]
        lat2, lon2 = ring[(i + 1) % n]
        x1, y1 = lon1 * M_PER_DEG_LON, lat1 * M_PER_DEG_LAT
        x2, y2 = lon2 * M_PER_DEG_LON, lat2 * M_PER_DEG_LAT
        area += x1 * y2 - x2 * y1
    return abs(area) * 0.5


def line_length_m(pts):
    total = 0.0
    for i in range(1, len(pts)):
        dlat = (pts[i][0] - pts[i - 1][0]) * M_PER_DEG_LAT
        dlon = (pts[i][1] - pts[i - 1][1]) * M_PER_DEG_LON
        total += math.hypot(dlat, dlon)
    return total


def _perp_dist_m(p, a, b):
    px, py = p[1] * M_PER_DEG_LON, p[0] * M_PER_DEG_LAT
    ax, ay = a[1] * M_PER_DEG_LON, a[0] * M_PER_DEG_LAT
    bx, by = b[1] * M_PER_DEG_LON, b[0] * M_PER_DEG_LAT
    dx, dy = bx - ax, by - ay
    if dx == 0.0 and dy == 0.0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def simplify_dp(pts, tol_m, max_pts=60):
    if len(pts) <= 2:
        return pts
    # Iterative Douglas-Peucker
    keep = [False] * len(pts)
    keep[0] = True
    keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        s, e = stack.pop()
        max_d = 0.0
        idx = -1
        for i in range(s + 1, e):
            d = _perp_dist_m(pts[i], pts[s], pts[e])
            if d > max_d:
                max_d = d
                idx = i
        if max_d > tol_m and idx != -1:
            keep[idx] = True
            stack.append((s, idx))
            stack.append((idx, e))
    out = [pts[i] for i, k in enumerate(keep) if k]
    if len(out) > max_pts:
        step = max(1, len(out) // max_pts)
        out = out[::step]
        if out[-1] != pts[-1]:
            out.append(pts[-1])
    return out


def round_pts(pts):
    return [[round(p[0], 5), round(p[1], 5)] for p in pts]


def parse_float(val):
    if not val:
        return None
    s = str(val).split(";")[0].strip().lower()
    for suffix in ("m", "meters", "metres"):
        if s.endswith(suffix):
            s = s[:-len(suffix)].strip()
    try:
        v = float(s)
        if math.isfinite(v) and v > 0:
            return round(v, 1)
    except ValueError:
        pass
    return None


def tile_rc(lat, lon):
    r = max(0, min(ROWS - 1, int(math.floor((lat - SOUTH) / TILE_SIZE))))
    c = max(0, min(COLS - 1, int(math.floor((lon - WEST) / TILE_SIZE))))
    return r, c


class BengaluruExtractor(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.tile_buildings = defaultdict(list)
        self.tile_roads = defaultdict(list)
        self.tile_water = defaultdict(list)
        self.tile_parks = defaultdict(list)
        self.tile_metro = defaultdict(list)

        self.macro_roads = []
        self.macro_metro = []
        self.macro_water = []
        self.macro_parks = []
        self.macro_runways = []

        self.raw_counts = defaultdict(int)

    def way(self, w):
        tags = w.tags
        hw = tags.get("highway")
        rw = tags.get("railway")
        aw = tags.get("aeroway")

        if not (hw or rw or aw):
            return

        # Fast check first/last node before allocating full geometry
        nodes = w.nodes
        if len(nodes) < 2:
            return

        pts = []
        any_in = False
        for n in nodes:
            if not n.location.valid():
                continue
            lat, lon = n.location.lat, n.location.lon
            if in_bbox(lat, lon):
                any_in = True
            pts.append((lat, lon))

        if not any_in or len(pts) < 2:
            return

        # Clip points roughly to slightly padded bbox
        pts = [p for p in pts if (SOUTH - 0.02) <= p[0] <= (NORTH + 0.02) and (WEST - 0.02) <= p[1] <= (EAST + 0.02)]
        if len(pts) < 2:
            return

        mid = pts[len(pts) // 2]
        rc = tile_rc(mid[0], mid[1])

        # Airport runways / taxiways
        if aw in ("runway", "taxiway"):
            simp = round_pts(simplify_dp(pts, 8.0, 24))
            if len(simp) >= 2:
                feat = {"id": w.id, "g": simp, "c": "mot" if aw == "runway" else "sec"}
                name = tags.get("name") or tags.get("ref")
                if name:
                    feat["n"] = name[:40]
                self.macro_runways.append(feat)
                self.tile_roads[rc].append((10000.0, feat))
                self.raw_counts["runways"] += 1
            return

        # Metro / Railway
        if rw in ("subway", "light_rail", "rail", "monorail"):
            simp = round_pts(simplify_dp(pts, 12.0, 32))
            if len(simp) >= 2:
                name = tags.get("name") or tags.get("name:en")
                feat = {"id": w.id, "g": simp, "n": name[:48] if name else None}
                if rw in ("subway", "light_rail", "monorail"):
                    self.macro_metro.append(feat)
                    self.tile_metro[rc].append(feat)
                    self.raw_counts["metro"] += 1
                else:
                    # Include main railway corridors in macro roads as rail class
                    rfeat = {"id": w.id, "g": simp, "c": "trk"}
                    self.macro_roads.append((line_length_m(pts) + 500, rfeat))
                    self.raw_counts["rail"] += 1
            return

        # Roads
        if hw in ROAD_CODE:
            code = ROAD_CODE[hw]
            length = line_length_m(pts)
            if code == "srv" and length < 60:
                return
            if code == "res" and length < 35:
                return
            simp = round_pts(simplify_dp(pts, 8.0 if code in ("res", "srv") else 10.0, 28))
            if len(simp) < 2:
                return
            feat = {"id": w.id, "g": simp, "c": code}
            name = tags.get("name") or tags.get("name:en")
            if name and code in MACRO_ROAD_CODES:
                feat["name"] = name[:40]
            score = ROAD_PRIORITY.get(code, 0) * 2000.0 + length + (300.0 if name else 0.0)
            self.tile_roads[rc].append((score, feat))
            self.raw_counts["roads"] += 1

            # Assign to additional tiles if long road crosses tile boundary
            if code in MACRO_ROAD_CODES:
                msimp = round_pts(simplify_dp(pts, 22.0, 24))
                if len(msimp) >= 2:
                    mfeat = {"id": w.id, "g": msimp, "c": code}
                    if name:
                        mfeat["name"] = name[:40]
                    self.macro_roads.append((score, mfeat))
                # Also register in start/end tiles if different
                rc0 = tile_rc(pts[0][0], pts[0][1])
                rc1 = tile_rc(pts[-1][0], pts[-1][1])
                if rc0 != rc:
                    self.tile_roads[rc0].append((score, feat))
                if rc1 != rc and rc1 != rc0:
                    self.tile_roads[rc1].append((score, feat))

    def area(self, a):
        tags = a.tags
        bldg = tags.get("building")
        nat = tags.get("natural")
        water = tags.get("water")
        landuse = tags.get("landuse")
        leisure = tags.get("leisure")
        boundary = tags.get("boundary")
        aeroway = tags.get("aeroway")

        is_building = bool(bldg and bldg != "no") or aeroway == "terminal"
        is_water = (nat == "water" or bool(water) or landuse in ("reservoir", "basin"))
        is_park = (
            leisure in ("park", "garden", "nature_reserve", "golf_course", "recreation_ground")
            or landuse in ("forest", "meadow", "recreation_ground", "grass", "orchard")
            or boundary == "national_park"
        )

        if not (is_building or is_water or is_park):
            return

        # Extract outer rings
        try:
            outers = list(a.outer_rings())
        except Exception:
            return
        if not outers:
            return

        for outer in outers:
            pts = []
            any_in = False
            for n in outer:
                if not n.location.valid():
                    continue
                lat, lon = n.location.lat, n.location.lon
                if in_bbox(lat, lon):
                    any_in = True
                pts.append((lat, lon))
            if not any_in or len(pts) < 3:
                continue

            # Compute centroid and area
            c_lat = sum(p[0] for p in pts) / len(pts)
            c_lon = sum(p[1] for p in pts) / len(pts)
            if not in_bbox(c_lat, c_lon):
                continue

            area_m2 = ring_area_m2(pts)
            rc = tile_rc(c_lat, c_lon)
            name = tags.get("name") or tags.get("name:en")

            if is_building:
                if area_m2 < 20.0 or area_m2 > 500000.0:
                    continue
                self.raw_counts["buildings"] += 1
                h = parse_float(tags.get("height"))
                l = parse_float(tags.get("building:levels"))
                btype = "terminal" if aeroway == "terminal" else (bldg if bldg and bldg != "yes" else None)

                # Compact ring: small buildings -> 4-corner bbox; medium/large -> simplified polygon
                if area_m2 < 250.0 and len(pts) > 5:
                    lats = [p[0] for p in pts]
                    lons = [p[1] for p in pts]
                    ring = round_pts([
                        (min(lats), min(lons)),
                        (min(lats), max(lons)),
                        (max(lats), max(lons)),
                        (max(lats), min(lons)),
                    ])
                else:
                    ring = round_pts(simplify_dp(pts, 2.5 if area_m2 < 1000 else 4.0, 10))
                if len(ring) < 3:
                    continue

                feat = {"id": a.orig_id(), "g": ring, "h": h, "l": l}
                if btype:
                    feat["t"] = btype[:24]
                if name:
                    feat["name"] = name[:48]

                # Importance score for stratified tile selection + macro skyline
                score = (
                    math.sqrt(area_m2) * 2.0
                    + (h or 0.0) * 15.0
                    + (l or 0.0) * 35.0
                    + (120.0 if name else 0.0)
                    + (250.0 if aeroway == "terminal" else 0.0)
                    + (80.0 if btype in ("commercial", "office", "apartments", "hospital", "university", "hotel", "industrial") else 0.0)
                )
                self.tile_buildings[rc].append((score, c_lat, c_lon, feat))

            elif is_water:
                if area_m2 < 1500.0:
                    continue
                self.raw_counts["water"] += 1
                ring = round_pts(simplify_dp(pts, 8.0 if area_m2 < 50000 else 15.0, 48))
                if len(ring) < 3:
                    continue
                feat = {"id": a.orig_id(), "g": ring, "n": name[:48] if name else None}
                self.tile_water[rc].append((area_m2, feat))
                if area_m2 >= 12000.0:
                    mring = round_pts(simplify_dp(pts, 22.0, 36))
                    if len(mring) >= 3:
                        self.macro_water.append((area_m2, {"id": a.orig_id(), "g": mring, "n": name[:48] if name else None}))

            elif is_park:
                if area_m2 < 2500.0:
                    continue
                self.raw_counts["parks"] += 1
                ring = round_pts(simplify_dp(pts, 10.0 if area_m2 < 50000 else 18.0, 48))
                if len(ring) < 3:
                    continue
                feat = {"id": a.orig_id(), "g": ring, "n": name[:48] if name else None}
                self.tile_parks[rc].append((area_m2, feat))
                if area_m2 >= 25000.0:
                    mring = round_pts(simplify_dp(pts, 26.0, 36))
                    if len(mring) >= 3:
                        self.macro_parks.append((area_m2, {"id": a.orig_id(), "g": mring, "n": name[:48] if name else None}))


def select_stratified_buildings(items, max_count):
    """Pick top landmarks/tall/large buildings + spatially stratified coverage across 6x6 sub-cells."""
    if len(items) <= max_count:
        return [x[3] for x in sorted(items, key=lambda x: -x[0])]
    # Reserve top 40% for highest importance (landmarks, tall, large footprints)
    sorted_all = sorted(items, key=lambda x: -x[0])
    top_n = int(max_count * 0.4)
    chosen = []
    chosen_ids = set()
    for sc, lat, lon, feat in sorted_all[:top_n]:
        chosen.append(feat)
        chosen_ids.add(feat["id"])

    # Fill remaining 60% round-robin across 6x6 sub-grid cells so every neighbourhood block is covered
    buckets = defaultdict(list)
    for sc, lat, lon, feat in sorted_all[top_n:]:
        if feat["id"] in chosen_ids:
            continue
        sr = int((lat % TILE_SIZE) / (TILE_SIZE / 6.0))
        sc_ = int((lon % TILE_SIZE) / (TILE_SIZE / 6.0))
        buckets[(sr, sc_)].append(feat)

    keys = sorted(buckets.keys())
    idx = 0
    while len(chosen) < max_count and keys:
        next_keys = []
        for k in keys:
            if len(chosen) >= max_count:
                break
            b = buckets[k]
            if idx < len(b):
                chosen.append(b[idx])
                next_keys.append(k)
        keys = next_keys
        idx += 1
    return chosen


def main():
    if len(sys.argv) < 2:
        print("Usage: extract-bengaluru-pbf.py <path-to-osm.pbf>", file=sys.stderr)
        sys.exit(1)

    pbf_path = sys.argv[1]
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    out_dir = os.path.join(root, "public", "data")
    tiles_dir = os.path.join(out_dir, "tiles")
    os.makedirs(tiles_dir, exist_ok=True)

    # Clean old tiles
    for fname in os.listdir(tiles_dir):
        if fname.endswith(".json"):
            os.remove(os.path.join(tiles_dir, fname))

    t0 = time.time()
    print(f"Streaming {pbf_path} for Greater Bengaluru [{SOUTH},{WEST},{NORTH},{EAST}]...")
    handler = BengaluruExtractor()
    handler.apply_file(pbf_path, locations=True, idx="flex_mem")
    print(f"Parsed PBF in {time.time() - t0:.1f}s. Raw OSM features in bbox: {dict(handler.raw_counts)}")

    # Build Tier 2 spatial tiles (12 x 10 = 120 tiles)
    manifest_tiles = []
    macro_buildings = []
    core_buildings = []
    core_roads = []
    core_water = []
    core_parks = []
    core_metro = []
    core_seen_roads = set()

    total_b = total_r = total_w = total_p = populated = 0

    for r in range(ROWS):
        for c in range(COLS):
            ts = round(SOUTH + r * TILE_SIZE, 5)
            tw = round(WEST + c * TILE_SIZE, 5)
            tn = round(ts + TILE_SIZE, 5)
            te = round(tw + TILE_SIZE, 5)
            tid = f"t_{r}_{c}"

            raw_b = handler.tile_buildings.get((r, c), [])
            raw_r = handler.tile_roads.get((r, c), [])
            raw_w = handler.tile_water.get((r, c), [])
            raw_p = handler.tile_parks.get((r, c), [])
            raw_m = handler.tile_metro.get((r, c), [])

            # Cap per tile to keep total public/data ~18-28 MB raw (~4-6 MB gz)
            b_sel = select_stratified_buildings(raw_b, 900)

            # Dedupe and cap roads per tile
            seen_r = set()
            r_sel = []
            for _, rf in sorted(raw_r, key=lambda x: -x[0]):
                if rf["id"] in seen_r:
                    continue
                seen_r.add(rf["id"])
                r_sel.append(rf)
                if len(r_sel) >= 450:
                    break

            w_sel = [wf for _, wf in sorted(raw_w, key=lambda x: -x[0])[:60]]
            p_sel = [pf for _, pf in sorted(raw_p, key=lambda x: -x[0])[:60]]
            m_sel = raw_m[:80]

            # Contribute top 28 skyline/landmark buildings per tile to macro layer
            for _, _, _, bf in sorted(raw_b, key=lambda x: -x[0])[:28]:
                macro_buildings.append(bf)

            # Collect central core dataset
            if not (te < CORE_W or tw > CORE_E or tn < CORE_S or ts > CORE_N):
                for bf in b_sel:
                    g0 = bf["g"][0]
                    if CORE_S <= g0[0] <= CORE_N and CORE_W <= g0[1] <= CORE_E:
                        core_buildings.append(bf)
                for rf in r_sel:
                    if rf["id"] not in core_seen_roads:
                        g0 = rf["g"][0]
                        if CORE_S <= g0[0] <= CORE_N and CORE_W <= g0[1] <= CORE_E:
                            core_seen_roads.add(rf["id"])
                            core_roads.append(rf)
                for wf in w_sel:
                    g0 = wf["g"][0]
                    if CORE_S <= g0[0] <= CORE_N and CORE_W <= g0[1] <= CORE_E:
                        core_water.append(wf)
                for pf in p_sel:
                    g0 = pf["g"][0]
                    if CORE_S <= g0[0] <= CORE_N and CORE_W <= g0[1] <= CORE_E:
                        core_parks.append(pf)
                core_metro.extend(m_sel)

            tile_obj = {
                "id": tid,
                "bbox": [ts, tw, tn, te],
                "center": CENTER,
                "buildings": b_sel,
                "roads": r_sel,
                "metro": m_sel,
                "water": w_sel,
                "parks": p_sel,
            }
            tile_path = os.path.join(tiles_dir, f"{tid}.json")
            tile_json = json.dumps(tile_obj, separators=(",", ":"))
            with open(tile_path, "w", encoding="utf-8") as f:
                f.write(tile_json)

            has_geo = (len(b_sel) + len(r_sel) + len(w_sel) + len(p_sel)) > 0
            if has_geo:
                populated += 1
            total_b += len(b_sel)
            total_r += len(r_sel)
            total_w += len(w_sel)
            total_p += len(p_sel)

            manifest_tiles.append({
                "id": tid,
                "url": f"tiles/{tid}.json",
                "bbox": [ts, tw, tn, te],
                "count": len(b_sel),
                "roads": len(r_sel),
                "water": len(w_sel),
                "parks": len(p_sel),
                "bytes": len(tile_json.encode("utf-8")),
            })

    # Write manifest
    manifest = {
        "version": 2,
        "tileSize": TILE_SIZE,
        "origin": [SOUTH, WEST],
        "bbox": [SOUTH, WEST, NORTH, EAST],
        "rows": ROWS,
        "cols": COLS,
        "totalTiles": len(manifest_tiles),
        "populatedTiles": populated,
        "totals": {
            "buildings": total_b,
            "roads": total_r,
            "water": total_w,
            "parks": total_p,
        },
        "rawOsmTotals": dict(handler.raw_counts),
        "tiles": manifest_tiles,
    }
    with open(os.path.join(out_dir, "tiles", "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, separators=(",", ":"))

    # Write Tier 1 Macro Layer (bengaluru-macro.json)
    seen_mr = set()
    macro_roads_final = list(handler.macro_runways)
    for _, rf in sorted(handler.macro_roads, key=lambda x: -x[0]):
        if rf["id"] in seen_mr:
            continue
        seen_mr.add(rf["id"])
        macro_roads_final.append(rf)
        if len(macro_roads_final) >= 4200:
            break

    macro_water_final = [wf for _, wf in sorted(handler.macro_water, key=lambda x: -x[0])[:320]]
    macro_parks_final = [pf for _, pf in sorted(handler.macro_parks, key=lambda x: -x[0])[:260]]

    macro_obj = {
        "center": CENTER,
        "bbox": [SOUTH, WEST, NORTH, EAST],
        "source": "osm-geofabrik-macro",
        "buildings": macro_buildings,
        "roads": macro_roads_final,
        "metro": handler.macro_metro,
        "water": macro_water_final,
        "parks": macro_parks_final,
    }
    macro_path = os.path.join(out_dir, "bengaluru-macro.json")
    with open(macro_path, "w", encoding="utf-8") as f:
        json.dump(macro_obj, f, separators=(",", ":"))

    # Write bengaluru-core.json
    core_obj = {
        "center": CENTER,
        "bbox": [CORE_S, CORE_W, CORE_N, CORE_E],
        "source": "osm-geofabrik-core",
        "buildings": core_buildings[:3200],
        "roads": core_roads[:1600],
        "metro": core_metro,
        "water": core_water,
        "parks": core_parks,
    }
    core_path = os.path.join(out_dir, "bengaluru-core.json")
    with open(core_path, "w", encoding="utf-8") as f:
        json.dump(core_obj, f, separators=(",", ":"))

    macro_mb = os.path.getsize(macro_path) / (1024 * 1024)
    core_mb = os.path.getsize(core_path) / (1024 * 1024)
    tiles_mb = sum(t["bytes"] for t in manifest_tiles) / (1024 * 1024)

    print("=== EXTRACTION COMPLETE ===")
    print(f"Grid: {ROWS}x{COLS} = {len(manifest_tiles)} tiles ({populated} populated)")
    print(f"Tile totals: {total_b:,} buildings, {total_r:,} roads, {total_w:,} water, {total_p:,} parks")
    print(f"Macro layer: {len(macro_buildings):,} buildings, {len(macro_roads_final):,} roads/runways, {len(macro_water_final):,} lakes, {len(macro_parks_final):,} parks ({macro_mb:.2f} MB)")
    print(f"Core layer:  {len(core_obj['buildings']):,} buildings, {len(core_obj['roads']):,} roads ({core_mb:.2f} MB)")
    print(f"Tiles total: {tiles_mb:.2f} MB raw across {len(manifest_tiles)} files")
    print(f"Total time:  {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
