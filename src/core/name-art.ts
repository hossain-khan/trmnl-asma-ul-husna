import hbjs, { type HbInstance } from "harfbuzzjs/hbjs.js";
import medallions from "../../assets/generated/medallions.json";
import { NAMES, PATTERNS, nameArtworkPath, type ArtSize, type Pattern } from "./data.js";

type Style = Pattern | "lettering";
type Bounds = { left: number; right: number; top: number; bottom: number };

export async function createNameRenderer(wasm: WebAssembly.Module, fontBytes: ArrayBuffer | Uint8Array) {
  const hb: HbInstance = hbjs(await WebAssembly.instantiate(wasm));
  const blob = hb.createBlob(fontBytes);
  const face = hb.createFace(blob, 0);
  const font = hb.createFont(face);
  font.setScale(face.upem, face.upem);
  const outlines = new Map<number, { path: string; bounds: Bounds } | null>();

  function shape(text: string) {
    const buffer = hb.createBuffer();
    const bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    let x = 0;
    let y = 0;
    const paths: string[] = [];
    try {
      buffer.addText(text);
      buffer.setDirection("rtl");
      buffer.setScript("Arab");
      buffer.setLanguage("ar");
      hb.shape(font, buffer);
      for (const glyph of buffer.json()) {
        if (!glyph.g) throw new Error("Missing glyph in name artwork");
        if (!outlines.has(glyph.g)) {
          const path = font.glyphToPath(glyph.g);
          // HarfBuzz emits absolute coordinate pairs. Including Bézier control
          // points gives a conservative bound that won't clip vowel marks.
          const coords = (path.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
          const xs = coords.filter((_, i) => i % 2 === 0);
          const ys = coords.filter((_, i) => i % 2 === 1);
          outlines.set(glyph.g, coords.length ? {
            path,
            bounds: { left: Math.min(...xs), right: Math.max(...xs), top: -Math.max(...ys), bottom: -Math.min(...ys) },
          } : null);
        }
        const outline = outlines.get(glyph.g);
        if (outline) {
          const tx = x + glyph.dx;
          const ty = -(y + glyph.dy);
          const b = outline.bounds;
          bounds.left = Math.min(bounds.left, tx + b.left);
          bounds.right = Math.max(bounds.right, tx + b.right);
          bounds.top = Math.min(bounds.top, ty + b.top);
          bounds.bottom = Math.max(bounds.bottom, ty + b.bottom);
          paths.push(`<path d="${outline.path}" transform="translate(${tx} ${ty}) scale(1 -1)"/>`);
        }
        x += glyph.ax;
        y += glyph.ay;
      }
    } finally {
      buffer.destroy();
    }
    if (!paths.length) throw new Error("Empty name artwork");
    return {
      width: bounds.right - bounds.left,
      height: bounds.bottom - bounds.top,
      art: `<g transform="translate(${-bounds.left} ${-bounds.top})">${paths.join("")}</g>`,
    };
  }

  return (arabic: string, style: Style, size: ArtSize) => {
    let { width, height, art } = shape(arabic);
    const words = arabic.trim().split(/\s+/);
    const stacked = size === "compact" && words.length === 2 && width / height >= 3;
    if (stacked) {
      const first = shape(words[0]!);
      const second = shape(words[1]!);
      const gap = Math.round(Math.max(first.height, second.height) * 0.14);
      width = Math.max(first.width, second.width);
      height = first.height + gap + second.height;
      art = `<g transform="translate(${(width - first.width) / 2} 0)">${first.art}</g>`
        + `<g transform="translate(${(width - second.width) / 2} ${first.height + gap})">${second.art}</g>`;
    }

    if (style === "lettering") {
      const pad = Math.ceil(Math.max(width, height) * 0.012);
      return svg(width + 2 * pad, height + 2 * pad, `<g transform="translate(${pad} ${pad})">${art}</g>`);
    }

    const [limitWidth, limitHeight] = stacked ? [440, 330] : size === "compact" ? [525, 265] : [510, 269];
    const scale = Math.min(limitWidth / width, limitHeight / height);
    const x = (960 - width * scale) / 2;
    const y = (960 - height * scale) / 2;
    return svg(960, 960, medallions[style][size]
      + `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`);
  };
}

function svg(width: number, height: number, content: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`;
}

export type NameRenderer = Awaited<ReturnType<typeof createNameRenderer>>;
type ArtworkCache = Pick<Cache, "match" | "put">;

export async function serveNameArtwork(
  request: Request,
  getRenderer: () => Promise<NameRenderer>,
  cache?: ArtworkCache,
  waitUntil?: (task: Promise<unknown>) => void,
): Promise<Response> {
  const url = new URL(request.url);
  const match = /^\/art\/(lettering|zellij|girih|rosette)\/([1-9][0-9]?)-(regular|compact)\.svg$/.exec(url.pathname);
  const entry = match && NAMES[Number(match[2]) - 1];
  const style = match && (match[1] === "lettering" ? "lettering" : PATTERNS.find(({ id }) => id === match[1])?.id);
  if (!match || !entry || !style) return new Response("Artwork not found", { status: 404 });

  const size = match[3] === "compact" ? "compact" : "regular";
  const canonical = new URL(nameArtworkPath(entry.number, style, size), url.origin);
  const versioned = url.searchParams.get("v") === canonical.searchParams.get("v");
  const key = new Request(canonical);
  let response = await cache?.match(key).catch(() => undefined);
  if (!response) {
    const render = await getRenderer();
    response = new Response(render(entry.arabic, style, size), { headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=2592000, immutable",
      "X-Content-Type-Options": "nosniff",
    } });
    if (cache && waitUntil) waitUntil(cache.put(key, response.clone()).catch(() => undefined));
  }
  const headers = new Headers(response.headers);
  // TRMNL loads this public image as a CSS mask from a different origin.
  headers.set("Access-Control-Allow-Origin", "*");
  if (!versioned) headers.set("Cache-Control", "public, max-age=300");
  return new Response(request.method === "HEAD" ? null : response.body, { headers });
}
