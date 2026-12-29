# Layout audit

The [gallery](../../tests/LAYOUT_TESTS.md) contains TRMNL Framework 3.4 renders across OG monochrome, OG color, X, and Frame. The matrix exercises landscape and portrait in all four layouts and covers the three art families in both medallion and rectangular frame shapes, long English content, dark mode, and large text.

OG monochrome (`og_png`) and TRMNL X (`v2`) both cover all eight combinations of transliteration, English meaning, and explanation. The five mixed settings each have their own gallery section. Four rectangular frame scenarios exercise zellij, girih, and rosette borders across compact and full layouts, portrait and landscape orientations, dark mode, and the Frame display. Frame has a dedicated case for the longest explanation at large text scale. For the explanation-only case, expect the explanation in Full and Half Vertical and centered Arabic artwork in the two compact layouts.

```sh
npm run test:visual
npm run layout:report
npm run layout:sheets
npm run layout:audit
```

Open the contact sheets in `_build/contact-sheets/` and inspect each screenshot. Check Arabic joins, diacritics, stroke contrast, and the spacing between art and text. Inspect compact views at native scale. Review the explanation in Full and Half Vertical and verify compact views omit it. Mark broken renders for missing or clipped content and warnings for readable but degraded visual quality.

Record one assessment for every PNG in [layout-render-assessments.json](layout-render-assessments.json). Generate [the HTML audit](layout-audit-report.html) with `npm run layout:audit` to confirm coverage. See [the TRMNL audit skill](../../.claude/skills/trmnl-layout-audit/SKILL.md) for the schema and grading criteria. Browser screenshots cover the simulated device matrix. Hardware tests and editorial sign-off are tracked in [the release checklist](../GOING_LIVE.md).
