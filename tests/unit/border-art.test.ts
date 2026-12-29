import { describe, expect, it } from "vitest";
import { BORDER_SIZES, displayBorder, renderBorder, serveBorderArtwork } from "../../src/core/border-art.js";
import { borderPath, FRAME_VIEWS, PATTERNS } from "../../src/core/data.js";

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
