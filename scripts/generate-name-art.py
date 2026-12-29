#!/usr/bin/env python3
"""Build reusable Quranic-illumination SVG medallions and manifest revision."""
import hashlib
import json
from math import cos, pi, sin
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FONT = ROOT / "assets/fonts/Amiri-Bold.ttf"
CANVAS = 960
CENTER = CANVAS / 2


def pt(radius: float, angle: float, center=(CENTER, CENTER)) -> tuple[float, float]:
    return center[0] + radius * cos(angle), center[1] + radius * sin(angle)


def p_str(radius: float, angle: float, center=(CENTER, CENTER)) -> str:
    x, y = pt(radius, angle, center)
    return f"{x:.1f} {y:.1f}"


def star_pts(cx: float, cy: float, points: int, outer: float, inner: float, phase: float = -pi / 2) -> str:
    return " ".join(
        f"{cx + (outer if i % 2 == 0 else inner) * cos(phase + i * pi / points):.1f},"
        f"{cy + (outer if i % 2 == 0 else inner) * sin(phase + i * pi / points):.1f}"
        for i in range(points * 2)
    )


def rosette(compact: bool) -> str:
    """A. Quranic Shamsa — 16-lobed scalloped sunburst with teardrop petals and tîğ finials."""
    n = 16
    step = 2 * pi / n
    parts = [
        f'<circle cx="{CENTER}" cy="{CENTER}" r="268" stroke-width="{6.5 if compact else 5}"/>',
        f'<circle cx="{CENTER}" cy="{CENTER}" r="280" stroke-width="{11 if compact else 9}"/>',
    ]
    if not compact:
        parts.append(f'<circle cx="{CENTER}" cy="{CENTER}" r="294" stroke-width="3.5"/>')

    outer_wave = []
    inner_wave = []
    for i in range(n):
        a0 = -pi / 2 + i * step
        a_mid = a0 + step / 2
        a1 = a0 + step
        prefix = f"M{p_str(366, a0)}" if i == 0 else ""
        outer_wave.append(
            f"{prefix} C{p_str(406, a0 + step * 0.16)} {p_str(422, a_mid - step * 0.12)} {p_str(434, a_mid)}"
            f" C{p_str(422, a_mid + step * 0.12)} {p_str(406, a1 - step * 0.16)} {p_str(366, a1)}"
        )
        if not compact:
            iprefix = f"M{p_str(352, a0)}" if i == 0 else ""
            inner_wave.append(
                f"{iprefix} Q{p_str(398, a0 + step * 0.28)} {p_str(414, a_mid)}"
                f" Q{p_str(398, a1 - step * 0.28)} {p_str(352, a1)}"
            )
            parts.append(
                f'<path d="M{p_str(302, a_mid)} Q{p_str(348, a_mid - step * 0.22)} {p_str(394, a_mid)}'
                f' Q{p_str(348, a_mid + step * 0.22)} {p_str(302, a_mid)}Z" stroke-width="5"/>'
            )
            vx1, vy1 = pt(384, a0)
            vx2, vy2 = pt(406, a0)
            parts.append(f'<line x1="{vx1:.1f}" y1="{vy1:.1f}" x2="{vx2:.1f}" y2="{vy2:.1f}" stroke-width="3.5"/>')
            parts.append(f'<circle cx="{vx1:.1f}" cy="{vy1:.1f}" r="4" fill="black" stroke="none"/>')

        parts.append(
            f'<path d="M{p_str(320 if compact else 324, a_mid)}'
            f' Q{p_str(348, a_mid - step * (0.13 if compact else 0.10))} {p_str(378 if compact else 372, a_mid)}'
            f' Q{p_str(348, a_mid + step * (0.13 if compact else 0.10))} {p_str(320 if compact else 324, a_mid)}Z"'
            ' fill="black" stroke="none"/>'
        )
        r_start = 282 if compact else 294
        x1, y1 = pt(r_start, a0)
        x2, y2 = pt(366, a0)
        parts.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke-width="{6 if compact else 4.5}"/>')
        if not compact:
            bx, by = pt(314, a0)
            parts.append(f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="6" fill="black" stroke="none"/>')

        fx1, fy1 = pt(434, a_mid)
        fx2, fy2 = pt(462, a_mid)
        dx, dy = pt(471, a_mid)
        parts.append(f'<line x1="{fx1:.1f}" y1="{fy1:.1f}" x2="{fx2:.1f}" y2="{fy2:.1f}" stroke-width="{5.5 if compact else 4.5}"/>')
        parts.append(f'<circle cx="{dx:.1f}" cy="{dy:.1f}" r="{5.5 if compact else 4.5}" fill="black" stroke="none"/>')

    parts.append(f'<path d="{"".join(outer_wave)}Z" stroke-width="{11 if compact else 9}"/>')
    if inner_wave:
        parts.append(f'<path d="{"".join(inner_wave)}Z" stroke-width="4"/>')
    return f'<g fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round">{"".join(parts)}</g>'


def zellij(compact: bool) -> str:
    """B. Andalusian Rub el Hizb — interlocked double-band octagram with trefoil finials."""
    def sq(radius: float, rot: float) -> str:
        return " L".join(p_str(radius, rot + i * pi / 2) for i in range(4))

    mask_id = f"rub-el-hizb-{'c' if compact else 'r'}"
    mask_shapes = ['<rect x="0" y="0" width="960" height="960" fill="white" stroke="none"/>']
    mask_shapes.append(f'<circle cx="{CENTER}" cy="{CENTER}" r="286" fill="black" stroke="none"/>')

    outer_parts = []
    for i in range(8):
        a = -pi / 2 + i * pi / 4
        fx, fy = pt(468, a)
        outer_parts.append(
            f'<path d="M{p_str(426, a - 0.06)} Q{p_str(446, a - 0.08)} {p_str(456, a)}'
            f' Q{p_str(446, a + 0.08)} {p_str(426, a + 0.06)}" stroke-width="{6.5 if compact else 5}"/>'
        )
        outer_parts.append(f'<circle cx="{fx:.1f}" cy="{fy:.1f}" r="{6 if compact else 5}" fill="black" stroke="none"/>')
        outer_parts.append(
            f'<path d="M{p_str(344, a - 0.14)} Q{p_str(386, a)} {p_str(344, a + 0.14)}" stroke-width="{6 if compact else 4.5}"/>'
        )
        sx, sy = pt(372, a)
        if not compact:
            outer_parts.append(f'<polygon points="{star_pts(sx, sy, 8, 22, 11, a)}" stroke-width="4"/>')
        outer_parts.append(f'<circle cx="{sx:.1f}" cy="{sy:.1f}" r="{7 if compact else 5}" fill="black" stroke="none"/>')
        if not compact:
            vx, vy = pt(354, a + pi / 8)
            outer_parts.append(f'<circle cx="{vx:.1f}" cy="{vy:.1f}" r="5.5" fill="black" stroke="none"/>')

    for rot in (0.0, pi / 4):
        outer_parts.append(f'<path d="M{sq(430, rot)}Z" stroke-width="{12 if compact else 10}"/>')
        outer_parts.append(f'<path d="M{sq(406, rot)}Z" stroke-width="{6.5 if compact else 5}"/>')

    sanctuary = [
        f'<circle cx="{CENTER}" cy="{CENTER}" r="286" stroke-width="{10 if compact else 8}"/>',
        f'<circle cx="{CENTER}" cy="{CENTER}" r="272" stroke-width="{5.5 if compact else 4}"/>',
    ]
    if not compact:
        for i in range(24):
            bx, by = pt(279, i * 2 * pi / 24)
            sanctuary.append(f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="2.8" fill="black" stroke="none"/>')

    return (
        f'<defs><mask id="{mask_id}">{"".join(mask_shapes)}</mask></defs>'
        f'<g fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round">'
        f'<g mask="url(#{mask_id})">{"".join(outer_parts)}</g>'
        f'{"".join(sanctuary)}</g>'
    )


def girih(compact: bool) -> str:
    """C. Persian Girih Rosette — 10-fold illuminated decagonal strapwork medallion."""
    n = 10
    step = 2 * pi / n
    parts = []
    outer = []
    outer_inner = []
    for i in range(n):
        a0 = -pi / 2 + i * step
        a_mid = a0 + step / 2
        a1 = a0 + step
        prefix = f"M{p_str(388, a0)}" if i == 0 else ""
        outer.append(
            f"{prefix} C{p_str(418, a0 + step * 0.22)} {p_str(436, a_mid - step * 0.14)} {p_str(450, a_mid)}"
            f" C{p_str(436, a_mid + step * 0.14)} {p_str(418, a1 - step * 0.22)} {p_str(388, a1)}"
        )
        if not compact:
            iprefix = f"M{p_str(372, a0)}" if i == 0 else ""
            outer_inner.append(
                f"{iprefix} Q{p_str(418, a_mid - step * 0.20)} {p_str(432, a_mid)}"
                f" Q{p_str(418, a_mid + step * 0.20)} {p_str(372, a1)}"
            )
            parts.append(
                f'<path d="M{p_str(314, a_mid)} L{p_str(386, a0)} M{p_str(314, a_mid)} L{p_str(386, a1)}" stroke-width="4.5"/>'
            )
        parts.append(
            f'<path d="M{p_str(292, a0)} L{p_str(344, a0 + step * 0.25)} L{p_str(418, a_mid)}'
            f' L{p_str(344, a1 - step * 0.25)} L{p_str(292, a1)}" stroke-width="{8.5 if compact else 6.5}"/>'
        )
        parts.append(
            f'<path d="M{p_str(332, a_mid)} L{p_str(364, a_mid - step * 0.13)} L{p_str(398, a_mid)}'
            f' L{p_str(364, a_mid + step * 0.13)}Z" stroke-width="{6 if compact else 4.5}"/>'
        )
        dx, dy = pt(364, a_mid)
        parts.append(f'<circle cx="{dx:.1f}" cy="{dy:.1f}" r="{7.5 if compact else 6}" fill="black" stroke="none"/>')
        fx1, fy1 = pt(450, a_mid)
        fx2, fy2 = pt(470, a_mid)
        parts.append(f'<line x1="{fx1:.1f}" y1="{fy1:.1f}" x2="{fx2:.1f}" y2="{fy2:.1f}" stroke-width="{6 if compact else 4.5}"/>')

    parts.append(f'<path d="{"".join(outer)}Z" stroke-width="{11 if compact else 9}"/>')
    if outer_inner:
        parts.append(f'<path d="{"".join(outer_inner)}Z" stroke-width="4"/>')
    parts.append(f'<circle cx="{CENTER}" cy="{CENTER}" r="292" stroke-width="{10 if compact else 8}"/>')
    parts.append(f'<circle cx="{CENTER}" cy="{CENTER}" r="274" stroke-width="{6 if compact else 4.5}"/>')
    return f'<g fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round">{"".join(parts)}</g>'


def strapwork(compact: bool) -> str:
    """D. Interlaced 8-fold geometric strapwork knot medallion with circular sanctuary."""
    n = 8
    step = 2 * pi / n
    rw = 11.5 if compact else 10.5
    line_w = 7.5 if compact else 5.5
    band_w = rw * 2
    outer_w = band_w + line_w
    inner_w = band_w - line_w
    mask_id = f"strap-weave-{'c' if compact else 'r'}"

    inner_strands = []
    left_strands = []
    right_strands = []
    for i in range(n):
        a0 = -pi / 2 + i * step
        a_mid = a0 + step / 2
        a1 = a0 + step
        left_strands.append([
            pt(286, a0 + step * 0.12),
            pt(346, a0 + step * 0.30),
            pt(404, a_mid - step * 0.16),
            pt(444, a_mid + step * 0.04),
            pt(442, a1 - step * 0.18),
            pt(386, a1 - step * 0.04),
        ])
        right_strands.append([
            pt(286, a1 - step * 0.12),
            pt(346, a1 - step * 0.30),
            pt(404, a_mid + step * 0.16),
            pt(444, a_mid - step * 0.04),
            pt(442, a0 + step * 0.18),
            pt(386, a0 + step * 0.04),
        ])
        inner_strands.append([
            pt(386, a0 + step * 0.04),
            pt(346, a0 + step * 0.30),
            pt(306, a_mid),
            pt(346, a1 - step * 0.30),
            pt(386, a1 - step * 0.04),
        ])

    def to_d(points: list[tuple[float, float]]) -> str:
        return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in points)

    mask_shapes = []
    for points in (*inner_strands, *left_strands, *right_strands):
        d = to_d(points)
        mask_shapes.append(f'<path d="{d}" stroke="black" stroke-width="{outer_w + 4:.1f}"/>')
        mask_shapes.append(f'<path d="{d}" stroke="white" stroke-width="{outer_w:.1f}"/>')
        mask_shapes.append(f'<path d="{d}" stroke="black" stroke-width="{inner_w:.1f}"/>')

    mask_shapes.append(f'<circle cx="{CENTER}" cy="{CENTER}" r="286" fill="black" stroke="none"/>')
    mask_shapes.append(f'<circle cx="{CENTER}" cy="{CENTER}" r="284" fill="none" stroke="white" stroke-width="{10 if compact else 8}"/>')
    mask_shapes.append(f'<circle cx="{CENTER}" cy="{CENTER}" r="270" fill="none" stroke="white" stroke-width="{5.5 if compact else 4.5}"/>')

    return (
        f'<defs><mask id="{mask_id}"><g fill="none" stroke-linecap="square" stroke-linejoin="miter">'
        f'{"".join(mask_shapes)}</g></mask></defs>'
        f'<rect x="0" y="0" width="960" height="960" fill="black" mask="url(#{mask_id})"/>'
    )


PATTERNS = {
    "zellij": zellij,
    "girih": girih,
    "rosette": rosette,
    "strapwork": strapwork,
}


def main():
    digest = hashlib.sha256(FONT.read_bytes())
    medallions = {
        pattern: {
            "regular": build(False),
            "compact": build(True),
        }
        for pattern, build in PATTERNS.items()
    }
    generated = ROOT / "assets/generated"
    generated.mkdir(parents=True, exist_ok=True)
    ornaments = json.dumps(medallions, indent=2) + "\n"
    (generated / "medallions.json").write_text(ornaments)
    digest.update(ornaments.encode())

    manifest = generated / "manifest.json"
    manifest.write_text(json.dumps({"revision": digest.hexdigest()[:16]}) + "\n")
    print(f"Generated {len(medallions)} medallions (revision {digest.hexdigest()[:16]}).")


if __name__ == "__main__":
    main()
