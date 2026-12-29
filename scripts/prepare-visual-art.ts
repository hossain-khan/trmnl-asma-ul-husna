import { mkdir, writeFile } from "node:fs/promises";
import { BORDER_SIZES, displayBorder } from "../src/core/border-art.js";
import { FRAME_VIEWS, NAMES, PATTERNS } from "../src/core/data.js";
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
  for (const { id } of PATTERNS) {
    for (const profile of Object.keys(BORDER_SIZES) as (keyof typeof BORDER_SIZES)[]) {
      for (const orientation of ["landscape", "portrait"] as const) {
        artwork[`borders/${id}/mihrab-${profile}-${orientation}-full`] =
          Buffer.from(displayBorder(id, profile, orientation, "full", "mihrab")).toString("base64");
        for (const view of FRAME_VIEWS) {
          artwork[`borders/${id}/${profile}-${orientation}-${view}`] =
            Buffer.from(displayBorder(id, profile, orientation, view)).toString("base64");
        }
      }
    }
  }
  await mkdir("_build", { recursive: true });
  await writeFile("_build/name-art-fixtures.json", JSON.stringify(artwork));
}

void main();
