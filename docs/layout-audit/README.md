# Layout audit

The [gallery](../../tests/LAYOUT_TESTS.md) contains TRMNL Framework 3.4 renders across OG monochrome, OG color, X, and Frame. The matrix exercises landscape and portrait in all four layouts and covers all four Quranic medallion and rectangular border patterns (`zellij`, `girih`, `rosette`, `strapwork`) plus all four Full-only Mihrab corner-arch styles (`arabesque`, `minimalist`, `celestial`, `zellige`), compact rectangular fallbacks, long English content, dark mode, and large text.

OG monochrome (`og_png`) and TRMNL X (`v2`) both cover all eight combinations of transliteration, English meaning, and explanation for both medallions and Full Mihrab arches. Four rectangular frame scenarios exercise borders across compact and full layouts, portrait and landscape orientations, dark mode, and the Frame display. Frame has dedicated cases for the longest explanation at large text scale. For the explanation-only case, expect the explanation in Full and Half Vertical and centered Arabic artwork in the two compact layouts.

```sh
npm run test:visual
npm run layout:report
npm run layout:sheets
npm run layout:audit
```

Open the contact sheets in `_build/contact-sheets/` and inspect each screenshot. Check Arabic joins, diacritics, stroke contrast, and the spacing between art and text. Inspect compact views at native scale. Review the explanation in Full and Half Vertical and verify compact views omit it. Mark broken renders for missing or clipped content and warnings for readable but degraded visual quality.

Record one assessment for every PNG in [layout-render-assessments.json](layout-render-assessments.json). Generate [the HTML audit](layout-audit-report.html) with `npm run layout:audit` to confirm coverage. See [the TRMNL audit skill](../../.claude/skills/trmnl-layout-audit/SKILL.md) for the schema and grading criteria. Browser screenshots cover the simulated device matrix. Hardware tests and editorial sign-off are tracked in [the release checklist](../GOING_LIVE.md).

## Target Devices & Aspect Ratios

Device specs below come from the live TRMNL models catalog: <https://trmnl.com/api/models> (checked **January 1, 2027** — **68 models**: 5 official TRMNL devices + 63 Kindle/BYOD/other).

### Official TRMNL models (`kind: "trmnl"`)

| Model ID | Label | Resolution | Aspect Ratio | Depth | Scale | CSS size class |
|---|---|---|---|---|---|---|
| `v2` | **TRMNL X** | `1872 × 1404` | `4:3` (`1.333`) | 4-bit (16 grays) | `1.8` | `screen--lg` (`1040×780` CSS px) |
| `og_png` | **TRMNL OG (1-bit)** | `800 × 480` | `5:3` (`1.667`) | 1-bit (B/W) | `1.0` | `screen--md` |
| `og_plus` | **TRMNL OG (2-bit)** | `800 × 480` | `5:3` (`1.667`) | 2-bit (4 grays) | `1.0` | `screen--md` |
| `og_bwry` | **TRMNL OG (B/W/R/Y)** | `800 × 480` | `5:3` (`1.667`) | 1-bit | `1.0` | `screen--md` |
| `frame` | **TRMNL Frame** | `2560 × 1440` | `16:9` (`1.778`) | 1-bit (B/W) | `1.0` | `screen--md` |

> `frame` uses `screen--md`, and `v2` is the only official TRMNL with `screen--lg`. Do not rely on `frame:` or `xl:` CSS prefixes; use `is_frame` from `merge_variables` for Frame typography, and include `borders_x` with `lg:hidden` / `hidden lg:visible` so TRMNL X always selects the `4:3` border SVG even when `POST /markup` omits `trmnl[device]`.

### Aspect ratios across all 68 models (min dimension ≥ 240 px)

| Ratio | Count | Examples | Covered by profile |
|---|---|---|---|
| **`4:3`** (`1.32–1.35:1`) | **38** | TRMNL X (`v2`), Kindles (PW6/7, 7, Oasis, Scribe), Kobos, reMarkable 2, Seeed E1003/E1004, Joan 6/13 | `x` (`1836×1278` full) |
| **`5:3`** (`1.67:1`) | **16** | TRMNL OG (`og_png`/`og_plus`/`og_bwry`), Kindle 2024, Seeed E1001/E1002, Waveshare 7.5, Playdate, Xteink X4 | `og` (`780×410` full) |
| **`16:9`** (`1.78:1`) | **5** | TRMNL Frame (`2560×1440`), M5PaperS3, Generic 16:9, Inkplate 5.2 | `frame` (`2540×1370` full) |
| Outliers (`1.45–2.00:1`) | **6** | `inkplate_10` (`1.45`), `tcl_nxtpaper_14` / `xteink_x3` / `inky_impression_4_0` (`1.50`), `meta_portal` (`1.60`), `palma` (`2.00`) | Nearest fit (`image--contain`) |

### Choosing test variations

- The core matrix (`og_png`, `og_bwry`, `v2`, `frame` in landscape & portrait) already covers all three official geometries and aspect ratios.
- Keep the `mihrab_missing_device` regression test (`include_borders_x: true`) so `lg:hidden` / `hidden lg:visible` stays verified on both `og_png` and `v2`.
- Optional additions if fine-line dithering or BYOD scaling changes: `og_plus` (2-bit gray) and one `4:3` `screen--md` e-reader (`amazon_kindle_paperwhite_7th_gen` `1448×1072` or `kobo_libra_2` `1680×1264`).
- Ticker/ultra-small displays (`tidbyt`, `vestaboard`) and extreme outliers (`palma` `2:1`) do not need dedicated scenarios.
