#!/usr/bin/env python3
"""Build reusable frame ornaments and the marketplace icon."""
import hashlib
from io import BytesIO
import json
from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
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

# Width and height inside the TRMNL layout, excluding its title bar.
FRAME_SIZES = {
    "og": {
        "landscape": ((780, 410), (780, 193), (385, 428), (385, 193)),
        "portrait": ((460, 730), (460, 353), (225, 748), (225, 353)),
    },
    "x": {
        "landscape": ((1836, 1278), (1836, 617), (909, 1310), (909, 617)),
        "portrait": ((1368, 1746), (1368, 851), (675, 1778), (675, 851)),
    },
    "frame": {
        "landscape": ((2540, 1370), (2540, 673), (1265, 1388), (1265, 673)),
        "portrait": ((1420, 2490), (1420, 1233), (705, 2508), (705, 1233)),
    },
}
FRAME_VIEWS = ("full", "half_horizontal", "half_vertical", "quadrant")


def indexed_mask(alpha):
    output = alpha.point([round(value / 17) for value in range(256)]).convert("P")
    output.putpalette([0, 0, 0] * 16)
    output.info["transparency"] = bytes(range(0, 256, 17))
    return output


def rectangular_border(pattern, dimensions, compact, corner_detail):
    scale = 1152 / max(dimensions)
    width, height = (round(length * scale) for length in dimensions)
    alpha = Image.new("L", (width, height))
    draw = ImageDraw.Draw(alpha)
    unit = min(width, height)
    ink = max(2, round(unit * .008))
    outer = max(3, round(unit * .009))
    rail = unit * (.045 if compact else .059)
    corner = unit * (.079 if compact else .122)

    draw.rectangle((outer, outer, width - outer - 1, height - outer - 1), outline=255, width=ink)
    draw.rectangle((rail, rail, width - rail - 1, height - rail - 1), outline=255, width=ink)

    for x, sx in ((rail, 1), (width - rail - 1, -1)):
        for y, sy in ((rail, 1), (height - rail - 1, -1)):
            def corner_path(points):
                return [(x + sx * corner * u, y + sy * corner * v) for u, v in points]

            # Clear the crossing of the inner rails before drawing the corner ornament.
            for axis in (((-.09, 0), (.79, 0)), ((0, -.09), (0, .79))):
                draw.line(corner_path(axis), fill=0, width=ink * 3)
            if pattern == "zellij":
                motif = ((.85, 0), (.64, .17), (.39, .17), (.39, .36), (.17, .36), (.17, .64), (0, .85))
            elif pattern == "girih":
                motif = ((.85, 0), (.57, .15), (.34, .40), (.50, .54), (.26, .68), (0, .85))
            else:
                motif = ((.85, 0), (.70, .09), (.57, .26), (.39, .32), (.32, .48), (.22, .67), (0, .85))
            draw.line(corner_path(motif), fill=255, width=ink, joint="curve")
            center = (x + sx * corner * .22, y + sy * corner * .22)
            points = {"zellij": 8, "girih": 5, "rosette": 12}[pattern]
            outline(draw, star(points, corner * .25, corner * .16, center=center), ink)
            if corner_detail:
                center = (x + sx * corner * .67, y + sy * corner * .67)
                draw.polygon(star(4, corner * .12, corner * .063, center=center), fill=255)

    if not compact:
        for x, y in ((rail/2, height/2), (width-rail/2, height/2)):
            draw.polygon(star(4, rail * .31, rail * .18, center=(x, y)), fill=255)
        for y in (rail/2, height-rail/2):
            center = (width/2, y)
            if pattern == "zellij":
                for offset in (-.85, 0, .85):
                    radius = rail * (.30 if offset == 0 else .17)
                    draw.polygon(star(4, radius, radius * .57, center=(center[0] + offset * rail, y)), fill=255)
            elif pattern == "girih":
                for offset in (-.20, .20):
                    outline(draw, star(4, rail * .37, rail * .20, center=(center[0] + offset * rail, y)), ink)
            else:
                outline(draw, star(12, rail * .38, rail * .23, center=center), ink)
                for offset in (-.76, .76):
                    draw.polygon(star(4, rail * .16, rail * .08, center=(center[0] + offset * rail, y)), fill=255)
    return indexed_mask(alpha)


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

    def save(image, path):
        path.parent.mkdir(parents=True, exist_ok=True)
        with BytesIO() as buffer:
            image.save(buffer, format="PNG", bits=4, optimize=True)
            png = buffer.getvalue()
        path.write_bytes(png)
        digest.update(png)

    for pattern in PATTERNS:
        for profile, orientations in FRAME_SIZES.items():
            for orientation, dimensions in orientations.items():
                for view, size in zip(FRAME_VIEWS, dimensions):
                    border = rectangular_border(
                        pattern, size, compact=view in ("half_horizontal", "quadrant"), corner_detail=view == "full",
                    )
                    save(border, OUTPUT / "borders" / pattern / f"{profile}-{orientation}-{view}.png")
    write_icon()
    manifest = ROOT / "assets/generated/manifest.json"
    manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text(json.dumps({"revision": digest.hexdigest()[:16]}) + "\n")


if __name__ == "__main__":
    main()
