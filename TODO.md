# TODO

- [x] Stabilize the four remaining retry-only cases; affected suites passed twice (54 cases) with zero retries.
- [ ] Expand reviewed redaction to logs/.env after CI verification.



## Playwright CI recovery — 2026-11-30

- [x] Inspect both failed job logs and reproduce stale search selectors.
- [x] Fix Linux-width docs search, linked-recipe file readiness, disclosure focus trapping and native-paste test readiness; add targeted regressions.
- [x] Complete both local shards with zero retries (127 tests), prepare the verified delivery and retain GitHub checks for the pushed commit.

## Dependency remediation — 2026-11-30

- [x] Resolve all 13 reported advisory ranges with patched dependencies/overrides; clean npm ci and full audit report zero vulnerabilities.
- [x] Migrate Vitest 4 JSX and constructor mocks without relaxing assertions; add full-graph moderate+ CI audit.
- [x] Finish full regression (7,097 passed / 20 skipped), production/OpenNext builds and 42 browser file/workbench checks; prepare the user-authorized source delivery. Remote Dependabot evaluates the pushed lockfile.

## Workspace superpowers — 2026-11-30

- [x] Prepare the validated source delivery for the user-authorized push to `origin/main`; npm package publication remains separate.

- [x] Two/three independent tool panes with compatible text/file output transfers and responsive pane switching.
- [x] Universal smart paste outside native editors; source stays in memory and tools run explicitly.
- [x] Named IndexedDB workspaces: layout-only default, explicit text snapshots, reviewed .codestation.json import/export and deletion.
- [x] Export validated text recipes and fixed CLI commands; source-build execution uses shared engines/checks, license gates and bounded files/stdin.
- [x] Unit, browser, accessibility/layout, web/MCP build, type/lint and catalog verification. See [contracts and limits](docs/WORKSPACE_SUPERPOWERS.md).
- [ ] **Next proposed section-2 step: logs/.env redaction.** Extend reviewed JSON/CSV redaction with explicit findings, previews and local-only replacement maps; no silent anonymization claim.

- [x] Move the standalone homepage artwork into a faint, non-interactive responsive hero background; verify both themes and native search.

## Workflow checks — 2026-11-30

- [x] Input-preserving JSON path/schema subset, CSV composite-key/row-count and nonempty checks; explicit compatible controls and version 3 recipes.
- [x] Per-file batch failures, checkpoint correction/resume, metadata-only recipe/collection/reproduction-pack portability and same-page recipe-link updates.
- [x] Reject oversized UTF-8 collection edits/exports without clearing existing definitions.
- [x] **Supported browser/terminal/CI text-recipe parity.** Implemented in the Workspace Superpowers batch; binary/DOM/media steps remain excluded.

## Reviewed redaction and next USP — 2026-11-30

- [x] Explicit JSON/CSV field rules, consistent session aliases and reviewed reproduction packs with optional workflow definitions and issue notes.
- [x] Canonical station/search/agent/SEO integration; privacy, ZIP bytes, stale-state, phone/tablet/desktop and accessibility verification. See [contracts](docs/REVIEWED_REDACTION.md).
- [x] **Declarative workflow checks.** Input-preserving JSON path/schema assertions, CSV uniqueness/row-count checks and per-file batch errors. Version recipe contracts without arbitrary code execution.

## Connected file/workflow batch — 2026-11-30

- [x] Processed image/XLSX/retained PDF results handed to compatible file tools.
- [x] Current/saved recipe batch execution with per-file status, replacement, retry, cancellation and ZIP output.
- [x] Local HAR comparison, grouping, unknown measurements, redaction and browser/Node MCP options.
- [x] Rename/reorder/import/export collections with portable workflow definitions; no working data in setup exports.
- [x] Complete final checks: 55 combined Chromium tests, 12 final new-feature tests, 16 clean axe/layout checks, web/MCP builds, lint/typecheck and updated documentation.


## Authorized discovery/workflow batch — 2026-11-30

- [x] Search examples and curated aliases across native discovery surfaces.
- [x] Shared text-result Copy / Download / compatible Send output controls.
- [x] Metadata-only project collections in Workbench and tool pages.
- [x] Genuine local o200k_base/cl100k_base tokenizers; explicit estimates for remaining families.
- [x] Workflow compatibility filtering and memory-only checkpoint recovery.
- [x] Content-based local file recognition and specialized input handoffs.
- [x] HAR 1.2 analyzer, browser WebMCP / Node MCP, and catalog/navigation/docs updates.
- [x] Finish full regression, production build and phone/tablet/desktop browser checks (43 Chromium tests; 12 final accessibility scans).


Active, uncompleted items only. Shipped milestones are tracked in [`CHANGELOG.md`](CHANGELOG.md) and historical audits in [`docs/archive/HISTORICAL_LOGS.md`](docs/archive/HISTORICAL_LOGS.md).

## Real-Browser & Cross-Browser Verification

- [x] **Unified search and pasted-content suggestions:** Consolidated header controls and native tool-search fields, added missing text handoffs, removed source persistence/URL parameters, and added privacy/interaction regression checks. See [`docs/SEARCH_AND_DETECTION.md`](docs/SEARCH_AND_DETECTION.md).
- [x] **Shared responsive layout and logo:** Added registry-driven Chromium layout checks across all tools/stations/general pages at 310/768/1440px and header checks at 12 widths in both themes. Phone/tablet navigation, optional install controls, fixed logo proportions, and remaining narrow-screen overflow fixes are documented in [`docs/RESPONSIVE_LAYOUT.md`](docs/RESPONSIVE_LAYOUT.md).
- [ ] **Physical-device responsive acceptance:** Check iOS Safari/Android browsers, software-keyboard resizing, and device zoom with real tool inputs; automated viewport checks do not establish every tool workflow on every device.
- [ ] **Real WebMCP host execution:** Verify live in-page execution against an active browser supporting `document.modelContext`.
- [x] **Cross-browser codecs & WebCodecs:** Automated `video-trimmer`, `video-thumbnail-generator`, `audio-converter`, and `audio-trimmer` capability detection, WAV transcode, invalid-media fallback, and runtime error checks across Chromium, Firefox, and WebKit via `tests/e2e/video-codecs.spec.ts` and CI `cross-browser-media`.
- [x] **OpenNext Worker build verification:** Automated post-upload Cloudflare preview verification (`npm run cf:verify`) inside `.github/workflows/preview-deploy.yml`.
- [ ] **Global UX & Accessibility E2E:** Remaining OS reduced-motion, browser zoom, physical touch targets, screen-reader flows, and ZIP download bytes verification (clipboard copy, `#state=` permalinks, offline starter pack install, `@axe-core/playwright` WCAG 2.1 AA, 390px mobile overflow, and real JSON/YAML/TS/PNG/PDF download bytes now automated in CI via Playwright).
- [x] **Automated all-station & top-tool E2E matrix (`tests/e2e/` + CI):** All 30 station landing pages (HTTP 200, 0 console/page errors, 390px horizontal overflow, WCAG 2.1 AA axe), ~34 high-traffic tools across 16 categories, light/dark themes, clipboard copy, `#state=` permalinks, `/embed/[slug]` framing, and non-empty file downloads are verified on every CI push/PR.
- [ ] **Station live-browser manual deep-dive checklists:** Remaining Safari/Firefox and multi-step visual edge checks documented in:
  - [`docs/CONVERTERS_STATION.md`](docs/CONVERTERS_STATION.md) (discovery, numeric converters)
  - [`docs/COLOR_CSS_STATION.md`](docs/COLOR_CSS_STATION.md)
  - [`docs/SMART_CONVERTER_STANDARD.md`](docs/SMART_CONVERTER_STANDARD.md) & [`docs/SMART_CONVERTER_AUDIT.md`](docs/SMART_CONVERTER_AUDIT.md) (Image/Spreadsheet/JSON/Markdown session transfer, Back/Forward)
  - [`docs/IMAGE_STATION.md`](docs/IMAGE_STATION.md), [`docs/SPREADSHEET_STATION.md`](docs/SPREADSHEET_STATION.md), [`docs/MARKDOWN_STATION.md`](docs/MARKDOWN_STATION.md)
  - [`docs/API_STATION.md`](docs/API_STATION.md) (explicit safe tester CORS/cancel/no-retry flows)
  - [`docs/WEB_STATION.md`](docs/WEB_STATION.md), [`docs/SQL_DATABASE_STATION.md`](docs/SQL_DATABASE_STATION.md), [`docs/CRON_STATION.md`](docs/CRON_STATION.md) (shared 310px header layout addressed by the responsive work above)
  - [`docs/TEXT_STATION.md`](docs/TEXT_STATION.md), [`docs/DATE_TIME_STATION.md`](docs/DATE_TIME_STATION.md), [`docs/REGEX_STATION.md`](docs/REGEX_STATION.md), [`docs/SECURITY_STATION.md`](docs/SECURITY_STATION.md), [`docs/ENCODING_STATION.md`](docs/ENCODING_STATION.md), [`docs/JSON_DATA_STATION.md`](docs/JSON_DATA_STATION.md)

## Legal, Compliance & Owner Decisions

- [ ] **Provisional legal pages (`/privacy`, `/terms`, `/licenses`):** Confirm operator/legal entity, verified contact info, hosting/retention details, governing jurisdiction, and illustrated theme-toggle asset provenance before treating legal copy as final.
- [ ] **Adsterra production review:** Update public privacy/consent handling, confirm regional compliance and Adsterra inventory settings before enabling any `NEXT_PUBLIC_ADS_*` flags in production (see [`docs/ADVERTISING.md`](docs/ADVERTISING.md)).
- [x] **Verify runtime `SITE_INDEXING` on Cloudflare Workers:** Automated daily production health check in `.github/workflows/prod-health.yml` verifying `https://codestation.in/robots.txt` returns `200` + `Allow: /`, `/sitemap.xml` returns `200` valid XML, and `/` returns `200`.

## Maintenance & Testing Debt

- [ ] **Production dependency advisories (`npm audit --omit=dev`):** Plan and separately test upgrades for Next/PostCSS, `exceljs`/`uuid`, and OpenNext/Wrangler advisories (do not run `npm audit fix --force`).
- [x] **Browser-level smoke & E2E matrix:** Covered automated checks for clipboard copy, Web Crypto SHA-256, Base64/URL/JWT encoding, responsive 390px overflow, WCAG 2.1 AA axe audits, offline starter pack PWA, `#state=` permalinks, `/embed/[slug]`, and real file download bytes (remaining niche edge cases: Regex worker timeout recovery in live browser).
- [ ] **Station architecture cleanup:** Continue replacing any legacy workbench paths with typed station-specific handlers (`lib/engine/`) and add station-level examples/related-tool links where sparse.

## Companion Product Follow-up

- [ ] Verify the Speed product, About, and privacy links on the production custom domain after its deployment and DNS configuration are complete.

## Future Product Candidates (When Explicitly Scoped)

- [ ] Select and scope the next differentiator from [Product Differentiation](docs/PRODUCT_DIFFERENTIATION.md): reviewed redaction, workflow checks, API compatibility reports or cross-runtime recipe execution. These are proposals, not implemented features.
- [ ] Refresh stale comparison-page claims (removed detection UI, MCP counts, unsupported exclusivity claims) using current primary sources before promoting the new positioning.

- [ ] Expand Productivity / Business tools if prioritized (e.g., `quote-generator`, `receipt-generator`, `timesheet-calculator`) and expand connected workflow source formats based on user feedback.
