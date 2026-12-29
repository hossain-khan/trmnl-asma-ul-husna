import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createNameRenderer } from "../src/core/name-art.js";

export async function loadNameRenderer() {
  const require = createRequire(import.meta.url);
  const [wasm, font] = await Promise.all([
    readFile(require.resolve("harfbuzzjs/hb.wasm")),
    readFile(new URL("../assets/fonts/Amiri-Bold.ttf", import.meta.url)),
  ]);
  return createNameRenderer(await WebAssembly.compile(new Uint8Array(wasm)), font);
}
