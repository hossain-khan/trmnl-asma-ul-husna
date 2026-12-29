#!/usr/bin/env python3
"""Extract, verify, and normalize Thuluth calligraphy paths from Allah_names_1.svg."""
import argparse
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_SVG = ROOT / "resources/calligraphy/Allah_names_1.svg"
MAPPING_PATH = ROOT / "resources/calligraphy/mapping.json"
CATALOG_PATH = ROOT / "resources/names-data/ummah-99-names.json"
CORRECTIONS_PATH = ROOT / "resources/names-data/reviewed-corrections.json"
OUT_JSON = ROOT / "assets/generated/calligraphy.json"

TOKEN_RE = re.compile(r"[A-Za-z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?")


def path_bbox(d: str) -> tuple[float, float, float, float]:
    """Compute conservative bounding box for SVG paths using M/L/H/V/C/S/Z (abs & rel)."""
    tokens = TOKEN_RE.findall(d)
    i = 0
    cmd = ""
    cx = cy = 0.0
    sx = sy = 0.0
    min_x = min_y = float("inf")
    max_x = max_y = float("-inf")

    def mark(x: float, y: float):
        nonlocal min_x, min_y, max_x, max_y
        if x < min_x: min_x = x
        if x > max_x: max_x = x
        if y < min_y: min_y = y
        if y > max_y: max_y = y

    def num() -> float:
        nonlocal i
        val = float(tokens[i])
        i += 1
        return val

    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
            if cmd in ("Z", "z"):
                cx, cy = sx, sy
                continue
        if cmd == "M":
            cx, cy = num(), num()
            sx, sy = cx, cy
            mark(cx, cy)
            cmd = "L"
        elif cmd == "m":
            cx += num()
            cy += num()
            sx, sy = cx, cy
            mark(cx, cy)
            cmd = "l"
        elif cmd == "L":
            cx, cy = num(), num()
            mark(cx, cy)
        elif cmd == "l":
            cx += num()
            cy += num()
            mark(cx, cy)
        elif cmd == "H":
            cx = num()
            mark(cx, cy)
        elif cmd == "h":
            cx += num()
            mark(cx, cy)
        elif cmd == "V":
            cy = num()
            mark(cx, cy)
        elif cmd == "v":
            cy += num()
            mark(cx, cy)
        elif cmd == "C":
            x1, y1, x2, y2, x, y = num(), num(), num(), num(), num(), num()
            mark(x1, y1); mark(x2, y2); mark(x, y)
            cx, cy = x, y
        elif cmd == "c":
            x1, y1 = cx + num(), cy + num()
            x2, y2 = cx + num(), cy + num()
            x, y = cx + num(), cy + num()
            mark(x1, y1); mark(x2, y2); mark(x, y)
            cx, cy = x, y
        elif cmd == "S":
            x2, y2, x, y = num(), num(), num(), num()
            mark(x2, y2); mark(x, y)
            cx, cy = x, y
        elif cmd == "s":
            x2, y2 = cx + num(), cy + num()
            x, y = cx + num(), cy + num()
            mark(x2, y2); mark(x, y)
            cx, cy = x, y
        else:
            raise ValueError(f"Unsupported SVG path command: {cmd!r}")

    if min_x == float("inf"):
        raise ValueError("Empty SVG path")
    return min_x, min_y, max_x, max_y


def parse_transform(tr: str) -> tuple[float, float, float, float]:
    """Parse simple translate(x,y) and optional scale(sx,sy) from SVG transform."""
    tx = ty = 0.0
    sx = sy = 1.0
    m = re.search(r"translate\(([-\d.]+)[,\s]+([-\d.]+)\)", tr)
    if m:
        tx, ty = float(m.group(1)), float(m.group(2))
    m = re.search(r"scale\(([-\d.]+)(?:[,\s]+([-\d.]+))?\)", tr)
    if m:
        sx = float(m.group(1))
        sy = float(m.group(2)) if m.group(2) else sx
    return tx, ty, sx, sy


def extract_group_markup(g: ET.Element) -> tuple[str, tuple[float, float, float, float]]:
    """Extract self-contained SVG inner markup and exact transformed bbox for a group."""
    id_map: dict[str, str] = {}
    for el in g.iter():
        if el.tag.endswith("path") and "id" in el.attrib and "d" in el.attrib:
            id_map[el.attrib["id"]] = el.attrib["d"]

    parts: list[str] = []
    min_x = min_y = float("inf")
    max_x = max_y = float("-inf")

    def walk(node: ET.Element, tx: float, ty: float, sx: float, sy: float, is_root: bool = False):
        nonlocal min_x, min_y, max_x, max_y
        if not is_root and "transform" in node.attrib:
            ntx, nty, nsx, nsy = parse_transform(node.attrib["transform"])
            tx, ty, sx, sy = tx + ntx * sx, ty + nty * sy, sx * nsx, sy * nsy
        tag = node.tag.split("}")[-1]
        d = None
        if tag == "path" and "d" in node.attrib:
            d = node.attrib["d"]
        elif tag == "use":
            href = node.attrib.get("href") or node.attrib.get("{http://www.w3.org/1999/xlink}href", "")
            d = id_map.get(href.lstrip("#"))
        if d:
            x0, y0, x1, y1 = path_bbox(d)
            min_x = min(min_x, tx + x0 * sx)
            min_y = min(min_y, ty + y0 * sy)
            max_x = max(max_x, tx + x1 * sx)
            max_y = max(max_y, ty + y1 * sy)
            if tx == 0 and ty == 0 and sx == 1 and sy == 1:
                parts.append(f'<path d="{d}"/>')
            elif sx == 1 and sy == 1:
                parts.append(f'<path d="{d}" transform="translate({tx:g} {ty:g})"/>')
            else:
                parts.append(f'<path d="{d}" transform="translate({tx:g} {ty:g}) scale({sx:g} {sy:g})"/>')
        for child in node:
            walk(child, tx, ty, sx, sy)

    walk(g, 0.0, 0.0, 1.0, 1.0, is_root=True)
    if not parts or min_x == float("inf"):
        raise RuntimeError("Found group with no renderable paths")
    return "".join(parts), (min_x, min_y, max_x, max_y)


def load_groups() -> list[tuple[str, tuple[float, float, float, float]]]:
    tree = ET.parse(SOURCE_SVG)
    root = tree.getroot()
    groups = list(root[1])
    if len(groups) != 99:
        raise RuntimeError(f"Expected 99 groups in {SOURCE_SVG}, found {len(groups)}")
    return [extract_group_markup(g) for g in groups]


def build_initial_mapping(groups: list[tuple[str, tuple[float, float, float, float]]]) -> dict:
    # In Allah_names_1.svg:
    # - groups[0..69] map to catalog #1..#70
    # - groups[70] is an exact duplicate of groups[69] (#70 Al-Muqtadir)
    # - groups[71..95] map to catalog #71..#95
    # - catalog #96 (Al-Baaqi) is missing from the source SVG -> fallback to HarfBuzz Naskh
    # - groups[96..98] map to catalog #97..#99
    entries = {}
    for number in range(1, 100):
        if number <= 70:
            g_idx = number - 1
        elif number <= 95:
            g_idx = number  # shifted +1 past duplicate groups[70]
        elif number == 96:
            entries[str(number)] = {
                "fallback": "naskh",
                "note": "Al-Baaqi (#96) is omitted from Allah_names_1.svg (which duplicates #70 Al-Muqtadir).",
                "verified": True,
            }
            continue
        else:
            g_idx = number - 1
        markup, _ = groups[g_idx]
        digest = hashlib.sha256(markup.encode()).hexdigest()[:16]
        entries[str(number)] = {
            "groupIndex": g_idx,
            "sha256": digest,
            "verified": True,
        }
    return {
        "source": "resources/calligraphy/Allah_names_1.svg",
        "license": "CC0 1.0 Universal (Wikimedia Commons: File:Allah_names_1.svg by Aklar1)",
        "entries": entries,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--init-mapping", action="store_true", help="Write initial mapping.json")
    parser.add_argument("--verify", action="store_true", help="Fail if invariants fail")
    args = parser.parse_args()

    groups = load_groups()
    if args.init_mapping or not MAPPING_PATH.exists():
        mapping = build_initial_mapping(groups)
        MAPPING_PATH.write_text(json.dumps(mapping, indent=2) + "\n")
        print(f"Wrote {MAPPING_PATH}")
    else:
        mapping = json.loads(MAPPING_PATH.read_text())

    entries = mapping["entries"]
    seen_hashes: dict[str, int] = {}
    output: dict[str, dict] = {}
    errors: list[str] = []

    for number in range(1, 100):
        key = str(number)
        if key not in entries:
            errors.append(f"Missing mapping entry for #{number}")
            continue
        entry = entries[key]
        if entry.get("fallback") == "naskh":
            continue
        g_idx = entry["groupIndex"]
        markup, (min_x, min_y, max_x, max_y) = groups[g_idx]
        digest = hashlib.sha256(markup.encode()).hexdigest()[:16]
        if digest != entry.get("sha256"):
            errors.append(f"#{number} (group {g_idx}): sha256 mismatch ({digest} != {entry.get('sha256')})")
        if digest in seen_hashes:
            errors.append(f"Duplicate calligraphy path hash {digest} shared by #{seen_hashes[digest]} and #{number}")
        seen_hashes[digest] = number

        w = round(max_x - min_x, 1)
        h = round(max_y - min_y, 1)
        if w <= 10 or h <= 10:
            errors.append(f"#{number} (group {g_idx}): degenerate bounds {w}x{h}")
        output[key] = {
            "x": round(min_x, 1),
            "y": round(min_y, 1),
            "w": w,
            "h": h,
            "svg": markup,
        }

    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        sys.exit(1)

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(output, separators=(",", ":"))
    OUT_JSON.write_text(raw + "\n")
    print(f"Extracted {len(output)} verified unique calligraphy paths ({len(raw):,} bytes) -> {OUT_JSON}")


if __name__ == "__main__":
    main()
