import { describe, expect, it } from "vitest";
import { BORDER_SIZES, displayBorder, renderBorder, serveBorderArtwork } from "../../src/core/border-art.js";
import { borderPath, FRAME_VIEWS, MIHRAB_STYLES, mihrabPath, PATTERNS } from "../../src/core/data.js";

describe("adaptive border artwork", () => {
  it("serves SVG for each supported screen layout", async () => {
    for (const { id } of PATTERNS) {
      for (const profile of ["og", "x", "frame"] as const) {
        for (const orientation of ["landscape", "portrait"] as const) {
          for (const [index, view] of FRAME_VIEWS.entries()) {
            const url = `https://example.com${borderPath(id, profile, orientation, view)}`;
            const response = await serveBorderArtwork(new Request(url));
            const [width, height] = BORDER_SIZES[profile][orientation][index]!;
            expect(response.headers.get("Content-Type")).toContain("image/svg+xml");
            expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
            const body = await response.text();
            expect(body).toContain(`viewBox="0 0 ${width} ${height}"`);
            expect(body).toBe(displayBorder(id, profile, orientation, view));
          }
        }
      }
    }
  });

  it("serves 4 distinct Mihrab corner-arch vectors for Full and bounds the portal route", async () => {
    const artworks = new Set<string>();
    for (const { id } of MIHRAB_STYLES) {
      const path = mihrabPath(id, "og", "portrait");
      const result = await serveBorderArtwork(new Request(`https://example.com${path}`));
      expect(result.headers.get("Content-Type")).toContain("image/svg+xml");
      expect(result.headers.get("Access-Control-Allow-Origin")).toBe("*");
      expect(result.headers.get("Cache-Control")).toContain("immutable");
      const image = await result.text();
      expect(image).toContain('viewBox="0 0 460 730"');
      expect(image).toContain('<clipPath id="spandrel">');
      expect(image).toContain('id="corner-spandrel"');
      artworks.add(image);
    }
    expect(artworks.size).toBe(MIHRAB_STYLES.length);
    const request = (part: string) => serveBorderArtwork(
      new Request(`https://example.com/art/borders/mihrab/${part}.svg`),
    );
    expect(await (await request("celestial-preview-960x320")).text()).toContain('viewBox="0 0 960 320"');
    expect((await request("celestial-preview-960x321")).status).toBe(400);
    expect((await request("celestial-og-landscape-quadrant")).status).toBe(404);
    expect((await request("unknown-og-landscape-full")).status).toBe(404);
  });

  it("repeats tiles independently of aspect ratio and bounds preview requests", async () => {
    const wide = renderBorder("zellij", 960, 192, true);
    const tall = renderBorder("zellij", 192, 960, true);
    expect(wide.match(/href="#edge"/g)?.length).toBe(tall.match(/href="#edge"/g)?.length);
    expect(wide.match(/href="#corner"/g)).toHaveLength(4);
    const preview = (dimensions: string) => serveBorderArtwork(
      new Request(`https://example.com/art/borders/girih/preview-${dimensions}.svg`),
    );
    expect(await (await preview("960x192")).text()).toContain('viewBox="0 0 960 192"');
    expect((await preview("960x193")).status).toBe(400);
    expect((await preview("2048x192")).status).toBe(400);
  });
});
