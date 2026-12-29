import {
  borderPath,
  BORDER_VERSION,
  FRAME_VIEWS,
  MIHRAB_STYLES,
  mihrabPath,
  PATTERNS,
  type MihrabStyle,
  type Pattern,
} from "./data.js";
import { serveSvg, svg, type ArtworkCache } from "./svg-art.js";

type View = (typeof FRAME_VIEWS)[number];
type Orientation = "landscape" | "portrait";
type Dimensions = readonly [width: number, height: number];

// Interior layout bounds from the TRMNL Framework, excluding the title bar.
export const BORDER_SIZES = {
  og: {
    landscape: [[780, 410], [780, 193], [385, 428], [385, 193]],
    portrait: [[460, 730], [460, 353], [225, 748], [225, 353]],
  },
  x: {
    landscape: [[1836, 1278], [1836, 617], [909, 1310], [909, 617]],
    portrait: [[1368, 1746], [1368, 851], [675, 1778], [675, 851]],
  },
  frame: {
    landscape: [[2540, 1370], [2540, 673], [1265, 1388], [1265, 673]],
    portrait: [[1420, 2490], [1420, 1233], [705, 2508], [705, 1233]],
  },
} as const satisfies Record<string, Record<Orientation, readonly Dimensions[]>>;

function star(cx: number, cy: number, points: number, outer: number, inner: number) {
  return Array.from({ length: points * 2 }, (_, index) => {
    const angle = index * Math.PI / points - Math.PI / 2;
    const radius = index % 2 === 0 ? outer : inner;
    return `${(cx + Math.cos(angle) * radius).toFixed(2)},${(cy + Math.sin(angle) * radius).toFixed(2)}`;
  }).join(" ");
}

function motifs(pattern: Pattern, compact: boolean) {
  // Each unit has a 32-unit square corner and an edge tile centered on y=16.
  switch (pattern) {
    case "zellij":
      return {
        corner: `<polygon points="${star(16, 16, 8, 11, 7.5)}"/><path d="M16 12 20 16 16 20 12 16Z"/>`,
        edge: `<polygon points="${star(0, 16, 8, 8, 5.7)}"/><path d="M-18 16 -13 11 -8 16 -13 21Z M8 16 13 11 18 16 13 21Z"/>`,
        pitch: 37,
      };
    case "girih":
      return {
        corner: '<path d="M5 22V5H22 M10 26V10H26 M14 19 19 14 25 20 20 25Z"/>',
        // Break the lower strand at crossings to keep the weave visible in monochrome.
        edge: '<path d="M-23 11H-14L-7 21H7L14 11H23 M-23 21H-14L-11 17 M-6 11H6 M11 17L14 21H23"/><path d="M-3 16 0 13 3 16 0 19Z" fill="black" stroke="none"/>',
        pitch: 48,
      };
    case "rosette":
      return {
        corner: `<polygon points="${star(16, 16, compact ? 8 : 12, 11, 8)}"/><circle cx="16" cy="16" r="4"/>`,
        edge: `<polygon points="${star(0, 16, compact ? 6 : 8, 7, 5)}"/><path d="M-15 16H-11 M11 16H15"/>`,
        pitch: 34,
      };
    case "strapwork":
      return {
        corner: '<path d="M6 16 16 6 26 16 16 26Z M11 16 16 11 21 16 16 21Z M6 6H12 M6 6V12 M26 26H20 M26 26V20"/>',
        edge: '<path d="M-20 12 -10 20 0 12 10 20 20 12 M-20 20 -10 12 0 20 10 12 20 20"/>',
        pitch: 40,
      };
  }
}

export function renderBorder(pattern: Pattern, width: number, height: number, compact: boolean) {
  const short = Math.min(width, height);
  const scale = short * (compact ? 0.062 : 0.073) / 32;
  const w = width / scale;
  const h = height / scale;
  const { corner, edge, pitch } = motifs(pattern, compact);

  function run(length: number, transform: string) {
    const span = length - 64;
    const repeats = Math.floor(span / pitch);
    const spacing = span / Math.max(1, repeats);
    const tiles = Array.from({ length: repeats }, (_, index) =>
      `<use href="#edge" x="${(32 + spacing * (index + 0.5)).toFixed(2)}"/>`).join("");
    return `<g transform="${transform}">${tiles}</g>`;
  }

  const ornament = `<defs><g id="corner">${corner}</g><g id="edge">${edge}</g></defs>`
    + `<rect x="2" y="2" width="${w - 4}" height="${h - 4}"/>`
    + `<rect x="30" y="30" width="${w - 60}" height="${h - 60}"/>`
    + `<use href="#corner"/><use href="#corner" transform="translate(${w} 0) scale(-1 1)"/>`
    + `<use href="#corner" transform="translate(0 ${h}) scale(1 -1)"/>`
    + `<use href="#corner" transform="translate(${w} ${h}) rotate(180)"/>`
    + run(w, "translate(0 0)")
    + run(w, `translate(0 ${h}) scale(1 -1)`)
    + run(h, "matrix(0 1 1 0 0 0)")
    + run(h, `translate(${w} 0) rotate(90)`);
  return svg(width, height, `<g transform="scale(${scale})" fill="none" stroke="black" stroke-width="${compact ? 3 : 2.4}" stroke-linejoin="round" stroke-linecap="round">${ornament}</g>`);
}

function mihrabCornerCurve(style: MihrabStyle, ox: number, oy: number, sx: number, sy: number): string {
  const x = (t: number) => (ox + sx * t).toFixed(2);
  const y = (t: number) => (oy + sy * t).toFixed(2);
  switch (style) {
    case "arabesque":
      // Stepped & scalloped ogee-cusped arch (Variation 1)
      return `M${x(1)} ${y(0)}`
        + ` Q${x(0.86)} ${y(0.22)} ${x(0.64)} ${y(0.24)}`
        + ` V${y(0.38)} H${x(0.44)}`
        + ` Q${x(0.40)} ${y(0.66)} ${x(0.14)} ${y(0.72)}`
        + ` V${y(0.86)} Q${x(0.04)} ${y(0.90)} ${x(0)} ${y(1)}`;
    case "minimalist":
      // Architectural stepped chamfered diagonal arch (Variation 2)
      return `M${x(1)} ${y(0)}`
        + ` L${x(0.78)} ${y(0.20)} H${x(0.56)}`
        + ` L${x(0.22)} ${y(0.58)} V${y(0.78)}`
        + ` L${x(0)} ${y(1)}`;
    case "celestial":
      // Sweeping curved pointed arch with shoulder cusp (Variation 3)
      return `M${x(1)} ${y(0)}`
        + ` C${x(0.76)} ${y(0.12)} ${x(0.56)} ${y(0.26)} ${x(0.44)} ${y(0.46)}`
        + ` C${x(0.26)} ${y(0.54)} ${x(0.10)} ${y(0.72)} ${x(0)} ${y(1)}`;
    case "zellige":
      // Moroccan polylobed multi-cusped arch (Variation 4)
      return `M${x(1)} ${y(0)}`
        + ` Q${x(0.90)} ${y(0.24)} ${x(0.68)} ${y(0.22)}`
        + ` Q${x(0.64)} ${y(0.48)} ${x(0.40)} ${y(0.48)}`
        + ` Q${x(0.36)} ${y(0.74)} ${x(0.14)} ${y(0.74)}`
        + ` Q${x(0.10)} ${y(0.92)} ${x(0)} ${y(1)}`;
  }
}

function mihrabLattice(style: MihrabStyle): { size: number; content: string; strokeWidth: number } {
  switch (style) {
    case "arabesque": {
      const s = 44;
      const h = s / 2;
      return {
        size: s,
        strokeWidth: 1.25,
        content: `<polygon points="${star(h, h, 8, 16, 10.5)}"/>`
          + `<path d="M0 ${h} ${h * 0.5} ${h * 0.5} ${h} 0 ${h * 1.5} ${h * 0.5} ${s} ${h} ${h * 1.5} ${h * 1.5} ${h} ${s} ${h * 0.5} ${h * 1.5}Z"/>`
          + `<path d="M${h} ${h - 7} ${h + 7} ${h} ${h} ${h + 7} ${h - 7} ${h}Z"/>`
          + `<polygon points="${star(0, 0, 8, 12, 8)}"/><polygon points="${star(s, 0, 8, 12, 8)}"/>`
          + `<polygon points="${star(0, s, 8, 12, 8)}"/><polygon points="${star(s, s, 8, 12, 8)}"/>`,
      };
    }
    case "minimalist": {
      const s = 48;
      const h = s / 2;
      return {
        size: s,
        strokeWidth: 1.15,
        content: `<path d="M0 0 ${s} ${s} M${s} 0 0 ${s} M${h} 0 ${s} ${h} ${h} ${s} 0 ${h}Z"/>`
          + `<polygon points="${star(h, h, 8, 17, 7.5)}"/>`
          + `<rect x="${h - 8}" y="${h - 8}" width="16" height="16"/>`,
      };
    }
    case "celestial": {
      const s = 52;
      const h = s / 2;
      return {
        size: s,
        strokeWidth: 1.2,
        content: `<polygon points="${star(h, h, 12, 20, 11)}"/>`
          + `<circle cx="${h}" cy="${h}" r="5.5"/>`
          + `<path d="M${h} 0V6 M${h} ${s - 6}V${s} M0 ${h}H6 M${s - 6} ${h}H${s}"/>`
          + `<path d="M0 0 11 11 M${s} 0 ${s - 11} 11 M0 ${s} 11 ${s - 11} M${s} ${s} ${s - 11} ${s - 11}"/>`
          + `<polygon points="${star(0, 0, 8, 13, 7)}"/><polygon points="${star(s, 0, 8, 13, 7)}"/>`
          + `<polygon points="${star(0, s, 8, 13, 7)}"/><polygon points="${star(s, s, 8, 13, 7)}"/>`,
      };
    }
    case "zellige": {
      const s = 46;
      const h = s / 2;
      return {
        size: s,
        strokeWidth: 1.25,
        content: `<polygon points="${star(h, h, 8, 18, 11.5)}"/>`
          + `<polygon points="${star(h, h, 8, 5.2, 3.2)}" fill="black" stroke="none"/>`
          + `<path d="M${h} 0 ${h + 5} 5 ${h} 10 ${h - 5} 5Z M${h} ${s - 10} ${h + 5} ${s - 5} ${h} ${s} ${h - 5} ${s - 5}Z"/>`
          + `<path d="M0 ${h} 5 ${h - 5} 10 ${h} 5 ${h + 5}Z M${s - 10} ${h} ${s - 5} ${h - 5} ${s} ${h} ${s - 5} ${h + 5}Z"/>`
          + `<polygon points="${star(0, 0, 8, 12, 7.5)}"/><polygon points="${star(s, 0, 8, 12, 7.5)}"/>`
          + `<polygon points="${star(0, s, 8, 12, 7.5)}"/><polygon points="${star(s, s, 8, 12, 7.5)}"/>`,
      };
    }
  }
}

/** An open-top architectural Mihrab frame with mirror-symmetric geometric corner spandrels. */
export function renderMihrab(style: MihrabStyle, width: number, height: number) {
  const unit = Math.min(width, height) / 400;
  const w = width / unit;
  const h = height / unit;
  const pad = 8;
  const portrait = h >= w;
  const cw = portrait ? Math.min(w * 0.35, 140) : Math.min(w * 0.25, 192);
  const ch = portrait ? Math.min(h * 0.25, 165) : Math.min(h * 0.48, 192);
  const outerCorner = mihrabCornerCurve(style, pad, pad, cw, ch);
  const innerCorner = mihrabCornerCurve(style, pad + 6, pad + 6, cw + 5, ch + 5);
  const { size, content, strokeWidth } = mihrabLattice(style);
  const innerPad = pad + 6;
  const ornament = `<defs>
    <clipPath id="spandrel"><path d="${outerCorner} V${pad + 10} Q${pad} ${pad} ${pad + 10} ${pad} H${(pad + cw).toFixed(2)}Z"/></clipPath>
    <pattern id="lattice" x="${pad}" y="${pad}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">
      <g stroke-width="${strokeWidth}">${content}</g>
    </pattern>
    <g id="corner-spandrel">
      <rect x="${pad}" y="${pad}" width="${cw.toFixed(2)}" height="${ch.toFixed(2)}" fill="url(#lattice)" stroke="none" clip-path="url(#spandrel)"/>
      <path d="${outerCorner}" stroke-width="2.25"/>
      <path d="${innerCorner}" stroke-width="1.15"/>
    </g>
  </defs>
  <rect x="${pad}" y="${pad}" width="${(w - 2 * pad).toFixed(2)}" height="${(h - 2 * pad).toFixed(2)}" rx="10" stroke-width="2"/>
  <path d="M${(innerPad + cw + 5).toFixed(2)} ${innerPad} H${(w - innerPad - cw - 5).toFixed(2)}" stroke-width="1.15"/>
  <path d="M${innerPad} ${(innerPad + ch + 5).toFixed(2)} V${(h - innerPad).toFixed(2)} H${(w - innerPad).toFixed(2)} V${(innerPad + ch + 5).toFixed(2)}" stroke-width="1.15"/>
  <use href="#corner-spandrel"/>
  <use href="#corner-spandrel" transform="translate(${w.toFixed(2)} 0) scale(-1 1)"/>`;
  return svg(width, height, `<g transform="scale(${unit})" fill="none" stroke="black" stroke-linejoin="round" stroke-linecap="round">${ornament}</g>`);
}

export function displayBorder(pattern: Pattern, profile: keyof typeof BORDER_SIZES, orientation: Orientation, view: View) {
  const [width, height] = BORDER_SIZES[profile][orientation][FRAME_VIEWS.indexOf(view)]!;
  return renderBorder(pattern, width, height, view === "half_horizontal" || view === "quadrant");
}

export function displayMihrab(style: MihrabStyle, profile: keyof typeof BORDER_SIZES, orientation: Orientation) {
  const [width, height] = BORDER_SIZES[profile][orientation][0]!;
  return renderMihrab(style, width, height);
}

export function serveBorderArtwork(
  request: Request,
  cache?: ArtworkCache,
  waitUntil?: (task: Promise<unknown>) => void,
): Promise<Response> | Response {
  const url = new URL(request.url);
  const mihrabMatch = /^\/art\/borders\/mihrab\/(arabesque|minimalist|celestial|zellige)-(?:(og|x|frame)-(landscape|portrait)-full|preview-(\d{2,4})x(\d{2,4}))\.svg$/.exec(url.pathname);
  if (mihrabMatch) {
    const style = MIHRAB_STYLES.find(({ id }) => id === mihrabMatch[1])?.id;
    if (!style) return new Response("Artwork not found", { status: 404 });
    if (mihrabMatch[4]) {
      const width = Number(mihrabMatch[4]);
      const height = Number(mihrabMatch[5]);
      if ([width, height].some((size) => size < 64 || size > 1024 || size % 16 !== 0)) {
        return new Response("Unsupported preview dimensions", { status: 400 });
      }
      const canonical = new URL(`/art/borders/mihrab/${style}-preview-${width}x${height}.svg?v=${BORDER_VERSION}`, url.origin);
      return serveSvg(request, canonical, () => renderMihrab(style, width, height), cache, waitUntil);
    }
    const profile = mihrabMatch[2] as keyof typeof BORDER_SIZES;
    const orientation = mihrabMatch[3] as Orientation;
    const canonical = new URL(mihrabPath(style, profile, orientation), url.origin);
    return serveSvg(request, canonical, () => displayMihrab(style, profile, orientation), cache, waitUntil);
  }

  const match = /^\/art\/borders\/(zellij|girih|rosette|strapwork)\/(?:(og|x|frame)-(landscape|portrait)-(full|half_horizontal|half_vertical|quadrant)|preview-(\d{2,4})x(\d{2,4}))\.svg$/.exec(url.pathname);
  const pattern = PATTERNS.find(({ id }) => id === match?.[1])?.id;
  if (!match || !pattern) return new Response("Artwork not found", { status: 404 });

  if (match[5]) {
    const width = Number(match[5]);
    const height = Number(match[6]);
    if ([width, height].some((size) => size < 64 || size > 1024 || size % 16 !== 0)) {
      return new Response("Unsupported preview dimensions", { status: 400 });
    }
    const canonical = new URL(`/art/borders/${pattern}/preview-${width}x${height}.svg?v=${BORDER_VERSION}`, url.origin);
    return serveSvg(request, canonical, () => renderBorder(pattern, width, height, Math.min(width, height) < 240), cache, waitUntil);
  }

  const profile = match[2] as keyof typeof BORDER_SIZES;
  const orientation = match[3] as Orientation;
  const view = match[4] as View;
  const canonical = new URL(borderPath(pattern, profile, orientation, view), url.origin);
  return serveSvg(request, canonical, () => displayBorder(pattern, profile, orientation, view), cache, waitUntil);
}
