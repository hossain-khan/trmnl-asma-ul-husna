# Asma ul Husna for TRMNL

![Asma ul Husna displayed on a TRMNL OG](assets/banner/social-preview.png)

A daily Name of Allah, framed in original geometric artwork on TRMNL e-paper. New installations default to the Full-layout **Mihrab arch** rotating daily across four architectural corner styles (Arabesque stepped, Minimalist chamfered, Celestial curved, and Moroccan zellige), with compact layouts automatically using the rectangular border. Viewers can also choose **Medallion** or **Rectangular border** and rotate daily across Andalusian Rub el Hizb, Persian girih, Quranic shamsa, and Interlaced strapwork. The settings preview updates live as viewers choose a frame and style.

The cycle starts on the local installation date. The default shuffle shows each name once per 99-day cycle. Canonical order follows the Ummah numbering, and order changes apply the next day to the names still remaining. Arabic always appears. Transliteration, short English meaning, and the longer explanation are individually configurable. Longer explanations are available in Full and Half Vertical.

## Local preview

Use Node.js 22 or later.

```sh
npm ci
cp .dev.vars.example .dev.vars
npm run dev
```

Open http://localhost:8787 for the landing page, or run `npm run simulate` in a second terminal to check the Worker and fetch the artwork. Use `npm run serve` for the TRMNL preview. See [Getting Started](GETTING_STARTED.md) for Docker preview configuration.

## Verification and content

```sh
npm run validate
npm run test:visual
npm run layout:report
npm run layout:audit
npm run names:compare
```

- [Screenshot gallery](tests/LAYOUT_TESTS.md) and [layout audit](docs/layout-audit/layout-audit-report.html)
- [Dataset provenance and editorial review](resources/names-data/README.md)
- [Technical architecture](ARCHITECTURE.md)
- [Artwork source and font license](GETTING_STARTED.md#regenerate-the-artwork)
- [Marketplace and deployment checklist](docs/GOING_LIVE.md)

The Cloudflare Worker uses Hono and returns Liquid for TRMNL Framework 3.4. It bundles the name catalog and generates SVG artwork on demand. The `PLUGIN_KV` binding points to the `TRMNL_ASMA_UL_HUSNA` namespace, which holds installations and their display schedules.
