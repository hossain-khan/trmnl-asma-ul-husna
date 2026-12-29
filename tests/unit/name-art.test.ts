import { beforeAll, describe, expect, it } from "vitest";
import { letteringPath, NAMES, PATTERNS } from "../../src/core/data.js";
import { serveNameArtwork, type NameRenderer } from "../../src/core/name-art.js";
import { loadNameRenderer } from "../name-art-renderer.js";

describe("name SVG artwork", () => {
  let render: NameRenderer;
  beforeAll(async () => { render = await loadNameRenderer(); });

  it("shapes every reviewed name as visible outlines at both sizes", () => {
    for (const entry of NAMES) {
      for (const size of ["regular", "compact"] as const) {
        const image = render(entry.arabic, "lettering", size);
        expect(image).toMatch(/viewBox="0 0 [1-9][\d.]* [1-9][\d.]*"/);
        expect(image).toMatch(/<path d="M/);
        expect(image).not.toMatch(/<text|<image|NaN|Infinity/);
      }
    }
    const medallions = new Set(PATTERNS.map(({ id }) => render(NAMES[84]!.arabic, id, "compact")));
    expect(medallions.size).toBe(PATTERNS.length);
    for (const svg of medallions) {
      expect(svg).toContain('viewBox="0 0 960 960"');
      expect(svg).toMatch(/<path d="M/);
    }
  });

  it("renders unique Thuluth calligraphy paths across the catalog with Naskh fallback for #96", async () => {
    const unique = new Set<string>();
    for (const entry of NAMES) {
      const image = render(entry.arabic, "lettering", "regular", "thuluth", entry.number);
      expect(image).toMatch(/viewBox="0 0 [1-9][\d.]* [1-9][\d.]*"/);
      expect(image).toMatch(/<path d="M/);
      expect(image).not.toMatch(/<text|<image|NaN|Infinity/);
      unique.add(image);
    }
    expect(unique.size).toBe(NAMES.length);
    expect(render(NAMES[95]!.arabic, "lettering", "regular", "thuluth", 96)).toBe(
      render(NAMES[95]!.arabic, "lettering", "regular", "naskh", 96),
    );
    const thuluthUrl = `https://example.com${letteringPath(1, "regular", "thuluth")}`;
    const res = await serveNameArtwork(new Request(thuluthUrl), async () => render);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("image/svg+xml");
    expect(await res.text()).toContain("<path d=");
  });

  it("serves the canonical artwork from cache and rejects names outside the catalog", async () => {
    const stored = new Map<string, Response>();
    const cache = {
      match: async (key: Request) => stored.get(key.url)?.clone(),
      put: async (key: Request, value: Response) => { stored.set(key.url, value); },
    };
    const tasks: Promise<unknown>[] = [];
    let renders = 0;
    const load = async () => { renders += 1; return render; };
    const url = `https://example.com${letteringPath(1, "regular")}`;
    const first = await serveNameArtwork(new Request(url), load, cache, (task) => tasks.push(task));
    await Promise.all(tasks);
    expect(first.headers.get("Content-Type")).toContain("image/svg+xml");
    expect(first.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(first.headers.get("Cache-Control")).toContain("immutable");
    const hit = await serveNameArtwork(new Request(`${url}&extra=1`), load, cache);
    expect(await hit.text()).toBe(await first.text());
    expect(renders).toBe(1);
    expect((await serveNameArtwork(new Request(url, { method: "HEAD" }), load, cache)).body).toBeNull();
    expect((await serveNameArtwork(new Request("https://example.com/art/lettering/100-regular.svg"), load)).status).toBe(404);
  });
});
