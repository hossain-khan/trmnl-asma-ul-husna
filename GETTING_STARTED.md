# Getting started

## Preview locally

1. Install Node.js 22+, then run `npm ci`.
2. Copy `.dev.vars.example` to `.dev.vars` and run `npm run dev`.
3. Run `npm run simulate` to check the HTTP endpoints and fetch both dimensions of the featured artwork. Visit `http://localhost:8787/api-docs` for the public SVG artwork endpoint reference (live at `https://asma-ul-husna.trmnl.us/api-docs`).
4. Run `npm run serve` to preview all four layouts. For Docker-based preview, set the markup endpoint in `.trmnlp.yml` to `http://host.docker.internal:8787/markup`. The headless visual suite uses in-process mocks and needs no running Worker.

## Regenerate the artwork

Run `npm run art:generate` (requires Python 3, standard library only) after a medallion pattern or font change. The script refreshes the four reusable Quranic-illumination SVG medallions in `assets/generated/medallions.json` and updates the artwork revision in `assets/generated/manifest.json`. The Worker shapes names from the reviewed catalog with HarfBuzz and Amiri Bold and caches the resulting SVG paths at the edge. Arabic corrections change the SVG URL automatically. The Worker assembles Mihrab corner arches and rectangular borders on demand from reusable vector geometry at the layout dimensions. Use `npm run test:visual` to check the artwork. The bundled Amiri Bold font includes its [OFL notice](assets/fonts/OFL-Amiri.txt).

The patterns are original compositions with references from the Metropolitan Museum of Art’s [Islamic geometric design resource](https://www.metmuseum.org/-/media/files/learn/for-educators/publications-for-educators/islamic_art_and_geometric_design.pdf) and [Andalusian and Moroccan tilework guide](https://www.metmuseum.org/learn/educators/curriculum-resources/art-of-the-islamic-world/unit-three/featured-works-of-art/image-12).

## Deploy

Follow [the marketplace release checklist](docs/GOING_LIVE.md) to wire up a production Cloudflare KV namespace and register a development instance with TRMNL.
