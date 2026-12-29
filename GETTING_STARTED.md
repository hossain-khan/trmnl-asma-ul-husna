# Getting started

## Preview locally

1. Install Node.js 22+, then run `npm ci`.
2. Copy `.dev.vars.example` to `.dev.vars` and run `npm run dev`.
3. Run `npm run simulate` to check the HTTP endpoints and fetch both dimensions of the featured artwork.
4. Run `npm run serve` to preview all four layouts. For Docker-based preview, set the markup endpoint in `.trmnlp.yml` to `http://host.docker.internal:8787/markup`. The headless visual suite uses in-process mocks and needs no running Worker.

## Regenerate the artwork

Install Python 3 with Pillow and HarfBuzz with the `hb-shape` and `hb-view` utilities. Run `npm run art:generate` after an approved Arabic correction or a pattern change. The generator uses bundled Amiri Bold, shapes each entry right-to-left, and produces 4-bit indexed PNGs with transparency. It also refreshes the marketplace icon and the artwork revision. Commit the regenerated assets and use `npm run test:visual` to check them. The exact Amiri Bold file is pinned in the repository with SHA-256 `cfccb794268e7d573d857e6d6a67f89cf8a053e8ffd85dfa0c8ec1bb36fc4827`; its [OFL notice](assets/fonts/OFL-Amiri.txt) is bundled.

The patterns are original compositions with references from the Metropolitan Museum of Art’s [Islamic geometric design resource](https://www.metmuseum.org/-/media/files/learn/for-educators/publications-for-educators/islamic_art_and_geometric_design.pdf) and [Andalusian and Moroccan tilework guide](https://www.metmuseum.org/learn/educators/curriculum-resources/art-of-the-islamic-world/unit-three/featured-works-of-art/image-12).

## Deploy

Follow [the marketplace release checklist](docs/GOING_LIVE.md) to wire up a production Cloudflare KV namespace and register a development instance with TRMNL.
