import { mkdir, writeFile } from "node:fs/promises";
import { NAMES, PATTERNS } from "../src/core/data.js";
import { loadNameRenderer } from "../tests/name-art-renderer.js";

async function main() {
  const render = await loadNameRenderer();
  const artwork: Record<string, string> = {};
  for (const style of ["lettering", ...PATTERNS.map(({ id }) => id)] as const) {
    for (const { number, arabic } of NAMES) {
      for (const size of ["regular", "compact"] as const) {
        artwork[`${style}/${number}-${size}`] =
          Buffer.from(render(arabic, style, size)).toString("base64");
      }
    }
  }
  await mkdir("_build", { recursive: true });
  await writeFile("_build/name-art-fixtures.json", JSON.stringify(artwork));
}

void main();
