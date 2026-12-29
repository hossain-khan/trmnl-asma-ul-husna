#!/usr/bin/env python3
"""Build transparent e-paper medallions using Pillow and HarfBuzz's hb-view."""
import hashlib
from io import BytesIO
import json
from math import cos, pi, sin
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "resources/names-data/ummah-99-names.json"
CORRECTIONS = CATALOG.with_name("reviewed-corrections.json")
FONT = ROOT / "assets/fonts/Amiri-Bold.ttf"
OUTPUT = ROOT / "assets/public/art"
CANVAS = 960
CENTER = CANVAS / 2


def point(radius, angle, center=(CENTER, CENTER)):
    return center[0] + radius * cos(angle), center[1] + radius * sin(angle)


def star(points, outer, inner, phase=-pi / 2, center=(CENTER, CENTER)):
    return [
        point(outer if index % 2 == 0 else inner, phase + index * pi / points, center)
        for index in range(points * 2)
    ]


def outline(draw, points, width, ink=255):
    draw.line([*points, points[0]], fill=ink, width=width, joint="curve")


def circle(draw, radius, width):
    draw.ellipse((CENTER-radius, CENTER-radius, CENTER+radius, CENTER+radius),
                 outline=255, width=width)


def zellij(draw, compact):
    outline(draw, star(8, 446, 378), 12)
    outline(draw, star(8, 410, 346), 7 if not compact else 11)
    outline(draw, star(8, 295, 278), 7 if not compact else 10)
    for index in range(8):
        angle = -pi / 2 + index * pi / 4
        center = point(353, angle)
        outline(draw, star(4, 45, 27, angle, center), 9)
        if not compact:
            draw.polygon(star(4, 18, 12, angle, center), fill=255)
            for direction in (-1, 1):
                diamond = point(331, angle + direction * pi / 16)
                draw.polygon(star(4, 17, 8, angle, diamond), fill=255)


def girih(draw, compact):
    outline(draw, star(10, 445, 395), 11)
    outline(draw, star(10, 320, 278), 10)
    for index in range(10):
        angle = -pi / 2 + index * pi / 5
        ribbon = [point(r, angle + d * pi / 10) for r, d in [
            (322, -1), (396, 0), (322, 1), (369, 1.6), (435, 0), (369, -1.6),
        ]]
        outline(draw, ribbon, 10 if compact else 12)
        if not compact:
            for direction in (-1, 1):
                crossing = point(369, angle + direction * pi / 10)
                draw.polygon(star(4, 18, 9, angle, crossing), fill=255)


def rosette(draw, compact):
    circle(draw, 445, 9)
    outline(draw, star(12, 426, 326), 12)
    outline(draw, star(12, 382, 294), 9)
    if not compact:
        circle(draw, 271, 6)
    for index in range(12):
        angle = -pi / 2 + index * pi / 6
        petal = [point(302, angle), point(353, angle-.053), point(399, angle),
                 point(353, angle+.053)]
        draw.polygon(petal, fill=255)
        if not compact:
            bead = point(410, angle + pi / 12)
            draw.polygon(star(4, 12, 9, angle, bead), fill=255)


PATTERNS = {"zellij": zellij, "girih": girih, "rosette": rosette}


def arabic_mask(text):
    args = ["--direction=rtl", "--script=Arab", "--language=ar", "--shapers=ot"]
    shaped = subprocess.check_output(["hb-shape", str(FONT), *args, text], text=True)
    if ".notdef" in shaped:
        raise ValueError(f"Missing glyph in {text}")
    png = subprocess.check_output([
        "hb-view", str(FONT), *args, "--font-size=768", "--background=none",
        "--margin=20", "--output-format=png", text,
    ])
    mask = Image.open(BytesIO(png)).convert("RGBA").getchannel("A")
    bounds = mask.getbbox()
    if not bounds:
        raise ValueError(f"Empty Arabic text: {text}")
    return mask.crop(bounds)


def stacked_lettering(text, original):
    words = text.split()
    if len(words) != 2 or original.width / original.height < 3:
        return original
    first, second = (arabic_mask(word) for word in words)
    gap = round(max(first.height, second.height) * .14)
    width = max(first.width, second.width)
    result = Image.new("L", (width, first.height + gap + second.height))
    result.paste(first, ((width-first.width)//2, 0))
    result.paste(second, ((width-second.width)//2, first.height + gap))
    return result


def artwork(lettering, shape, compact, stacked=False):
    alpha = Image.new("L", (CANVAS, CANVAS))
    shape(ImageDraw.Draw(alpha), compact)
    width_limit, height_limit = (525, 265) if compact else (510, 269)
    if stacked:
        width_limit, height_limit = 440, 330
    scale = min(width_limit / lettering.width, height_limit / lettering.height)
    text = lettering.resize((round(lettering.width * scale), round(lettering.height * scale)),
                            Image.Resampling.LANCZOS)
    alpha.paste(text, ((CANVAS-text.width)//2, (CANVAS-text.height)//2))
    size = 384 if compact else 768
    alpha = alpha.resize((size, size), Image.Resampling.LANCZOS)
    output = alpha.point([round(value / 17) for value in range(256)]).convert("P")
    output.putpalette([0, 0, 0] * 16)
    output.info["transparency"] = bytes(range(0, 256, 17))
    return output


def write_icon():
    mask = Image.new("L", (CANVAS, CANVAS))
    draw = ImageDraw.Draw(mask)
    zellij(draw, True)
    draw.polygon(star(8, 184, 104), fill=255)
    draw.polygon(star(8, 96, 55), fill=0)
    icon = Image.new("RGB", (512, 512), "#f6f1e5")
    icon.paste("#24423c", (0, 0, 512, 512), mask.resize((512, 512), Image.Resampling.LANCZOS))
    icon.save(ROOT / "assets/icon.png", optimize=True)


def main():
    entries = json.loads(CATALOG.read_text())["data"]["names"]
    corrections = json.loads(CORRECTIONS.read_text())
    if [entry["number"] for entry in entries] != list(range(1, 100)):
        raise ValueError("Expected Ummah names 1 through 99")
    digest = hashlib.sha256()
    for entry in entries:
        number = entry["number"]
        display = {**entry, **corrections.get(str(number), {})}
        for field in ("arabic", "transliteration", "english", "meaning"):
            if not display[field].strip():
                raise ValueError(f"Missing {field} for name {number}")
        lettering = arabic_mask(display["arabic"])
        compact_lettering = stacked_lettering(display["arabic"], lettering)
        for pattern, draw in PATTERNS.items():
            folder = OUTPUT / pattern
            folder.mkdir(parents=True, exist_ok=True)
            for size in ("regular", "compact"):
                buffer = BytesIO()
                compact = size == "compact"
                mask = compact_lettering if compact else lettering
                artwork(mask, draw, compact, stacked=mask is not lettering).save(
                    buffer, format="PNG", bits=4, optimize=True,
                )
                png = buffer.getvalue()
                digest.update(png)
                (folder / f"{number}-{size}.png").write_bytes(png)
    write_icon()
    manifest = ROOT / "assets/generated/manifest.json"
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps({"revision": digest.hexdigest()[:16]}) + "\n")


if __name__ == "__main__":
    main()
