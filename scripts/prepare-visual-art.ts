import { mkdir, writeFile } from "node:fs/promises";
import { BORDER_SIZES, displayBorder, displayMihrab } from "../src/core/border-art.js";
import { FRAME_VIEWS, LETTERING_STYLES, MIHRAB_STYLES, NAMES, PATTERNS } from "../src/core/data.js";
import { loadNameRenderer } from "../tests/name-art-renderer.js";

async function main() {
  const render = await loadNameRenderer();
  const artwork: Record<string, string> = {};
  for (const { id: script } of LETTERING_STYLES) {
    const prefix = script === "thuluth" ? "thuluth/" : "";
    for (const style of ["lettering", ...PATTERNS.map(({ id }) => id)] as const) {
      for (const { number, arabic } of NAMES) {
        for (const size of ["regular", "compact"] as const) {
          artwork[`${prefix}${style}/${number}-${size}`] =
            Buffer.from(render(arabic, style, size, script, number)).toString("base64");
        }
      }
    }
  }
  for (const profile of Object.keys(BORDER_SIZES) as (keyof typeof BORDER_SIZES)[]) {
    for (const orientation of ["landscape", "portrait"] as const) {
      for (const { id } of MIHRAB_STYLES) {
        artwork[`borders/mihrab/${id}-${profile}-${orientation}-full`] =
          Buffer.from(displayMihrab(id, profile, orientation)).toString("base64");
      }
      for (const { id } of PATTERNS) {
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
