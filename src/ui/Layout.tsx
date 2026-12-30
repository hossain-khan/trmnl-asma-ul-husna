import type { PropsWithChildren } from "hono/jsx";
import { raw } from "hono/html";

const BASE_STYLES = `
  :root {
    color-scheme: light dark;
    --paper: #f5f1e7;
    --surface: #fffdf7;
    --ink: #172e29;
    --muted: #52655d;
    --line: #c3cbbe;
    --accent: #24463e;
    --on-accent: #fffdf7;
  }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  body { margin: 0; background: var(--paper); color: var(--ink); font: 1rem/1.55 system-ui, sans-serif; }
  main { width: min(100% - 2.25rem, 62rem); margin: auto; padding: clamp(2rem, 6vw, 5rem) 0 3rem; }
  .patterned-page { position: relative; min-height: 100vh; }
  .patterned-page::before {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(ellipse 80% 55% at 50% 18%, #d4a13b 0%, #a97c28 52%, #745b2f 100%);
    opacity: .14;
    mask: url("/patterns/zellij.svg") center top / 8.5rem 14.72rem repeat;
    -webkit-mask: url("/patterns/zellij.svg") center top / 8.5rem 14.72rem repeat;
  }
  .patterned-page main { position: relative; }
  h1, h2, legend, .preview-name { font-family: Georgia, serif; font-weight: 500; }
  h1 { font-size: clamp(2.3rem, 6vw, 4.6rem); line-height: 1.05; margin: .6rem 0 1.25rem; letter-spacing: -.045em; }
  h2 { font-size: 1.5rem; line-height: 1.3; margin: 1.25rem 0 .45rem; }
  a { color: inherit; text-underline-offset: .24em; }
  :focus-visible { outline: 2px solid var(--ink); outline-offset: 4px; }
  .back-link, .hint { color: var(--muted); font-size: .9rem; }
  .name-navigation { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; margin: 0 0 .75rem; }
  .name-position { margin: 0; font-variant-numeric: tabular-nums; }
  .name-navigation-buttons { display: flex; flex-wrap: wrap; gap: .4rem; }
  .name-navigation-buttons button { padding: .45rem .65rem; font-size: .9rem; }
  .home-hero, .preview { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: clamp(1rem, 4vw, 3.5rem); }
  .home-hero { min-height: 55vh; }
  .home-hero img, .preview img, .artwork-option img { display: block; width: 100%; object-fit: contain; }
  .home-hero img { max-height: 29rem; }
  .preview { justify-items: center; text-align: center; background: var(--surface); border: 1px solid var(--line); padding: 1rem 2rem; }
  .preview-arabic { max-height: 16rem; grid-row: 1; grid-column: 1; }
  .preview:not(:has(p:not([hidden]))) .preview-arabic { grid-column: 1 / -1; max-height: 19rem; }
  .preview:not(:has(p:not([hidden]))) .preview-text { display: none; }
  .preview-border, .preview .preview-lettering, .pattern-rectangle { display: none; }
  .preview:is([data-shape="rectangular"], [data-shape="mihrab"]) {
    position: relative;
    grid-template-columns: 1fr;
    gap: .75rem;
    min-height: 18rem;
    padding: 2.5rem clamp(2rem, 6vw, 5rem);
  }
  .preview:is([data-shape="rectangular"], [data-shape="mihrab"]) .preview-medallion,
  form:is([data-shape="rectangular"], [data-shape="mihrab"]) .pattern-option .pattern-medallion { display: none; }
  .preview:is([data-shape="rectangular"], [data-shape="mihrab"]) .preview-border {
    display: block;
    position: absolute;
    inset: .35rem;
    pointer-events: none;
  }
  .preview .preview-border img { height: 100%; object-fit: fill; }
  .preview:is([data-shape="rectangular"], [data-shape="mihrab"]) .preview-lettering {
    display: block;
    width: min(75%, 23rem);
    height: clamp(4.5rem, 14vw, 8rem);
  }
  .preview:is([data-shape="rectangular"], [data-shape="mihrab"]) .preview-text { max-width: 35rem; }
  .preview:is([data-shape="rectangular"], [data-shape="mihrab"]) .preview-text, .preview:is([data-shape="rectangular"], [data-shape="mihrab"]) .preview-lettering { z-index: 1; }
  .preview-name { font-size: clamp(1.65rem, 4vw, 2.9rem); line-height: 1.12; }
  .preview p { margin: .4rem 0; }
  .preview-gloss { font-weight: 600; }
  .card { max-width: 44rem; border-top: 1px solid var(--line); margin: 1.5rem 0; padding-top: .5rem; }
  .api-section { max-width: 56rem; }
  .api-code { background: var(--surface); border: 1px solid var(--line); padding: .75rem 1rem; overflow-x: auto; font-size: .86rem; line-height: 1.5; }
  .api-samples { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; margin: 1rem 0; }
  .api-samples--four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .api-samples figure { margin: 0; padding: .75rem; background: var(--surface); border: 1px solid var(--line); display: grid; justify-items: center; gap: .5rem; text-align: center; }
  .api-samples img { max-height: 6.5rem; width: auto; max-width: 100%; }
  .api-samples figcaption { font-size: .78rem; color: var(--muted); overflow-wrap: anywhere; }
  @media (prefers-color-scheme: dark) { .api-samples img { filter: invert(1); } }
  @media (max-width: 38rem) { .api-samples--four { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  fieldset { border: 0; border-top: 1px solid var(--line); padding: .9rem 0 0; margin: 1.75rem 0 0; min-width: 0; }
  legend { font-size: 1.35rem; padding: 0 .5rem 0 0; }
  .pattern-options { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: .6rem; }
  .artwork-option { display: grid; grid-template-rows: auto auto 1fr; justify-items: center; gap: .4rem; text-align: center; padding: .5rem; border: 1px solid var(--line); cursor: pointer; min-width: 0; }
  .artwork-option:has(> input:checked) { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); background: var(--surface); }
  .artwork-option:has(> input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 3px; }
  .pattern-option img { max-height: 8.75rem; }
  .frame-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .6rem; }
  .script-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem; }
  .script-option { padding: .65rem; }
  .script-thumbnail { display: grid; place-items: center; width: 100%; height: 4.5rem; }
  .script-thumbnail img { max-height: 4.25rem; width: auto; max-width: 100%; }
  .mihrab-style-fieldset, .mihrab-fallback-hint { display: none; }
  form[data-shape="mihrab"] .mihrab-style-fieldset,
  form[data-shape="mihrab"] .mihrab-fallback-hint { display: block; }
  .mihrab-options { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: .6rem; }
  .mihrab-thumbnail {
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 780 / 410;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  }
  .mihrab-thumbnail img { grid-area: 1 / 1; width: 100%; height: 100%; min-width: 0; min-height: 0; }
  .mihrab-thumbnail .pattern-lettering { width: 48%; height: 54%; }
  .rotate-collage {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: .25rem;
    align-items: center;
    justify-items: center;
    width: 100%;
  }
  .pattern-medallion.rotate-collage, .mihrab-thumbnail.rotate-collage { display: grid; }
  .rotate-collage img { grid-area: auto; max-height: 4.1rem; }
  .rotate-collage--square { max-width: 8.75rem; aspect-ratio: 1; }
  form:is([data-shape="rectangular"], [data-shape="mihrab"]) .pattern-rectangle.rotate-collage {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: .25rem;
  }
  .pattern-rectangle.rotate-collage img, .mihrab-thumbnail.rotate-collage img { grid-area: auto; }
  .frame-scope { display: block; color: var(--muted); font-size: .8rem; }
  .preview[data-shape="mihrab"] { padding-top: clamp(2.5rem, 6vw, 4rem); }
  .preview[data-shape="mihrab"] [data-name-text="meaning"]:not([hidden]) {
    border-top: 1px solid var(--line);
    padding-top: .5rem;
  }
  .frame-option { padding: .65rem; }
  .frame-thumbnail {
    display: grid;
    place-items: center;
    width: min(100%, 17rem);
    aspect-ratio: 780 / 410;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  }
  .frame-thumbnail img { grid-area: 1 / 1; height: 100%; min-height: 0; }
  .frame-thumbnail .frame-lettering { width: 48%; height: 54%; }
  form:is([data-shape="rectangular"], [data-shape="mihrab"]) .pattern-rectangle {
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 780 / 410;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  }
  .pattern-rectangle img { grid-area: 1 / 1; width: 100%; height: 100%; min-width: 0; min-height: 0; }
  .pattern-rectangle .pattern-lettering { width: 48%; height: 54%; }
  .pattern-rectangle.rotate-collage, .mihrab-thumbnail.rotate-collage {
    grid-template: repeat(2, minmax(0, 1fr)) / repeat(2, minmax(0, 1fr));
  }
  .pattern-option span { font-size: .88rem; }
  .settings-options { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
  .choice-stack { display: grid; gap: .55rem; }
  .choice-card {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: start;
    gap: .65rem;
    padding: .65rem .8rem;
    border: 1px solid var(--line);
    cursor: pointer;
  }
  .choice-card input { margin-top: .22rem; }
  .choice-card:has(> input:checked) { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); background: var(--surface); }
  .choice-card:has(> input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 3px; }
  .choice-title { display: block; font-weight: 500; line-height: 1.3; }
  .choice-desc { display: block; color: var(--muted); font-size: .84rem; line-height: 1.35; margin-top: .15rem; }
  input { accent-color: var(--ink); }
  .actions, footer { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1.4rem; }
  footer { border-top: 1px solid var(--line); padding-top: .8rem; margin-top: 2.75rem; color: var(--muted); font-size: .9rem; }
  .btn, button { padding: .55rem 1rem; border: 1px solid var(--accent); font: inherit; text-decoration: none; cursor: pointer; }
  .btn-primary { color: var(--on-accent); background: var(--accent); }
  .btn-secondary { color: var(--ink); background: var(--surface); }
  .banner-success { border-left: 3px solid var(--ink); padding-left: .7rem; }
  pre.debug-pre { overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
  @media (max-width: 38rem) {
    .home-hero, .preview, .settings-options { grid-template-columns: 1fr; gap: .75rem; }
    .pattern-options, .frame-options, .mihrab-options { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .preview { padding: .75rem 1rem; }
    .home-hero img, .preview img { max-height: 13rem; }
    .preview:is([data-shape="rectangular"], [data-shape="mihrab"]) { padding: 2rem 1.5rem; }
    .preview[data-shape="mihrab"] { padding-top: clamp(3rem, 11vw, 4.5rem); }
    .preview .preview-border img { max-height: none; }
  }
  @media (prefers-color-scheme: dark) {
    :root { --paper: #14231f; --surface: #1c302a; --ink: #f5f1e7; --muted: #b8c6bd; --line: #566d62; --accent: #e3eddd; --on-accent: #16251f; }
    .patterned-page::before {
      background: radial-gradient(ellipse 80% 55% at 50% 18%, #f4cc6c 0%, #c69638 52%, #7a5e25 100%);
      opacity: .13;
    }
    .home-hero img, .preview img, .artwork-option img { filter: invert(1); }
  }
`;

export interface LayoutProps {
  title: string;
  description?: string;
  canonicalUrl?: string;
  ogImageUrl?: string;
  noIndex?: boolean;
  patterned?: boolean;
}

const DEFAULT_DESCRIPTION = "A daily Name of Allah in classical Thuluth calligraphy and geometric Islamic artwork for TRMNL e-paper displays.";

export function Layout({ title, description = DEFAULT_DESCRIPTION, canonicalUrl, ogImageUrl, noIndex, children, patterned }: PropsWithChildren<LayoutProps>) {
  return (
    <>
      {raw("<!doctype html>\n")}
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{title}</title>
          <meta name="description" content={description} />
          <meta name="theme-color" content="#f5f1e7" media="(prefers-color-scheme: light)" />
          <meta name="theme-color" content="#14231f" media="(prefers-color-scheme: dark)" />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
          {noIndex && <meta name="robots" content="noindex, nofollow" />}
          <meta property="og:type" content="website" />
          <meta property="og:site_name" content="Asma ul Husna" />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
          {ogImageUrl && <>
            <meta property="og:image" content={ogImageUrl} />
            <meta property="og:image:width" content="1280" />
            <meta property="og:image:height" content="640" />
            <meta property="og:image:alt" content="Asma ul Husna displayed on a TRMNL OG e-paper screen" />
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:image" content={ogImageUrl} />
          </>}
          <meta name="twitter:title" content={title} />
          <meta name="twitter:description" content={description} />
          <style>{raw(BASE_STYLES)}</style>
        </head>
        <body class={patterned ? "patterned-page" : undefined}>
          <main>
            {children}
            <footer><a href="/">Asma ul Husna</a><a href="/docs">Setup</a><a href="/support">Support</a></footer>
          </main>
        </body>
      </html>
    </>
  );
}
