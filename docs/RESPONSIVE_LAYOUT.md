# Responsive layout

The shared header uses the same 28px station mark, brace lettering, wordmark,
and illustrated theme switch at every viewport width. The primary navigation
collapses into Menu at 1200px; phones at 720px and below keep one compact top
row with one search trigger. Theme and optional install controls live in Menu.
Expanded navigation scrolls within the viewport. Header controls retain their
existing handlers, routes, accessible names, and tool-session behavior.

Shared content grids use shrinkable columns. Long tool descriptions and
documentation identifiers wrap. Tool-page ad slots stay inside their available
width. Wide documentation tables and invoice previews scroll locally; invoice
print layout remains independent of the screen viewport. Homepage Pro spacing
scales with the viewport without changing the shared palette or illustrations.
The IEEE-754 bit ribbon wraps within its available width while preserving bit
order and cell sizes; processing and result values are unchanged.
Anchor clearance follows the compact sticky header so linked documentation
headings stay visible. See [SEARCH_AND_DETECTION.md](SEARCH_AND_DETECTION.md)
for the subsequent search-control consolidation and its validation.

## Regression checks

`tests/e2e/responsive.spec.ts` derives routes from the tool and station registries
and includes informational, discovery, workflow, and embedded-tool pages. It
checks page overflow at 310px, 768px, and 1440px after client controls load.
Header checks cover light/dark themes, 12 widths from 310px to 1920px, unchanged
logo proportions, control sizes/overlap, optional install controls, navigation,
command search, Smart Detection, and theme switching.

Run against an existing local production server:

```sh
PLAYWRIGHT_BASE_URL=http://localhost:3101 npx playwright test tests/e2e/responsive.spec.ts --project=chromium --workers=2
```

Do not run a build while that server is using `.next`. These checks cover page
layout and header interactions, rather than every tool's functional acceptance
or real-device Safari/Firefox behavior. Optional external ads and analytics are
blocked in the automated route sweep.

## Local verification — 2026-11-30

- Dependencies installed with Node 22.23.5 / npm 10.9.11 using `npm ci`; package manifests and lockfile are unchanged.
- Production build passed (830 generated pages); standalone typecheck and strict lint passed. Existing CSS/autoprefixer build warnings remain.
- UI audit passed: 0 errors, 29 advisory warnings.
- Chromium swept 435 routes at 310/768/1440px (1,305 page-width checks). Two 310px defects discovered on Privacy and IEEE-754 were corrected. Both affected 25-route batches and both theme/header tests passed on the final build (4/4 rechecks); the other 16 route batches passed in the full sweep.
- Header checks passed at 12 widths in both themes, including optional install controls, navigation, dialogs, theme switching, and the documentation anchor clearance check. Focused header axe checks found 0 WCAG A/AA violations at 310/768/1440px in both themes. Homepage phone/tablet screenshots and the bit ribbon were visually inspected.
- Full unit/component run: 6,976 passed, 20 skipped, one search throughput timing assertion failed during concurrent build load (1,197ms versus its 1,000ms limit). Its complete 29-test suite passed in isolation, including the timing check at 380ms. The initial full run is not recorded as an unconditional pass.

Changes are local and have not been deployed. Physical-device and cross-browser
workflow acceptance remains separate from these Chromium viewport checks.


2026-11-30 feature follow-up: adding HAR brings the catalog to 384 tools / 30 stations. The registry-driven browser run covered all 436 routes at 310, 768 and 1440px with no page overflow. New feature flows also passed these widths, and the final new-panel light/dark accessibility scans passed. See [the feature batch](FEATURE_BATCH_2026_11_30.md) for exact checks and limits.


## Hero background — 2026-11-30

The homepage assembly SVG now sits in an absolute, clipped, pointer-inert hero background instead of a standalone illustration block. Opacity is 8% above 600px and 6% on phones. The decorative layer is hidden from assistive technology and does not clip search results or focus rings. Six light/dark Chromium checks at 390/768/1440px found no page overflow or scoped hero WCAG A/AA violations; native search and existing input handoffs remain unchanged. No assets, dependencies or tool metadata were added.
