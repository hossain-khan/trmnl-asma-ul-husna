import { borderPath, BORDER_VERSION, FRAME_VIEWS, PATTERNS, type Pattern } from "./data.js";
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

/** A pointed arch with a patterned spandrel and a transparent reading area. */
export function renderMihrab(pattern: Pattern, width: number, height: number) {
  const unit = Math.min(width, height) / 400;
  const w = width / unit;
  const h = height / unit;
  const center = w / 2;
  const top = 8;
  const side = 19;
  const shoulder = 148;
  const leftWing = `C${side} 116 ${side + 15} 96 ${side + 43} 91
    V73 H${side + 63} C${side + 74} 40 ${center - 67} 43 ${center} 19`;
  const rightWing = `C${center + 67} 43 ${w - side - 74} 40 ${w - side - 63} 73
    H${w - side - 43} V91 C${w - side - 15} 96 ${w - side} 116 ${w - side} ${shoulder}`;
  const arch = `M${side} ${shoulder} ${leftWing} ${rightWing}`;
  const { corner, edge, pitch } = motifs(pattern, false);
  const spandrelMotif = pattern === "girih"
    ? '<path d="M16 5 26 11V21L16 27 6 21V11Z M16 10 22 16 16 22 10 16Z"/>'
    : corner;
  const tile = pattern === "girih" ? pitch + 4 : 43;
  const ornament = `<defs>
    <clipPath id="spandrel"><path d="${arch} V${top} H${side}Z"/></clipPath>
    <pattern id="motif" x="${(center - tile / 2).toFixed(2)}" y="${top}" width="${tile}" height="52" patternUnits="userSpaceOnUse">
      <g stroke-width="1.35">
        <g transform="translate(${(tile - 32) / 2} -1)">${spandrelMotif}</g>
        <g transform="translate(${tile / 2} 23) scale(.72) translate(0 7)">${edge}</g>
      </g>
    </pattern>
  </defs>
  <rect x="${side}" y="${top}" width="${w - 2 * side}" height="${shoulder - top}"
    fill="url(#motif)" stroke="none" clip-path="url(#spandrel)"/>
  <rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="8" stroke-width="1.5"/>
  <path d="${arch} V${h - 18} H${side}Z" stroke-width="2.25"/>`;
  return svg(width, height, `<g transform="scale(${unit})" fill="none" stroke="black" stroke-linejoin="round" stroke-linecap="round">${ornament}</g>`);
}

export function displayBorder(pattern: Pattern, profile: keyof typeof BORDER_SIZES, orientation: Orientation, view: View, shape: "rectangular" | "mihrab" = "rectangular") {
  const [width, height] = BORDER_SIZES[profile][orientation][FRAME_VIEWS.indexOf(view)]!;
  if (shape === "mihrab" && view === "full") return renderMihrab(pattern, width, height);
  return renderBorder(pattern, width, height, view === "half_horizontal" || view === "quadrant");
}

export function serveBorderArtwork(
  request: Request,
  cache?: ArtworkCache,
  waitUntil?: (task: Promise<unknown>) => void,
): Promise<Response> | Response {
  const url = new URL(request.url);
  const match = /^\/art\/borders\/(zellij|girih|rosette)\/(mihrab-)?(?:(og|x|frame)-(landscape|portrait)-(full|half_horizontal|half_vertical|quadrant)|preview-(\d{2,4})x(\d{2,4}))\.svg$/.exec(url.pathname);
  const pattern = PATTERNS.find(({ id }) => id === match?.[1])?.id;
  if (!match || !pattern) return new Response("Artwork not found", { status: 404 });

  const shape = match[2] ? "mihrab" : "rectangular";
  if (match[6]) {
    const width = Number(match[6]);
    const height = Number(match[7]);
    if ([width, height].some((size) => size < 64 || size > 1024 || size % 16 !== 0)) {
      return new Response("Unsupported preview dimensions", { status: 400 });
    }
    const canonical = new URL(`/art/borders/${pattern}/${match[2] ?? ""}preview-${width}x${height}.svg?v=${BORDER_VERSION}`, url.origin);
    return serveSvg(request, canonical, () => shape === "mihrab" ? renderMihrab(pattern, width, height) : renderBorder(pattern, width, height, Math.min(width, height) < 240), cache, waitUntil);
  }

  const profile = match[3] as keyof typeof BORDER_SIZES;
  const orientation = match[4] as Orientation;
  const view = match[5] as View;
  if (shape === "mihrab" && view !== "full") return new Response("Artwork not found", { status: 404 });
  const canonical = new URL(borderPath(pattern, profile, orientation, view, shape), url.origin);
  return serveSvg(request, canonical, () => displayBorder(pattern, profile, orientation, view, shape), cache, waitUntil);
}
