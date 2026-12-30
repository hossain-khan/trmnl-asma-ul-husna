#!/usr/bin/env tsx
/**
 * Generate assets/banner/social-preview.png (1280x640) using headless Chrome.
 * Reproduces the TRMNL OG hardware frame showing the Full Mihrab arch layout
 * with Classical Thuluth calligraphy and all supporting text enabled.
 */
import { execFile } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { displayMihrab } from "../src/core/border-art.js";
import { NAMES } from "../src/core/data.js";
import { loadNameRenderer } from "../tests/name-art-renderer.js";

const execFileAsync = promisify(execFile);

function findChrome(): string {
  const candidates = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter((p): p is string => Boolean(p));
  const found = candidates.find((p) => existsSync(p));
  if (!found) {
    throw new Error("Could not find Chrome/Chromium binary. Set CHROME_BIN to its path.");
  }
  return found;
}

async function main() {
  const entry = NAMES[0]!; // #1 Ar-Rahman
  const renderName = await loadNameRenderer();
  const thuluthSvg = renderName(entry.arabic, "lettering", "regular", "thuluth", entry.number);
  const mihrabSvg = displayMihrab("arabesque", "og", "landscape");
  const bgPatternSvg = readFileSync("assets/public/patterns/zellij.svg", "utf8");
  const deviceWebp = readFileSync("assets/banner/trmnl-og-white-device-frame.webp");

  const toUri = (mime: string, data: string | Buffer) =>
    `data:${mime};base64,${(typeof data === "string" ? Buffer.from(data) : data).toString("base64")}`;

  const thuluthUri = toUri("image/svg+xml", thuluthSvg);
  const mihrabUri = toUri("image/svg+xml", mihrabSvg);
  const bgPatternUri = toUri("image/svg+xml", bgPatternSvg);
  const deviceUri = toUri("image/webp", deviceWebp);

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    width: 1280px;
    height: 640px;
    overflow: hidden;
    background: #14231f;
    color: #f5f1e7;
    font-family: system-ui, -apple-system, sans-serif;
  }
  .canvas {
    position: relative;
    width: 1280px;
    height: 640px;
    display: grid;
    grid-template-columns: 455px 1fr;
    align-items: center;
    padding: 0 56px 0 74px;
  }
  .canvas::before {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 85% 70% at 32% 45%, #f4cc6c 0%, #c69638 48%, #6d5320 100%);
    opacity: 0.16;
    mask: url("${bgPatternUri}") center top / 8.5rem 14.72rem repeat;
    -webkit-mask: url("${bgPatternUri}") center top / 8.5rem 14.72rem repeat;
  }
  .copy {
    position: relative;
    z-index: 1;
    padding-right: 24px;
  }
  h1 {
    font-family: Georgia, "Times New Roman", serif;
    font-weight: 500;
    font-size: 74px;
    line-height: 1.04;
    letter-spacing: -0.03em;
    margin: 0;
    color: #f5f1e7;
  }
  .rule {
    width: 82px;
    height: 3px;
    background: linear-gradient(90deg, #e7be62, #b88c32);
    margin: 26px 0 24px;
    border-radius: 2px;
  }
  .subtitle {
    font-size: 27px;
    line-height: 1.38;
    color: #d7dfd7;
    margin: 0;
    font-weight: 400;
  }
  .device-stage {
    position: relative;
    z-index: 1;
    width: 686px;
    height: 454px;
    justify-self: end;
    border-radius: 10px;
    overflow: hidden;
    box-shadow: 0 24px 54px rgba(0, 0, 0, 0.55), 0 4px 12px rgba(0, 0, 0, 0.35);
  }
  .device-frame {
    position: absolute;
    left: -104px;
    top: -105px;
    width: 895px;
    height: 668px;
    object-fit: fill;
    pointer-events: none;
  }
  /* Exact 800x480 TRMNL OG screen mapped into the inner bezel recess */
  .og-screen {
    position: absolute;
    left: 22px;
    top: 23px;
    width: 642px;
    height: 385px;
    overflow: hidden;
    mix-blend-mode: multiply;
  }
  .og-inner {
    width: 800px;
    height: 480px;
    transform: scale(0.8025);
    transform-origin: top left;
    display: flex;
    flex-direction: column;
    padding: 10px;
    color: #111;
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  .og-layout {
    position: relative;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 0;
  }
  .og-border {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .og-content {
    position: relative;
    z-index: 1;
    width: 76%;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 5px;
  }
  .og-arabic {
    height: 136px;
    max-width: 100%;
    object-fit: contain;
  }
  .og-translit {
    font-size: 32px;
    font-weight: 500;
    line-height: 1.15;
    margin: 2px 0 0;
    letter-spacing: -0.01em;
  }
  .og-gloss {
    font-size: 19px;
    font-weight: 700;
    line-height: 1.2;
    margin: 0;
  }
  .og-divider {
    width: 100%;
    border-top: 1.5px dotted #444;
    margin: 4px 0 2px;
  }
  .og-explanation {
    font-size: 14.5px;
    line-height: 1.35;
    margin: 0;
    color: #222;
    max-width: 560px;
  }
  .og-titlebar {
    margin-top: 10px;
    height: 40px;
    border-radius: 10px;
    background-image: radial-gradient(#666 0.85px, transparent 0.85px);
    background-size: 3.5px 3.5px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    font-size: 16px;
    font-weight: 600;
  }
  .og-titlebar svg {
    width: 22px;
    height: 22px;
    flex-shrink: 0;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="copy">
      <h1>Asma ul<br />Husna</h1>
      <div class="rule"></div>
      <p class="subtitle">The 99 Beautiful Names<br />of Allah on TRMNL</p>
    </div>
    <div class="device-stage">
      <img class="device-frame" src="${deviceUri}" alt="" />
      <div class="og-screen">
        <div class="og-inner">
          <div class="og-layout">
            <img class="og-border" src="${mihrabUri}" alt="" />
            <div class="og-content">
              <img class="og-arabic" src="${thuluthUri}" alt="${entry.arabic}" />
              <div class="og-translit">${entry.transliteration}</div>
              <div class="og-gloss">${entry.english}</div>
              <div class="og-divider"></div>
              <p class="og-explanation">${entry.meaning}</p>
            </div>
          </div>
          <div class="og-titlebar">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" fill-rule="evenodd" d="M12 2L14.5 5.9L19.1 4.9L18.1 9.5L22 12L18.1 14.5L19.1 19.1L14.5 18.1L12 22L9.5 18.1L4.9 19.1L5.9 14.5L2 12L5.9 9.5L4.9 4.9L9.5 5.9ZM12 8.2L15.8 12L12 15.8L8.2 12Z"/>
            </svg>
            <span>Asma ul Husna</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  mkdirSync("_build", { recursive: true });
  const htmlPath = "_build/social-preview.html";
  writeFileSync(htmlPath, html);

  const chrome = findChrome();
  await execFileAsync(chrome, [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--force-device-scale-factor=1",
    "--virtual-time-budget=2000",
    "--window-size=1280,640",
    "--screenshot=assets/banner/social-preview.png",
    `file://${process.cwd()}/${htmlPath}`,
  ], { timeout: 20000 });
  copyFileSync("assets/banner/social-preview.png", "assets/public/og-image.png");
  console.log("Generated assets/banner/social-preview.png and assets/public/og-image.png (1280x640)");
}

void main();
