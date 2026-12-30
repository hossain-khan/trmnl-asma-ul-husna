# Asma ul Husna plugin architecture

Asma ul Husna is a TRMNL third party plugin hosted on one Cloudflare Worker. Hono serves the browser portal and handles the TRMNL installation lifecycle. The Worker selects the daily name, returns Liquid markup and data to TRMNL, and serves the SVG artwork used by both TRMNL and the portal.

```mermaid
flowchart LR
  Browser["Browser and Display settings"] --> Worker["Cloudflare Worker"]
  TRMNL["TRMNL service"] -->|"Install, manage, webhooks, markup"| Worker
  Worker -->|"Liquid, merge variables, SVGs"| TRMNL
  TRMNL -->|"Rendered screen"| Display["TRMNL device"]
  Worker --> KV["Workers KV<br/>Installations and preferences"]
  Worker --> Catalog["Bundled Ummah catalog<br/>and reviewed corrections"]
  Worker --> SVG["SVG renderers<br/>HarfBuzz and geometric motifs"]
  SVG --> Cache["Cloudflare Cache API"]
```

## Code boundaries

| Area | Source | Responsibility |
| --- | --- | --- |
| Cloudflare adapter | [worker.ts](src/adapters/cloudflare/worker.ts), [kv-store.ts](src/adapters/cloudflare/kv-store.ts) | Resolve environment bindings, route public SVG requests, and supply Workers KV storage to the app. |
| HTTP application | [app.ts](src/core/app.ts), [trmnl/](src/core/trmnl/) | Handle the TRMNL lifecycle, management sessions, settings updates, and markup requests. |
| Catalog and scheduling | [data.ts](src/core/data.ts), [names-data/](resources/names-data/) | Load the catalog, overlay reviewed corrections, select a daily name, and build versioned artwork URLs. |
| Screen composition | [render.ts](src/core/render.ts), [views/](src/views/) | Supply all four TRMNL layouts and the values available to Liquid. |
| Artwork | [name-art.ts](src/core/name-art.ts), [border-art.ts](src/core/border-art.ts), [svg-art.ts](src/core/svg-art.ts) | Shape Arabic, assemble vector frames, and serve cacheable SVG responses. |
| Web portal | [pages.tsx](src/ui/pages.tsx), [Layout.tsx](src/ui/Layout.tsx) | Render public pages and Display settings with Hono JSX. |

The Hono app depends on the [`PluginStore` interface](src/core/store.ts). Local tests can inject an in-memory store, a clock, an HTTP client, and a JWKS resolver.

## TRMNL integration

| Endpoint | Behavior |
| --- | --- |
| `GET /install` | Checks the exact origin of the callback URL. Exchanges the installation code with TRMNL and persists the access token before redirecting to the callback verbatim. The exchange checks the response body for errors even on HTTP 200. |
| `POST /webhook/installed` | Uses the bearer token to find the pending installation, binds the TRMNL UUID and plugin setting ID, and records the timezone and initial schedule. Repeated delivery preserves the original cycle. A token already bound to another UUID is rejected. |
| `GET /manage` | Verifies the TRMNL RS256 management JWT against its JWKS, including subject, audience, and expiration. Looks up the installation and issues a 30-minute signed HttpOnly session cookie before redirecting to `/settings`. |
| `GET /settings`, `POST /settings` | Resolve the installation from the session cookie. The POST validates and saves preferences. **Save & Refresh on TRMNL** returns to the instance edit page with `force_refresh=true` when a plugin setting ID is available. |
| `POST /markup` | Looks up the installation by bearer token and parses form-encoded `trmnl[device][…]` fields. Returns the Liquid and merge variables for the current day. |
| `POST /webhook/uninstalled` | Requires a bearer token and deletes installation records and related diagnostics. Repeated deletion is safe. |

The browser routes use a content security policy, a nonce for the inline settings script, and CSRF middleware for settings submissions. Management and settings responses use `Cache-Control: no-store`. The cookie is Secure on HTTPS. Public pages are `/`, `/docs`, `/support`, and the unlisted developer SVG reference at `/api-docs`. The health endpoint is `GET /health`.

## Catalog and daily schedule

The runtime reads [the Ummah snapshot](resources/names-data/ummah-99-names.json) and applies [reviewed corrections](resources/names-data/reviewed-corrections.json) by name number. Other bundled sources are editorial references. [Dataset provenance and review](resources/names-data/README.md) describes how differences are compared and approved.

The first successful installation supplies the starting local calendar day and a seed. Each request derives the day offset using the saved IANA timezone, with a UTC offset fallback. It then selects a position in a 99-day cycle. Shuffled cycles use a seeded permutation so each name appears once per cycle, while canonical cycles follow the catalog numbering. A change of order takes effect on the next local day and reorders only the names remaining in that cycle. The artwork pattern can rotate by day or be fixed by the user.

Selection happens at request time. Repeated refreshes on the same local day return the same name. After a device reconnects, its next refresh shows the name for the current day without a scheduled Worker job or a daily KV write.

## Rendering and SVG artwork

`/markup` always returns `markup`, `markup_half_horizontal`, `markup_half_vertical`, `markup_quadrant`, and `merge_variables`. The Worker composes the shared Liquid partials with each layout and provides the selected name, enabled supporting text, and artwork URLs. TRMNL renders the templates with Framework 3.4. The device profile and orientation determine the rectangular border dimensions. Arabic always appears. Full and Half Vertical can show the longer explanation, and the two compact layouts use the enabled short text.

- **Names and medallions.** `/art/{style}/{number}-{size}.svg` accepts a catalog number and a regular or compact size. HarfBuzz WASM shapes right-to-left Arabic with bundled Amiri Bold, then emits positioned glyph outlines. A medallion merges the outlines with one of the four reusable Quranic-illumination designs (`zellij` Andalusian Rub el Hizb, `girih` Persian girih, `rosette` Quranic shamsa, and `strapwork` Interlaced strapwork). The `lettering` style returns the outlines alone. Compact lettering can stack a wide two-word name to preserve its size.
- **Mihrab arches and rectangular borders.** Full-layout Mihrab arches are served from `/art/borders/mihrab/{style}-{profile}-{orientation}-full.svg` across four architectural corner styles (`arabesque`, `minimalist`, `celestial`, `zellige`), with compact layouts automatically falling back to rectangular borders. Rectangular borders are served from `/art/borders/{pattern}/{profile}-{orientation}-{layout}.svg`, scaling corners proportionally and repeating edge motifs for the available layout area excluding the title bar. Display settings uses bounded `preview-{width}x{height}.svg` URLs, rounded to 16-pixel steps, so both Mihrab and rectangular frames follow the live preview area.
- **Caching.** Public artwork uses the Cloudflare Cache API with canonical URLs. Current versioned responses carry a 30-day immutable cache header, and cache writes run through `waitUntil`. Name URLs include the artwork revision and a spelling hash. Border URLs use a border renderer version. SVG responses allow cross-origin access so TRMNL can use them as adaptive image masks.
- **Portal assets.** The settings page uses the same SVG routes for the shape cards, pattern cards, and live preview. The [geometric background tile](assets/public/patterns/zellij.svg) is a static asset. The tracked PNGs are the marketplace icon, marketing and demo images, and audit screenshots.

## Persistence and deployment

The `PLUGIN_KV` binding stores the installation record under both `install:token:<accessToken>` and, after binding, `install:uuid:<userUuid>`. The full record includes the TRMNL instance ID, timezone, preferences, and schedule. The two lookups serve different callers, and the UUID lookup also accepts older token-pointer values. KV is eventually consistent, and the two writes are separate operations. The catalog and SVG cache live outside KV.

When `SHOW_DEBUG_INSPECTOR` is enabled, the last markup request is captured under `debug:last_markup:<userUuid>` or, before UUID binding, under the token key. Captures expire after 24 hours and use an allowlist of headers and device fields. The bearer token is masked in the captured header. Leave the inspector and `ALLOW_DEV_PREVIEW` disabled in production.

[Wrangler configuration](wrangler.toml) defines the Worker entry point, KV binding, static asset directory, and rules for Liquid templates and font binaries. `TRMNL_CLIENT_ID` is the expected JWT audience. `SESSION_SECRET` signs portal sessions. The install exchange sends the authorization code as its only form field. See the [deployment and marketplace checklist](docs/GOING_LIVE.md) for registration URLs and production setup.

## Verification

| Command | What it covers |
| --- | --- |
| `npm run validate` | TypeScript, Liquid markup rules, and Vitest unit and lifecycle tests. |
| `npm run test:visual` | Generates fixtures with the production SVG renderers, then runs `trmnlp` against mocked markup responses across device profiles, orientations, and settings. |
| `npm run layout:report` and `npm run layout:audit` | Refresh the [screenshot gallery](tests/LAYOUT_TESTS.md) and validate the [visual audit](docs/layout-audit/README.md). |
| `npx wrangler deploy --dry-run` | Verifies the Worker bundle and asset discovery without deploying. |

[Getting Started](GETTING_STARTED.md) covers local preview and artwork regeneration. The [CI workflow](.github/workflows/trmnl.yml) runs server validation, a Wrangler dry run, and the visual tests.
