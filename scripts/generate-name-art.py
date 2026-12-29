#!/usr/bin/env python3
"""Build reusable frame ornaments and the marketplace icon."""
import hashlib
import json
from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
FONT = ROOT / "assets/fonts/Amiri-Bold.ttf"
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

class SvgMedallion:
    """Record the same ornament geometry as SVG elements on a 960-unit canvas."""

    def __init__(self):
        self.elements = []

    @staticmethod
    def points(points):
        return " ".join(f"{x:.2f},{y:.2f}" for x, y in points)

    def line(self, points, fill, width, joint):
        self.elements.append(
            f'<polyline points="{self.points(points)}" fill="none" '
            f'stroke="black" stroke-width="{width}" stroke-linejoin="round"/>'
        )

    def polygon(self, points, fill):
        self.elements.append(f'<polygon points="{self.points(points)}"/>')

    def ellipse(self, bounds, outline, width):
        radius = (bounds[2] - bounds[0]) / 2
        self.elements.append(
            f'<circle cx="{CENTER}" cy="{CENTER}" r="{radius}" '
            f'fill="none" stroke="black" stroke-width="{width}"/>'
        )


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
    digest = hashlib.sha256(FONT.read_bytes())
    medallions = {}
    for pattern, draw in PATTERNS.items():
        medallions[pattern] = {}
        for size in ("regular", "compact"):
            svg = SvgMedallion()
            draw(svg, size == "compact")
            medallions[pattern][size] = "".join(svg.elements)
    generated = ROOT / "assets/generated"
    generated.mkdir(parents=True, exist_ok=True)
    ornaments = json.dumps(medallions, indent=2) + "\n"
    (generated / "medallions.json").write_text(ornaments)
    digest.update(ornaments.encode())

    write_icon()
    manifest = ROOT / "assets/generated/manifest.json"
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps({"revision": digest.hexdigest()[:16]}) + "\n")


if __name__ == "__main__":
    main()
