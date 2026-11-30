# Changelog

## Retry-prone CI cases — 2026-11-30

- Scoped home file discovery to the main region so a previously mounted palette cannot create ambiguous selectors. Tokenizer checks now wait for the initial worker result before editing. The shared-redaction check confirms app interactivity before setting native input.
- Both affected suites passed twice with four workers and zero retries: **54 browser cases**. Assertions and timeouts are unchanged. These are the four retry-only cases observed in the otherwise successful `46452083429` run.

## Playwright CI Recovery — 2026-11-30

- Investigated both failed Chromium jobs from run `46395133980`: Linux docs search overflow at 310px, three stale command-palette selectors and flaky early batch/paste interactions. The dependency audit, unit verification and cross-browser media job passed in that run.
- Corrected docs search shrinking, accessible smoke selectors, closed-disclosure focus trapping and initial linked-recipe readiness before exposing batch file controls. The synthetic paste check now confirms app interactivity before dispatch. Added deterministic delayed-hydration, wider-font and nested-disclosure regressions without changing retries, worker counts, timeouts or skips.
- Focused verification: 24 unit/component tests and 5 targeted Chromium tests passed. TypeScript, strict lint, generated catalog drift and production build passed (834 pages / 248 offline assets). UI audit: 0 errors / 29 existing advisories. Both complete local Chromium shards passed with **zero retries: 64 + 63 = 127 tests**. This includes all 437 routes at 310/768/1440px, all 30 stations and the full smoke/accessibility suite. The verified fixes are prepared for the user-authorized push; GitHub checks verify the resulting commit; see [recovery details](docs/CI_PLAYWRIGHT_RECOVERY.md).

## Dependency Security Remediation — 2026-11-30

- Replaced all vulnerable resolutions associated with the 13 original Dependabot advisories (2 critical / 3 high / 8 moderate). Upgraded OpenNext Cloudflare to 1.20.19 and Vitest to 4.1.12; the latter removes Tinypool. Scoped overrides select PostCSS 8.5.34, minimatch 11.0.9 for affected major ranges, and ExcelJS's CommonJS-compatible uuid 11.1.1.
- Clean `npm ci` and full `npm audit` report zero known vulnerabilities, including development dependencies. All lockfile entries were compared with each of the 13 original vulnerable-version ranges: zero matches. No advisories were dismissed and no audit exceptions were added.
- Migrated the test JSX transform to Vite 8's Oxc setting and corrected three Web Audio constructor mocks for Vitest 4. Assertions, skips, timeouts and production behavior are preserved. CI now audits the entire dependency graph at moderate+ severity before verification.
- Verification passed: **7,097 unit/component tests / 20 existing skips**, **42 Chromium browser tests**, clean install, full npm audit, TypeScript, strict lint, MCP bundle, generated catalog drift and whitespace checks. Next.js production build generated **834 pages / 248 offline assets**, and the OpenNext Worker bundle completed. Browser checks include actual XLSX/PDF/image bytes and handoffs at phone/tablet/desktop widths. UI audit: 0 errors / 29 existing advisories. Existing CSS/autoprefixer and the non-blocking Vite future config-loader warning remain.
- See [dependency contracts and remediation evidence](docs/DEPENDENCY_SECURITY.md). The user authorized pushing the completed fixes to `origin/main`; no npm package publication or deployment is included. Remote Dependabot re-evaluates the committed lockfile after the push.

## Source Delivery — 2026-11-30

- This delivery bundles the completed workspace superpowers, connected file/batch workflows, HAR comparison, portable collections, reviewed JSON/CSV redaction, declarative checks and hero-background changes since `4e50f59`.
- The user authorized committing and pushing this validated source to `origin/main`. Earlier entries describe each batch before this source delivery. No npm package publication was requested; the workflow CLI requires the updated source build until a separate package release.
- Recorded validation: 7,096 unit/component tests passed (20 existing skips), 28 subsequent focused tests passed, 86 Chromium browser tests passed and 24 axe/layout scans passed. Web/MCP builds, TypeScript, strict lint, generated catalog drift and whitespace checks passed. See [workspace contracts and limits](docs/WORKSPACE_SUPERPOWERS.md).

## Workspace Superpowers — 2026-11-30

- `/workbench` supports two or three independent tool panes, supported text/file output transfers, responsive pane switching and preserved converter source sessions. Canonical tool identities and independent browser WebMCP registries remain intact (**385 tools / 30 stations**).
- Named IndexedDB workspaces save **layouts by default**, with explicitly selected text snapshots as authorized by the user. Load/import never autorun restored inputs. Export/import uses `.codestation.json`; files, outputs and private replacement maps are excluded. Save without inputs removes an older snapshot for the selected workspace; deletion removes both saved stores.
- Universal smart paste offers compatible destinations outside native editors, including possible cURL/SVG patterns. Native input/search paste is preserved. No clipboard polling, source URLs, uploads or automatic execution. Stack traces currently open Text Counter, not a dedicated stack parser.
- Workflow export downloads input-free instructions and a fixed CLI command. The local source build supports `codestation-mcp workflow` for validated v1–v3 Node-pure text recipes/checks, preserving license gates and exact result bytes. Binary/DOM/media pipelines and a workflow MCP execution tool remain unsupported. Existing metadata-only `#recipe=` sharing is retained. Published package availability is separate.
- Full regression: **7,096 passed / 20 existing skips**. A subsequent **28-test focused run**, including the new file-alias regression, passed; these overlap and are not added to the full-run count. **11 new Chromium browser tests passed** for phone/tablet/desktop handoffs, saved input boundaries, import, real image output bytes, pane navigation, simulated WebMCP registrations and message rejection.
- Existing browser regression: **75 Chromium tests passed**, including all **437 routes** at 310/768/1440px and both-theme header checks. Together with the 11 new flows, **86 browser tests passed** on the final build.
- **24 final light/dark axe/layout checks passed**, covering 2/3 panes, open workspace controls, smart-paste dialogs and CLI export controls. Zero WCAG A/AA violations or horizontal overflow. A 310px saved-control overflow and missing iframe form permission found during testing were fixed. A synthetic pane-paste test was corrected to scroll the target frame into view; no forced clicks or weakened assertions were used.
- Final web build: **834 generated pages / 248 offline assets**. MCP bundle, bundled CLI success/failure smoke checks, TypeScript, strict lint, generated catalog drift and whitespace checks passed. UI audit: **0 errors / 29 existing advisories**. Existing CSS/autoprefixer warnings remain. Chromium automation only; Firefox/WebKit, physical devices, OS-level paste and a native experimental WebMCP host were not tested.
- Preview: `http://localhost:3101/workbench`. No push, deployment or package publication. See [contracts and limits](docs/WORKSPACE_SUPERPOWERS.md). Next proposed section-2 step: extend reviewed redaction to logs and `.env`, retaining explicit preview/review and local processing.

## Hero Background Illustration — 2026-11-30

- Removed the standalone homepage illustration/caption block and placed the existing SVG behind the hero, at 8% opacity on larger screens and 6% on phones. The clipped decorative layer does not intercept controls or reserve layout space; search behavior, branding and theme tokens are preserved.
- Verification: 17 existing discovery/metadata tests, TypeScript and production build passed. Four native-search browser tests passed. Six light/dark hero checks at 390/768/1440px found no overflow or WCAG A/AA violations; screenshots were inspected. Local preview: `http://localhost:3101/`. No deployment or push.

## Declarative Workflow Checks — 2026-11-30

- Added explicit input-preserving checks in `/workflows`: required JSON Pointer fields (root/each array item), a bounded JSON Schema subset, exact composite CSV keys, inclusive CSV data-row ranges and nonempty text. Passing checks forward the exact string; failing checks stop that file with structured locations and clear errors.
- Version 3 recipes retain checks through save/import/export, share links, collections and reviewed reproduction packs. Existing v1/v2 string-only recipes remain supported. Same-page recipe hash changes replace instructions and invalidate previous execution/checkpoints. Inputs/results stay in memory; no new dependency, environment variable, upload endpoint or canonical tool/station was added (**385 tools / 30 stations**).
- Explicit check controls support editing/reordering, valid-prefix recovery and independent batch retry. Corrected mobile Copy Output squeezing, long-field error wrapping and failed-step text contrast. Oversized UTF-8 collection saves/exports now fail explicitly and keep existing collections instead of producing an empty setup.
- Full regression passed **7,083 tests / 20 existing skips**. Final focused engine/worker/editor/recovery/redactor/catalog checks passed 45 tests, isolated command-palette checks passed 15, and the subsequent capacity fix passed 36 focused tests including its new boundary regression. These overlap and are not added to the full-run total. Earlier contended timing failures passed on recheck; no test thresholds were loosened.
- **51 Chromium browser tests passed on the final build**, including all 12 new check/capacity flows at phone/tablet/desktop widths. **12 light/dark axe/layout checks** found zero WCAG A/AA violations and zero page overflow. Firefox/WebKit, physical devices and native experimental WebMCP-host execution were not run. See [Workflow Checks](docs/WORKFLOW_CHECKS.md). Production build: **834 generated pages / 254 offline assets**. MCP bundle, TypeScript, strict lint and generated catalog drift passed. UI audit: 0 errors / 29 existing advisories; existing CSS/autoprefixer warnings remain.
- Preview: `http://localhost:3101/workflows`. This batch remains local and unpushed; no publication or deployment. Next proposed work: **supported browser/terminal/CI recipe parity**. See [contracts and limits](docs/WORKFLOW_CHECKS.md).

## Reviewed Redaction and Reproduction Packs — 2026-11-30

- Added `/tools/data-redactor`: explicit JSON/CSV scalar-field inspection, remove/mask/replace rules, shared session aliases across documents, output preview and a required review gate.
- Reviewed ZIPs contain generic transformed files, applied-rule reports, instructions, optional validated workflow definitions and reviewed issue notes. Original files/names and private alias maps are excluded; unselected values and public field/group names still require review. No input persistence, upload endpoint, dependency or environment changes.
- Catalog: **385 tools / 30 stations**, JSON & Data: **48**. Native search, related stations, docs/site directory, browser WebMCP and stateless Node MCP/CLI use canonical `data-redactor` identity.
- Verification: full unit regression **7,052 passed / 20 skipped**; final focused engine/component/metadata/catalog checks **16 passed**. **55 existing Chromium tests and all 8 redactor tests passed** after correcting test selectors. All **437 routes** fit at 310/768/1440px; 8 scoped light/dark axe/layout checks had zero WCAG A/AA violations or page overflow. Firefox/WebKit, physical devices and a native experimental WebMCP host were not run.
- Production build (**834 generated pages / 252 offline assets**), MCP bundle, TypeScript, strict lint and generated catalog drift checks passed. UI audit: 0 errors / 29 existing advisories. Existing CSS/autoprefixer warnings remain. Preview: `http://localhost:3101/tools/data-redactor`.
- [Contracts and limits](docs/REVIEWED_REDACTION.md). This work remains local and unpushed; no deployment or package publication. Next proposed work: **declarative workflow checks**, followed by supported browser/CLI/CI recipe parity.

## Connected Files and Batch Workflows — 2026-11-30

- Implemented processed image/XLSX/retained PDF output handoffs, batch file recipes with independent retry and ZIP downloads, two-capture HAR comparison, and portable ordered collections containing workflow definitions.
- Kept all working data in client memory. Collection persistence/export includes only setup metadata and validated workflow steps. Catalog remains 384 tools / 30 stations; no dependency or environment changes.
- Verification: full regression **7,035 passed / 20 skipped**; two additional batch lifecycle tests and 16 final focused checks passed. **55 combined Chromium browser tests passed**, followed by all 12 new-feature tests on the final build. All 436 routes fit at 310/768/1440px. Final scoped axe/layout checks: **16 checks, zero WCAG A/AA violations, zero page overflow**.
- Production build (832 generated pages / 247 offline assets), MCP bundle build, TypeScript, strict lint, generated catalog drift and `git diff --check` passed. UI audit: 0 errors / 29 advisories; existing CSS/autoprefixer warnings remain. Firefox/WebKit and physical devices were not run.
- See [contracts and limits](docs/CONNECTED_WORKFLOWS.md). This batch remains local; no commit, push, package publication or deployment has been performed for it.


## Discovery and Tool Workflow Batch — 2026-11-30

- Added search examples/intent aliases, shared text-result actions with compatible output handoffs, and project collections containing names/tool IDs only.
- AI Token Counter now loads genuine local o200k_base/cl100k_base BPE tokenizers; other model families remain labeled estimates. Workflow Builder offers compatible next steps and memory-only retry checkpoints.
- Local file recognition checks file contents and routes supported images, PDFs, XLSX, ZIP, HAR, JSON and text into specialized inputs. Added the local HAR Network Analyzer to the API station and WebMCP/Node MCP registries.
- Current catalog: **384 tools / 30 stations**, API: **18 tools**. Added pinned MIT dependency `gpt-tokenizer@4.1.2`. No input persistence, upload endpoint or deployment added.
- See [feature contracts and limits](docs/FEATURE_BATCH_2026_11_30.md).
- Verification: `npm ci`, production build (832 generated pages), MCP bundle build, TypeScript and strict lint passed. Full regression run: **7,026 passed / 20 skipped**; later file adapters and final HAR/registry changes passed focused checks (209 adapter/discovery, 7 registry/contract, and 5 final HAR checks; these sets overlap).
- Browser validation: **43 Chromium tests passed** (19 feature flows plus 24 responsive/search regressions). All **436 routes** fit at 310/768/1440px; header interactions covered 12 widths in light/dark themes. Final new-panel axe scans: **12 checks, zero WCAG A/AA violations**. UI audit: 0 errors / 29 advisories. Production retains existing CSS/autoprefixer warnings.
- Preview: `http://localhost:3101/` serves the final production build. Validation was completed before source delivery; the user subsequently authorized a Git push. No package publication or deployment command was performed. Firefox/WebKit and physical devices were not tested; only Chromium is installed locally.


## Unified Native Search & Format Suggestions — 2026-11-30

- Removed duplicate header Search/lightbulb controls; one search trigger and a compact single-row phone header remain. Appearance/install controls are available in Menu on phones.
- Unified name search and local pasted-content suggestions across Home, tools, stations, Converters, Workbench, and the header palette. Suggestions stay within the catalog and only offer compatible text destinations.
- Fixed full-input handoff, multiline paste, oversized-input handling, and missing destination adapters. Removed input-bearing URLs, session history, automatic clipboard checks, and obsolete detection settings from the active UI.
- Added unit and browser regression coverage; decision, behavior, and verification are documented in [`docs/SEARCH_AND_DETECTION.md`](docs/SEARCH_AND_DETECTION.md). No dependencies, tool/station membership, engine contracts, or deployment changes.
- Validation: 7,007 unit/component tests passed (20 skipped), final focused checks 32/32, all 20 responsive and four search browser tests passed, and build/typecheck/strict lint passed. UI audit 0 errors / 29 advisories; header/menu axe checks found no WCAG A/AA violations.

## Responsive Header, Logo & Site Layout — 2026-11-30

- Consolidated conflicting header breakpoints; preserved the 28px logo mark and brace lettering across devices, with stable theme-switch proportions, touch-sized controls, tablet navigation, and separate phone shortcut/install rows.
- Fixed narrow-screen overflow in documentation, informational pages, Pro cards, tool-page ad slots, and IEEE-754 bit groups. Invoice previews scroll within their panel while print layout stays separate; homepage Pro spacing adapts to the viewport.
- Added registry-driven browser coverage for all tool/station routes and general pages, plus light/dark header interactions across 12 widths. No dependencies, tool contracts, station membership, converter-session behavior, or deployment changes.
- Validation: 435-route Chromium sweep plus passing final rechecks of the two affected batches and both-theme headers; build/typecheck/strict lint passed; UI audit 0 errors / 29 advisories; six focused header axe checks reported no WCAG A/AA violations. One unit-suite throughput timing assertion failed under build load and passed in its isolated 29-test rerun; see [`docs/RESPONSIVE_LAYOUT.md`](docs/RESPONSIVE_LAYOUT.md).

## Code Station Speed Discovery — 2026-11-29

- Added the companion internet speed test to the About page, footer, and site directory.
- Described generated network transfers, automatic testing, local history, summary sharing, JSON/CSV exports, and measurement limits.
- Discovery links use `?auto=0`. Added product documentation without changing toolbox station/tool counts or licensing.
- Validation: typecheck, lint, unit/component suite, production build, UI audit, and MCP docs drift check passed. Eight Chromium checks covered About/directory pages at 390/1440px in both themes, correct links, no overflow, no WCAG A/AA findings, and no page errors. Existing CSS build warnings and UI audit advisories remain.

## Repository Governance, ESLint 9 & Build Hygiene — 2026-11-27

- **Open-source trust & GitHub workflows:** Added root `LICENSE` (MIT, Tej Reddy 2026), `SECURITY.md`, `CONTRIBUTING.md`, `.github/dependabot.yml`, `.github/ISSUE_TEMPLATE/{bug_report,tool_request}.yml`, and `.github/pull_request_template.md`; updated `README.md` with badges, homepage light/dark screenshots, and synchronized tool/station counts (`383` tools across `30` stations, `codestation-mcp` v1.2.1).
- **ESLint 9 flat config migration:** Replaced legacy `.eslintrc.json` with `eslint.config.mjs` (`@eslint/eslintrc` `FlatCompat` extending `next/core-web-vitals`), updated `"lint"` in `package.json` to `"eslint . --cache"`, ignored `.eslintcache` and build outputs, and resolved all 18 baseline lint errors/warnings (`npm run lint -- --max-warnings=0`).
- **Build-generated notices & doc consolidation:** Converted `THIRD_PARTY_NOTICES.md` into a build-time artifact generated at `public/THIRD_PARTY_NOTICES.md` (`npm run generate:notices`, wired into `npm run build`), added notice outputs to `.gitignore`, untracked the 1.5 MB root/public blobs from git, and archived historical logs into `docs/archive/HISTORICAL_LOGS.md` while keeping `PROJECT_STATUS.md`, `HANDOFF.md`, and active-only `TODO.md` concise.

## Video Trimmer, PDF Compressor, Thumbnail Overlay Studio & Invoice Generator — 2026-11-17

- **Video Trimmer (`video-trimmer`, Video Station):** Added 100% browser-side video slicing and encoding via native HTML5/MediaStream APIs with an interactive timeline scrubber, start/end range markers, SMPTE/millisecond precision controls, loop preview, `.mp4`/`.webm` export, and `codestation_video_trimmer` WebMCP integration.
- **PDF Compressor (`pdf-compressor`, PDF Station):** Added client-side PDF downsampling using `pdf-lib` and canvas rasterization with 72/150/300 DPI quality presets, original vs. compressed size comparison, savings percentage badge, direct download, and `codestation_pdf_compressor` WebMCP support.
- **Canva-Style Thumbnail Overlay Studio (`video-thumbnail-generator`):** Extended the Thumbnail Maker with an interactive layer canvas supporting text layers (typography, stroke outlines, drop shadows, pill highlights), geometric shapes/badges, SVG icon stamps, drag/resize/reorder controls, and high-resolution composite export.
- **Invoice Generator (`invoice-generator`, Productivity Station):** Added single and bulk batch invoice generation with local logo upload, multi-currency/tax/discount/shipping options, template styles, vector PDF export via `pdf-lib`, CSV/JSON/ZIP downloads, browser print isolation (`InvoiceGeneratorTool.module.css`), and WebMCP support.
- **Registry synchronization:** Expanded central catalog to **383 tools across 30 stations** (`app/home-metadata.ts`, `components/HomeSearch.tsx`, `components/DocsRepo.tsx`, `config/*`, `public/llms.txt`).

## Homepage Search Placement, Station Corrections & SEO/AEO/GEO — 2026-11-16

- **Homepage search bug fixed**: results no longer inherit the Quick-access fallback or render below favorites/recent. While a trimmed query is active, PersonalTools and Quick access are not rendered, the listbox sits directly under the input with its own scroll, the stage stays hidden, and the detection triage panel follows the results. Added full ARIA combobox/listbox semantics, `aria-activedescendant`, wrap-around Arrow keys, Enter-to-open, Escape-to-clear with focus retention, hover selection, and in-panel no-result + Clear.
- **Station corrections**: `curl-to-any-language` → API (17), `env-audit` → Security (23), `mock-data` → JSON & Data (47), `conflict-parse` → Git & Version Control (7 owned / 8 listed with gitignore-generator); removed the empty Developer Tools category. Extracted `video-thumbnail-generator` unchanged into the new Video station (30th station, Image now 28 listed / 27 owned). Tool pages fall back to `/tools`, not Image; Image/PDF/signature-pad claims were narrowed to actual behaviour.
- **Homepage SEO/AEO/GEO**: explicit branded title and 153-character description, origin-guarded root canonical, Open Graph/Twitter using the existing brand card, WebSite + WebApplication + FAQPage JSON-LD matching a visible Common questions section, one h1, 370+/377 copy, and `public/llms.txt`. Removed the global layout canonical and gave `/tools` its own.
- **Registry**: 377 tools / 30 categories / 30 stations. Live marketing copy stays “370+”; directory counts state 377.
- **Verification**: `npx tsc --noEmit` clean; `npm run audit:ui` 0 errors / 24 unchanged warnings; `npm run lint` 0 errors / 16 warnings; `npm test` 6,691 passed / 183 files. Headless Chrome on a separate CDP port against the running dev server passed 55/55 checks at 1440/390 in light and dark with zero console errors. No commit, push, publish, production build, or new dependency.

## Video Thumbnails, Pomodoro Timer & Count Fixes — 2026-11-16

- **New tool — `video-thumbnail-generator` (Image station)**:
  - Local video validation and metadata (duration, dimensions, size), playhead capture and 1–12 evenly spaced frames, PNG/JPEG with quality, Original/1920/1280/640 max width with no upscaling and a 4096 px clamp.
  - Sequential frame capture with a progress bar and working Cancel, per-frame downloads, and a ZIP archive via fflate store mode for multiple frames. Video and image object URLs are revoked on replace, clear and unmount. Nothing is uploaded or saved.
  - Codec coverage follows the browser; audio is never analysed and audio-only files are rejected.
- **New Productivity station — `/stations/productivity`**:
  - Added `pomodoro-timer` with focus/short/long durations (1–120 minutes), 2–8 sessions before a long break, optional auto-start and opt-in Web Audio beep.
  - Countdown derives from absolute timestamps on a ~250 ms interval, resyncs on visibility change, and supports Start/Pause/Resume/Reset/Skip with phase and completed-session display. No storage writes, notification permission or title changes.
- **Batch 1 defects fixed**:
  - FIN-D1: removed the manual `| Code Station` suffix from four finance SEO titles.
  - FIN-D2: live copy now reads 377 tools / 30 stations and “370+” tools; historical changelog counts are unchanged.
  - FIN-D3: oversized finance inputs now fail normal field validation with a visible message, `aria-invalid` and `aria-describedby`; the catch-all alert remains a last resort.
- **Registry consistency**: 377 tools across 30 categories and 30 implemented stations; Image owns 28 still-image tools after the Video extraction, Video is the 30th station, and Productivity remains a separate station. WebMCP adds `manual-file-required` for video thumbnails and `manual-ui-required` for Pomodoro.
- **Verification**: `npx tsc --noEmit` clean; `npm run audit:ui` 0 errors with the same 24 pre-existing warnings; `npm run lint` exit 0 with no new warnings; `npm test` 6,675 passed / 6,677 with only the two known date-dependent DEFECT-M1-04 policy-generator failures. Headless-Chrome checks used H.264 MP4, 1280×720 MP4, VP9/WebM, audio-only and corrupt fixtures for metadata, frame timing, PNG/JPEG/ZIP output, downscaling, Cancel, error paths, object-URL revocation and keyboard capture; Pomodoro was exercised through pause/resume/reset/skip, four focus sessions to a long break and auto-start with no storage, notification or title side effects. Both tools were checked at 1440/390 in light and dark with zero overflow, plus regression routes and live copy. A layout defect found during these checks (the privacy note squeezing the Pomodoro settings panel) was fixed and re-verified. No commit, push, publish, or production build.

## PDF Text, Images & Reorder Tools — 2026-11-16

- **Three tools added to the existing PDF station**:
  - `pdf-to-text`: page-by-page extraction with page-range selection, case-insensitive search and match counts, copy, TXT download with `--- Page N ---` markers, and warnings for pages with little or no embedded text. Scanned pages are flagged; OCR is explicitly not performed.
  - `pdf-to-images`: page ranges, 72/150/300 DPI (scale = DPI ÷ 72), PNG/JPEG with quality, sequential rendering with a progress bar and a Cancel that aborts the render and destroys the document, per-page downloads, dimension reporting, and a ZIP built with fflate. Object URLs are revoked on preview change, clear and unmount.
  - `pdf-reorder-pages`: thumbnails, drag reordering plus keyboard Move up/down with focus preserved, remove/reset, a `#1 → original page 3` mapping summary, and export through a new pdf-lib document with a reopen check.
- **PDF.js integration**: `pdfjs-dist@6.5.438` pinned exactly and loaded lazily from `lib/tools/pdf/pdfjs.ts`; worker, cmaps and standard fonts self-hosted in `public/pdfjs/` by an idempotent script wired to `postinstall` and `build`. No CDN.
- **Shared UI**: new `ProgressBar` primitive honoring `role="progressbar"`, `aria-valuenow/min/max`; only new classes were appended to `components/ui/ui.module.css`.
- **Registry consistency**: registry now contains 375 tools across 29 tool categories and 28 implemented stations; the PDF station owns 12 contracts and its description covers the new workflows.
- **Verification**:
  - `npx tsc --noEmit` clean; `npm run audit:ui` 0 errors; `npm run lint` exit 0; `npm test` 6,646 passed with only the two known date-dependent policy-generator failures.
  - Headless-Chrome checks covered extraction and errors, image dimensions and ZIP contents, cancel/object-URL lifecycle, drag and keyboard reorder, exported PDF page order, and 1440/390 light/dark layouts.
  - No commit, push, publish, or production build; the OpenNext build of the new static assets remains unverified.

## Finance & Calculators Station — 2026-11-15

- **New station (`/stations/finance-calculators`)**:
  - Added `emi-calculator`, `loan-prepayment-calculator`, `gst-calculator`, and `sip-calculator` as browser-local tools with reducing-balance EMI and amortization, prepayment strategy comparison, inclusive/exclusive CGST/SGST/IGST, and step-up/inflation-adjusted SIP projection.
  - Added pure engines under `lib/tools/finance/` with typed results, paise rounding, bounded inputs, and explicit validation errors; no new dependencies or network calls.
  - Added `components/FinanceStation.tsx` and layout-only CSS with defaults, validation, empty states, CSV downloads, copyable summaries, and dated estimate disclaimers.
  - Registered the category, station, mark, landing notice, and workspace guard; added explicit WebMCP dispatcher cases for all four ids.
- **Registry consistency**:
  - Registry now contains 372 tools across 29 tool categories and 28 implemented stations; live copy reads 370+ tools / 28 stations.
- **Verification**:
  - `npx tsc --noEmit` clean; `npm run audit:ui` 0 errors; `npm run lint`; focused engine/registry/WebMCP suites and the full test suite.
  - No commit, push, publish, new dependency, or production build.

## Ad Placements Expansion — 2026-11-11

- **Strategic Monetization Expansion Across High-Traffic Views**:
  - **Tool Pages (`app/tools/[slug]/page.tsx`)**: Added a 728x90 leaderboard ad unit (`BannerAd size="leaderboard"`) at the bottom of the page, below documentation and related tools, complementing the sticky 300x250 rectangle sidebar unit.
  - **Station Landing Pages (`components/StationLanding.tsx`)**: Integrated dual leaderboard banners across all 26 station hubs (`/stations/*`) — between the tool catalog grid and the related stations section, plus at the bottom of the landing layout.
  - **Directory Browser / All Tools Registry (`components/DirectoryBrowser.tsx`)**: Embedded responsive leaderboard banner units every 3 category sections throughout the 300+ tool directory and at the bottom of the directory.
  - **Homepage (`app/page.tsx`)**: Added a centered 728x90 leaderboard unit between the Pro section and the Principles section, complementing the native banner unit.
  - **Workbench Hub (`app/workbench/page.tsx`)**: Added a centered leaderboard unit between personal tools and feature navigation links.
  - **Connected Workflows (`components/WorkflowBuilder.tsx`)**: Embedded a leaderboard banner between the pipeline runner and the recipe management section.
  - **Batch Image Conversion (`app/batch-images/page.tsx`)**: Added a centered leaderboard banner below the batch image processor.
  - **Site Directory (`app/site-directory/page.tsx`)**: Added a centered leaderboard banner between the station directory and canonical tools index.
- **Verification**:
  - TypeScript validation clean (`npm run typecheck`).
  - 155 test suites passed (6,510 tests, 0 failures).
  - Production build clean, all 413 static pages generated.

## Universal Tool Engine & Declarative Tool Contract Architecture — 2026-11-11

- **Unified Declarative Tool Contract & Lifecycle (`lib/engine/types.ts`)**:
  - Implemented canonical TypeScript interfaces (`ToolDefinition`, `ToolEngine`, `ToolInput`, `ToolOutput`, `ValidationResult`, `ToolContext`, `ToolResult`).
  - Added strongly typed discriminated unions for input controls (`text`, `textarea`, `code`, `select`, `toggle`, `checkbox`, `number`, `range`, `file`, `files`, `custom`) and output types (`text`, `code`, `table`, `image`, `blob`, `binary`, `custom`).
  - Diagnostic error reporting with field, line, column, severity, and actionable messages.
- **Deterministic Execution Runtime Controller (`lib/engine/runtime.ts`)**:
  - Pure deterministic state machine: `idle` -> `validating` -> `processing` -> `success` | `error` | `cancelled`.
  - Enforced pre-execution validation gate blocking processing on invalid inputs.
  - Linked `AbortController` cancellation mechanics and safe teardown.
  - High-precision duration tracking (`performance.now()`) with non-negative bounds.
- **Memory & Resource Management (`lib/engine/blobRegistry.ts`)**:
  - Centralized `BlobUrlRegistry` for automated Object URL creation, tracking, and leak-free revocation.
  - Delayed revocation scheduling for asynchronous browser download dialog safety.
- **Transparent Web Worker Offloading (`lib/engine/workerRunner.ts`)**:
  - Worker pool abstraction supporting progress forwarding, postMessage transfers, cancellation termination, timeouts, and synchronous fallbacks.
- **Universal Tool UI Shell & Shared Primitives (`components/engine/`)**:
  - `UniversalToolShell.tsx`: Unified workspace shell supporting 100% in-browser tools and specialized canvas slots.
  - `ToolHeader.tsx` & `ToolPrivacyBadge.tsx`: Privacy badges ("100% Local • Browser-Only", "Offline Ready", "Network Opt-In") with WebMCP DOM attributes.
  - `ToolDropzone.tsx` & `ToolEditor.tsx`: Drag-and-drop file upload with MIME/size validation, paste from clipboard, load sample, and clear actions.
  - `ToolControls.tsx`: Declarative input parameter controls with dynamic conditional visibility (`when`).
  - `ToolProgressBar.tsx`: Accessible progress indicator (`aria-busy`, percentage, status label, elapsed timer, cancel button).
  - `ToolErrorBanner.tsx`: Accessible diagnostic error banner displaying line/column coordinates.
  - `ToolActionBar.tsx` & `ToolOutputPreview.tsx`: Copy, sanitized file download, and "Chain to Workflow" actions.
  - `CustomCanvasSlot.tsx`: Error boundary-isolated workspace slot for visual tools.
- **Full 300+ Tool Registry Adapter & Workflow Piping (`lib/engine/adapters/registryAdapter.ts`)**:
  - Zero-regression adapter `adaptToolToEngine` mapping all existing tool definitions from `config/tools.ts` to canonical contracts.
  - Dual-key resolution for legacy mismatched tool slugs (`MISMATCHED_SLUG_ID_MAP`, `resolveToolKey`).
  - WebMCP and Local stdio MCP descriptor serializers in `lib/engine/mcpBridge.ts`.
  - In-memory workflow chaining pipeline integration in `components/WorkflowBuilder.tsx`.
- **Testing & Verification**:
  - Centralized contract testing harness `describeToolContract` in `lib/engine/__tests__/contractHarness.ts`.
  - Registry-wide contract test `tests/engine/registryContract.test.ts` verifying all 300+ tools.
  - Component tests in `components/engine/__tests__/UniversalToolShell.test.tsx`.
  - 155 Vitest test files passing (6,480 tests, 0 failures).
  - Clean TypeScript verification (`npm run typecheck`, 0 errors).
  - Production build (`npm run build`) cleanly generating all 413 static pages.

## Station 26 — Policy Generators Station (`/stations/policy-generators`) — 2026-11-10

- **Station 26 Implementation**:
  - Created Station 26 at `/stations/policy-generators` with Lucide `Scale` mark and privacy notice.
  - Implemented 5 client-side policy generation tools running 100% in browser memory with zero server uploads:
    - `privacy-policy-generator`: GDPR, CCPA/CPRA, CalOPPA, and COPPA compliant privacy policy builder with cookie, analytics, and payment processing clauses.
    - `terms-and-conditions-generator`: Complete terms of service agreement builder with user accounts, IP ownership, arbitration, liability ceilings, and DMCA safe harbor.
    - `cookie-policy-generator`: EU ePrivacy Directive & GDPR Recital 30 cookie policy builder with 4-pillar taxonomy, inventory tables, and browser guides.
    - `disclaimer-generator`: Professional advice disclaimers (legal, financial, medical), FTC affiliate links, Amazon Associates disclosures, and warranty exclusions.
    - `refund-policy-generator`: Consumer return policy builder covering standard returns, all sales final, store credit, return shipping, restocking fees, and SaaS cancellations.
- **Multi-Format Export & Interactive Workspace**:
  - Live real-time preview panel supporting Formatted HTML, Markdown, Semantic HTML5, Plain Text, and JSON AST.
  - One-click copy to clipboard with visual confirmation and fallback.
  - Direct client-side file downloads (.md, .html, .txt, .json) with semantic filenames.
  - Browser-native Print and Save-to-PDF (`window.print()` with `@media print` clean isolation).
  - Four industry preset profiles (SaaS / Cloud Software, E-Commerce, Blog / Content, Mobile App) for instant one-click configuration.
- **WebMCP, Search & Navigation Integration**:
  - Registered all 5 policy tools in `lib/webmcp/dispatcher.ts` and `lib/webmcp/registry.ts` (`codestation_[slug]`) for AI agent automation.
  - Integrated smart detection pattern in `lib/workbench/detection.ts` for policy text triage.
  - Updated station counters across `config/site.ts`, `components/HomeSearch.tsx`, and `components/DocsRepo.tsx` (400+ tools, 26 stations).
- **Verification**:
  - 146 Vitest test suites (6,172 tests) passing with 100% success rate.
  - Strict TypeScript validation clean (`npm run typecheck`).
  - Next.js production build (`npm run build`) successfully generated all 413 static pages.

## Station 23 — Compression & Archive Station (`/stations/compression`) — 2026-11-09

- **Station 23 Implementation**:
  - Created Station 23 at `/stations/compression` with dedicated Archive icon and privacy notice.
  - Implemented 5 client-side tools running 100% in browser memory with zero server uploads:
    - `zip-extractor` (ZIP Extractor & Viewer): Drag & drop or picker, archive tree view, image thumbnail and text code preview, individual file download, and clean re-ZIP export.
    - `zip-creator` (ZIP Archive Creator): Multi-file/folder drag & drop queue, compression levels 0-9 (Store to Max), instant ZIP creation & download.
    - `gzip-compressor` (Gzip / Deflate Compressor): Raw text/binary compression, native browser `CompressionStream` with `fflate` fallback, Base64 output & `.gz`/`.zz` download.
    - `gzip-decompressor` (Gzip / Deflate Decompressor): Auto-detection of Gzip vs Deflate, Base64 or `.gz`/`.zz` file decompression in memory, UTF-8 text viewer with copy and binary download.
    - `tar-inspector` (TAR / TAR.GZ Inspector): POSIX and GNU TAR header parser, automatic gzip decompression, UNIX mode permissions, selective extraction, and one-click export to ZIP.
- **WebMCP & Metadata Integration**:
  - Registered all 5 compression tools in `lib/webmcp/dispatcher.ts` for AI agent execution.
  - Added full SEO, AEO, and GEO Schema.org schemas (`SoftwareApplication`, `HowTo`, `FAQPage`) and WebMCP DOM attributes.
  - Updated `AGENTS.md` with explicit tool slug conventions.
- **Verification**:
  - All 128 Vitest test suites (5,594 tests) passing with 0 errors.
  - TypeScript strict typecheck clean.
  - Static site generation passing.

## WebMCP Support & Comprehensive SEO/AEO/GEO Integration — 2026-11-09

- **Browser-Native WebMCP (Web Model Context Protocol)**:
  - Added native WebMCP support anchored on `document.modelContext` / `navigator.modelContext` with seamless polyfill fallback for browser AI extensions and web agents.
  - Built pure client-side execution dispatcher in `lib/webmcp/dispatcher.ts` providing 100% in-browser, zero-upload tool execution across all 22 stations.
  - Implemented `codestation_list_tools` for discovering, searching, and filtering all 380+ tools by station category and query.
  - Implemented `codestation_execute_tool` for universal parameter-driven execution of any Code Station utility.
  - Built `components/WebMcpBridge.tsx` to automatically register the active tool definition and schema on page load with clean unregister on navigation.
  - Added unit test suite in `lib/webmcp/registry.test.ts` (10 tests passing).
- **SEO, AEO & GEO Structured Optimization**:
  - Upgraded tool pages (`app/tools/[slug]/page.tsx`) with high-density multi-schema JSON-LD:
    - `SoftwareApplication` with `operatingSystem: "All (Web Browser)"`, zero-dollar offers, and `browserRequirements` declarations.
    - `HowTo` schema with actionable step-by-step guidance for Perplexity and Google AI Overviews.
    - `FAQPage` schema addressing functionality, privacy guarantees, and AI agent interoperability.
  - Added declarative agent markup on tool containers (`data-webmcp-tool`, `data-webmcp-category`, `data-webmcp-slug`).
  - Updated `AGENTS.md` with explicit mandatory rules enforcing WebMCP support, SEO, AEO, and GEO standards across all future tool development.
- **Verification & Quality**:
  - All 125 Vitest test suites (5,562 tests) passing with 0 failures (`npm test -- --run`).
  - TypeScript strict typecheck clean with 0 errors (`npm run typecheck`).
  - Next.js production build (`npm run build`) generating all 385 static routes with 0 errors.

## Station Architecture Reorganization & Converters Station Integration — 2026-10-11

- **Dedicated Audio Station**:
  - Created `/stations/audio` station housing `audio-trimmer`.
  - Built Web Audio API client engine with waveform peak calculation, precise second-level time formatting, and high-fidelity 16-bit stereo/mono PCM WAV encoder.
  - Implemented interactive HTML5 canvas waveform visualizer, playback loop preview, and export controls.
- **PDF Station Signature Pad**:
  - Relocated `signature-pad` (Digital Signature Pad) from QR & Barcode to PDF Station (`/stations/pdf`).
  - Added smooth canvas pen drawing, stroke width and color selectors, clear/undo actions, and transparent or white PNG exports.
- **QR & Barcode Station Streamlining**:
  - Streamlined `/stations/qr-barcode` to purely focus on QR Code Generator, QR Code Reader, and Linear Barcode Generator.
- **Converters Station Integration**:
  - Added format conversion capabilities across stations to `/stations/converters`:
    - PDF family: `images-to-pdf`
    - Network family: `ipv4-to-ipv6`
    - Code family: `html-to-jsx`, `svg-to-jsx`, `docker-run-to-compose`
  - Updated category definitions and conversion registry tests.
- **Station Registry & Quality**:
  - Updated `config/stations.ts` to 22 active stations.
  - All 124 Vitest suites (5,552 tests) passing with 0 errors.
  - TypeScript strict check clean; production Next.js build generating all 385 static routes.

## Code Station Universal Utility Expansion (Phases 1-5) — 2026-10-10

- **Phase 1: Mass Traffic Anchors (PDF & QR/Barcode Suite)**:
  - Added 5 local PDF manipulation tools (`pdf-merge`, `pdf-split`, `pdf-rotate`, `pdf-page-delete`, `pdf-page-extract`) powered by `pdf-lib` with 100% in-browser security, zero cloud telemetry, drag-and-drop page reorganization, and download management.
  - Added 3 QR and Barcode tools (`qr-generator`, `qr-scanner`, `barcode-generator`) supporting URL, text, WiFi, and vCard types, PNG/SVG export, live canvas-based camera/upload scanning with `jsqr`, and Code128 / EAN13 barcode symbologies.
  - Added dedicated `/stations/pdf` and `/stations/qr-barcode` station landing hubs.
- **Phase 2: Code Generation Powerhouse**:
  - Added 8 code generators: JSON to TypeScript, Zod schema, Go Struct, Python Pydantic v2, Rust Serde struct; SQL DDL table to TypeScript; HTML to JSX; SVG to React component.
  - Added dedicated `/stations/code-generation` hub with real-time conversion and copy-ready syntax highlighting.
- **Phase 3: Network, DevOps & Cloud Engineering**:
  - Added 8 network and cloud tools: Subnet & CIDR calculator, IPv4 ⇄ IPv6 converter, X.509 certificate inspector (ASN.1 DER/PEM parser), TCP/UDP common port directory, `.gitignore` builder with curated multi-language templates, multi-stage `Dockerfile` generator, `docker run` to `docker-compose.yml` converter, and SemVer comparator.
  - Added dedicated `/stations/network-devops` hub.
- **Phase 4: Frontend & Visual CSS Playground**:
  - Added 6 visual CSS utilities: interactive CSS Grid builder, Flexbox sandbox, CSS keyframe animation generator, frosted-glass Glassmorphism maker, Clip-path polygon generator, and cross-browser custom scrollbar styling studio.
  - Added dedicated `/stations/frontend-css` hub.
- **Phase 5: Technical Developer Math Station**:
  - Added 7 developer math engines: Bitwise calculator (AND, OR, XOR, NOT, shifts across 64-bit binaries), IEEE-754 floating-point visualizer, Two's complement calculator, arbitrary-precision BigInt algebra, matrix math (addition, subtraction, multiplication, determinant, transpose), number theory (GCD, LCM, prime factorization), and fraction ⇄ decimal converter.
  - Resolved and activated `/stations/developer-math` hub.
- **System & Quality**:
  - 121 Vitest test suites (5,543 tests) passing with 100% success rate.
  - Next.js production build prerendering 383 static routes and generating offline bundle (168 assets, 5.8MB).
  - TypeScript strict typecheck passing cleanly with 0 errors.

## Code Station MCP v1.2.0 & Killer Pro Suite — 2026-10-09

- Published `codestation-mcp@1.2.0` to npm under `tejreddym`.
- Added 4 high-utility developer tools across local CLI and MCP server:
  - `curl-to-code` (`npx codestation-mcp curl` / `codestation_curl_to_code`): Universal generator producing TypeScript fetch/axios, Python requests, and idiomatic Go `net/http`.
  - `env-audit` (`npx codestation-mcp env` / `codestation_env_audit`): Secret leak scanner detecting live Stripe, AWS, OpenAI, GitHub PAT, private keys, and synchronizing with `.env.example`.
  - `mock-data` (`npx codestation-mcp mock` / `codestation_mock_data`): Realistic mock dataset and SQL INSERT seeder for users, products, orders, and custom schemas.
  - `git-conflict` (`npx codestation-mcp conflict` / `codestation_git_conflict`): Automated Git merge conflict parser and resolver supporting `ours`, `theirs`, and `both`.
- Redesigned `/pro` page with rich Tactile Technical perks showcase, live terminal preview, 15 MCP tools catalog, comparison matrix, and FAQ grid.
- Added tactile ASCII Pro badge when running CLI in Pro tier.
- Updated documentation across `/docs`, `docs/MCP_SERVER.md`, and package README.
- Added comprehensive Vitest unit tests in `lib/tools/curl-to-code.test.ts`, `lib/tools/env-audit.test.ts`, `lib/tools/mock-data.test.ts`, `lib/tools/git-conflict.test.ts`, and `mcp/server.test.ts`.

## Razorpay Standard Web Checkout Integration — 2026-10-09

- Integrated official `razorpay` Node SDK for order creation and HMAC-SHA256 signature verification.
- Backend order creation endpoint `POST /api/create-order` creates orders in INR with validation (>= 100 paise).
- Backend verification endpoint `POST /api/verify-payment` verifies HMAC-SHA256 signatures with timing-safe comparison, generating Pro license keys directly upon payment and saving their one-way SHA-256 hash in Cloudflare KV.
- Frontend Razorpay Standard Checkout in `components/ProSubscriptionManager.tsx` loads `checkout.js`, handles modal dismissal and payment failure notifications, and displays newly issued keys with one-click copy.
- Added environment variable configuration in `.env`, `.env.local`, and `.env.example`.
- Added unit test suite in `lib/razorpay.test.ts`.

## Code Station Local MCP Server & Pro Licensing — 2026-10-09

- Built `codestation-mcp` CLI supporting the Model Context Protocol (MCP) over `stdio`.
- Exposes 20 core tools directly to AI assistants (Claude Desktop, Cursor, Antigravity) running locally with zero network latency and 100% privacy.
- Introduced dual-tier model: Free tier with unlimited standard tools, and Pro tier priced at ₹199/month (or ₹999 lifetime) in India, $2.99/month (or $19 lifetime) globally.
- Implemented **login-free** purchase architecture: users receive an instant cryptographic key (`CS-PRO-XXXX-XXXX-XXXX`) without passwords or accounts.
- Security: Raw keys are never stored on the server; only a **one-way SHA-256 hash** is saved in Cloudflare KV alongside validity and expiry metadata.
- Added API endpoints: `POST /api/v1/license/verify` and `POST /api/v1/license/create`.
- Added dedicated login-free upgrade page at `/pro` with interactive key generation and status verifier.
- Implemented offline-first license verification caching in `~/.codestation/license.json` with fallback grace modes.
- Added automated unit test suites in `mcp/server.test.ts` and `lib/license/license.test.ts`, and documentation in `docs/MCP_SERVER.md`.

## Commit SITE_INDEXING runtime variable — 2026-10-08

- Declared `SITE_INDEXING=index` in `wrangler.jsonc` `vars` so the Worker
  runtime receives it without a separate dashboard step. `robots.txt` and
  `sitemap.xml` now serve the indexing-enabled responses on every deployment.
- Updated `docs/CLOUDFLARE_DEPLOYMENT.md` to reflect the committed variable.
- Build variables still require `SITE_INDEXING=index` alongside
  `NEXT_PUBLIC_SITE_URL` for page metadata baked during the Next build.

## Adsterra advertising integration — 2026-10-08

- Added production-only, opt-in Social Bar, Popunder, and Native Banner loading
  with a centralized configuration, exact public switches, stable
  `next/script` IDs, preserved `data-cfasync="false"`, and no fake Popunder
  interaction hooks.
- Added one responsive homepage Native Banner container between the showcase
  and station directory. Blocked or failed third-party scripts leave the app
  usable, and the Native Banner is contained with reserved space to reduce
  layout shift.
- Added focused gating/deduplication tests and [docs/ADVERTISING.md](docs/ADVERTISING.md).
  All switches remain disabled by default. Owner consent, privacy, regional,
  and advertising-account review is required before production enablement; no
  deployment was made for this integration.
- Verification: **5,348 tests / 96 files**, typecheck, and a 328-page
  production build passed. Lint completed with the existing warnings. A
  temporary all-enabled production build/server smoke was followed by an
  explicit all-disabled final build.

## Cloudflare Workers deployment preparation — 2026-10-08

- Added the official `@opennextjs/cloudflare` adapter and Wrangler setup for the
  existing Next.js 15 app: `wrangler.jsonc`, `open-next.config.ts`, local
  Worker environment example, static asset caching headers, and standard
  preview/deploy/upload scripts.
- Added publication exclusions for dependencies, build output, local
  environment files, generated offline metadata, private workspace metadata,
  and local logs. Added `docs/CLOUDFLARE_DEPLOYMENT.md` with Workers Builds,
  environment-variable, domain, and release instructions.
- Added `.nvmrc`, package toolchain metadata, a GitHub Actions checks workflow,
  and `npm run cf:verify` for repeatable local Worker preview smoke checks.
- Declared the production `codestation.in` custom domain and smart placement
  in `wrangler.jsonc` after the first successful Workers Builds deployment
  reported those settings as dashboard-only overrides.
- No local Cloudflare account login or DNS/domain change was performed; the
  Workers Builds production deployment was completed separately after this
  repository preparation. Indexing remains an explicit account-side decision.

## Brand-colored illustrated theme toggle — 2026-10-07

- Recolored the existing hand-drawn sun/moon toggle with lime, ivory, charcoal and lilac; retained its recognizable frame, clouds, stars and dots. Motion settles after a short pass. Added a clear focus ring and preserved a 44px mobile touch height.
- Native button behavior, saved/system theme preference and initialization remain unchanged. No dependencies, external assets or tool changes.
- Nine theme tests, typecheck and production build passed (328 static pages); lint completed with 14 existing warnings. Browser checked keyboard switching, persistence, mobile navigation and 320/390/1440px layouts; no console errors. Full suite and live OS reduced-motion were not rerun/tested. [Details and screenshots](docs/theme-toggle/README.md).

## SVG brand kit — 2026-10-07

- Created the requested dark/light transparent icon, horizontal logo, two-line Code/Station logo and text-only SVG pairs, preserving the existing header identity. Added vertical, monochrome, adaptive favicon, ICO, Apple/PWA/maskable and social exports, plus 1×/2×/3× PNG lockups and 16–1024px icons.
- Kit: **29 SVG / 87 PNG / 2 ICO**, **1,588,140-byte ZIP**, all under `public/brand/`. SVG lettering is outlined and font-independent. Local visual catalogue: `public/brand/index.html`; generator: `scripts/generate-brand-assets.mjs`. No new dependencies or application configuration changes.
- Validated SVG structure, PNG dimensions/transparency, opaque platform canvases, maskable safe area, ICO frames and ZIP integrity. Browser preview checked both themes and actual small sizes; no preview errors. Full app tests/build not rerun for this asset-only task. See [docs/BRAND_ASSETS.md](docs/BRAND_ASSETS.md).

## Workbench features and Smart Detection — 2026-10-07

- Implemented favorites/recent tools, global keyboard search, local clipboard suggestions with configurable single-match handoff, connected data workflows, input-free recipe links, PNG batch conversion/ZIP, targeted help, optional offline starter pack and feedback drafts to the owner-approved `hello@codestation.in`.
- Six new public pages; 295 existing tools and 15 stations retained. Sitemap now has **323** canonical `https://codestation.in` pages, all verified HTTP 200 locally. Fixed the JSON station ID/slug lookup discrepancy. Tool controls, engines, canonical routes, converter sessions and theme mechanism remain intact. No ads, new station or runtime dependency.
- **5,341 tests / 93 files passed**, typecheck and build passed (**328 static pages**); lint passes with 14 existing warnings. Offline JSON/text processing was verified with the server stopped after fixing encoded dynamic-route cache paths. Final focused suite passed all 42 new tests. Desktop/mobile theme screenshots and detailed limits are recorded in [docs/WORKBENCH.md](docs/WORKBENCH.md) and [release evidence](docs/workbench-release/index.html).
- Final optional pack: 142 code files / 4,831,438 raw bytes plus page shells. Only JSON Formatter and Text Counter are supported offline. Clipboard automation varies by browser; installation and completed ZIP bytes were not independently verified. No deployment or indexing change. Production preview at localhost:3000; stop it before rebuilding or switching to development.

## Sitemap public URLs — 2026-10-07

- Configured the user-confirmed `https://codestation.in` origin in `.env.local` and `.env.example`. The existing registry-driven `/sitemap.xml` now emits **317 unique canonical page URLs**: home, tools directory, 15 stations, 295 tools and five information pages. Query variants, redirects and pending stations remain excluded; indexing opt-in is unchanged.
- Added `app/sitemap.test.ts` to compare sitemap coverage against static page files and authoritative registries, validate uniqueness/domain and check exclusions/unsafe-origin handling. Six sitemap/site tests and typecheck passed. The running local endpoint returned HTTP 200 `application/xml`; parsed XML confirmed all 317 URLs use the confirmed domain. No deployment performed. Production builds must receive `NEXT_PUBLIC_SITE_URL=https://codestation.in`.

## Site-wide editorial redesign — 2026-10-07

- Extended the homepage’s ivory/charcoal/lime identity to all 15 stations, 295 tool routes, grouped all-tools directory and five information pages. Added a category jump index, compact ruled tool rows, original bracket/category artwork, focused workspace headings, neutral panel headers, lime actions, offset reading layouts and compact shared footer.
- Preserved native controls, validation, processing engines, source/session state, theme mechanism, registries, routes, metadata, legal text and package files. No dependencies or animation JavaScript. New SVG: **712 raw / 327 gzip bytes**. Developer Math stays pending.
- Verification: **5,293 existing tests + 3 new directory tests passed**; typecheck and production build passed (322 static pages); lint completed with existing warnings. **316 non-homepage routes return 200**. Browser checked search/filter/reset, keyboard jumps, mobile menu, theme persistence, JSON formatting/Copy, image conversion with source retention and native controls, and unchanged red color preview.
- Reviewed 320/390/768/1024/1440 widths and a short laptop viewport. Saved 32 matched before/after screenshots across four page types in both themes. Known pre-existing JSON station count discrepancy (46 headline/40 catalog) remains; OS reduced-motion, zoom, physical touch and full network trace were not tested. Download request status worked but saved-file observation timed out.
- Design: [docs/SITE_DESIGN.md](docs/SITE_DESIGN.md). Evidence: [docs/site-redesign/VERIFICATION.md](docs/site-redesign/VERIFICATION.md). [Screenshot gallery](docs/site-redesign/index.html). User’s follow-up supersedes the prior homepage-only stop instruction. No new station, Git commit or deployment.

## Homepage reinvention — 2026-10-07

- Replaced the homepage composition with a centered editorial hero and native search, original Station Assembly SVG, compact quick links, three illustrated showcases, a registry-driven ruled station index, processing note and lime wordmark footer. All 15 stations and existing counts/routes remain; Developer Math is pending.
- Added scoped ivory/charcoal/lime tokens and an 800ms CSS-only entrance with reduced-motion rules. Four decorative SVGs measure **5,635 raw bytes / 1,472 gzip bytes**. No dependencies, fonts, engines, routes, providers, search algorithms, input types or theme persistence changed.
- Checks: **5,293 tests / 87 files passed under Node 22.19.0**; typecheck and production build passed; lint completed with existing warnings. All **30 distinct homepage destinations** return HTTP 200. Contrast, canonical links and decorative semantics verified with `scripts/verify-homepage.mjs`.
- Browser: inspected 320, 390, 768, 1024 and 1440 widths, including 1024×600; verified search/no-results/Clear, keyboard link selection and focus, mobile Menu/Close/Stations anchor, theme and refresh, and JSON formatting/Clear. Image route retains native file/number/select controls. Production browser recorded no console errors. Matched before/after desktop and mobile screenshots cover both themes.
- Limitations: live OS reduced-motion, browser zoom, physical touch, full network trace and cross-browser/screen-reader testing were not performed. Asset-origin/source checks found only local homepage assets; this is not a network-capture claim. Initial Node 25 test run had nine unchanged theme-test storage failures; documented Node 22 passes all tests.
- Design/reference/motion details: [docs/HOMEPAGE_DESIGN.md](docs/HOMEPAGE_DESIGN.md). Evidence and detailed check boundaries: [docs/homepage-redesign/VERIFICATION.md](docs/homepage-redesign/VERIFICATION.md). No Git repository or deployment. Stop after homepage work; no new station was started.

## Unreleased — Complete visual enhancement — 2026-10-06

- Redesigned Code Station presentation across the homepage, all-tools directory, shared station landings, tool-page shell, specialized workspace panels, cards, native controls, supporting pages, and responsive layouts.
- Added semantic slate/mint/amber light/dark tokens, concise typography hierarchy, content-driven grids, proportional mobile catalog actions, station abbreviations/descriptions, clearer input/output surfaces, and shared visual documentation in `docs/UI_VISUAL_STANDARD.md`.
- Preserved routes, registry identities, input types/attributes, defaults, handlers, validation, converter sessions, theme storage, metadata, sitemap, robots, legal wording, and processing/network boundaries. Removed only an unsupported homepage shortcut hint.
- Final automated checks passed: **5,289 tests / 86 files**, typecheck, production build; lint completed with existing warnings. Representative clean production browser renders passed at 310px for homepage, Cron station, JSON Formatter, and About. Full desktop/dark/interaction/workflow browser acceptance remains open.

## Unreleased — Homepage and site foundations — 2026-10-06

- Standardized all 15 implemented station landings on the shared registry-driven layout with scoped local search, clear/reset/no-result states, accurate deduplicated counts, category filters where applicable, canonical cards, breadcrumbs, and related navigation.
- Reworked the homepage with global search, deliberate quick access, station directory, local-processing boundary disclosure, pending Developer Math labeling, and shared responsive header/footer navigation while preserving converter sessions and the illustrated theme toggle.
- Added About, provisional Privacy and Terms, Licenses, Site Directory, generated third-party notices plus a repeatable notice script, and origin-gated XML sitemap/robots behavior. Missing operator/legal/contact/license/provenance facts remain explicitly unresolved; no deployment was claimed. Live browser interaction remains incomplete.

## Unreleased — Converters Station

- Added canonical converter discovery at `/stations/converters`, category/search filters, and three lazy numeric converter routes: Unit, Temperature, and Number Base.

All notable changes to this project are recorded here.

## Unreleased

### Converters Station — 2026-10-06

- Added canonical `/stations/converters` discovery with category/search filters and no duplicate tool identities or alias URLs.
- Added Unit, Temperature, and Number Base converters with bounded local engines, verified unit catalogs, absolute-zero validation, exact BigInt bases 2–36, source-preserving controls, guarded Swap, Copy, and Clear. Full automated verification passed **5,282 tests / 83 files**, typecheck, lint with existing warnings, and production build; live browser verification remains open.

### Color & CSS Station — 2026-10-06

- Added exactly seven local Color & CSS tools and `/stations/color-css`: shared sRGB color parsing/conversion with alpha, picker, HSL palette relationships, WCAG text contrast compositing, CSS gradient, box-shadow and border-radius generators.
- Integrated Color Converter with the shared capability registry/session; kept CSS generators specialized. Automated verification passed **5,239 tests / 77 files**, typecheck, lint with existing warnings and production build; live browser acceptance remains pending.

### Smart Converter Architecture — 2026-10-06

- Added permanent `SMART_CONVERTER_STANDARD.md`, all-station audit, metadata-only capability registry and root memory-only converter sessions.
- Upgraded genuine Image, Spreadsheet, JSON & Data and Markdown converter families with compatible Output Format selection, route synchronization and original-source preservation. Recorded existing Encoding/Text/SQL/API capabilities while keeping specialized stations unchanged.
- Added stale-result/source cleanup and safe direct-test navigation fallbacks. Final typecheck, **5,208 tests / 74 files**, lint with warnings only, production build and HTTP route smoke passed; live route-boundary/download/visual/console acceptance remains open.

### Image, Spreadsheet and Markdown — 2026-10-06

- Added Image station (28 genuine local workflows with AVIF encoder gating), Spreadsheet station (20 local XLSX/CSV/TSV/JSON workflows with dynamic ExcelJS and ZIP bounds), and Markdown station (18 local parser/preview/conversion/extraction/generator/statistics workflows).
- Preserved tactile themes, route metadata, station discovery, pair links, inert output handling and privacy boundaries. No user content is uploaded or sent to analytics. Image, Spreadsheet and Markdown live-browser processing remains explicitly unverified.
- Final repository checks passed: typecheck, **5,205 tests / 72 files**, and production build. Lint remains blocked by the existing interactive missing ESLint configuration; browser workflow/visual/console gates remain open.

### Image — 2026-10-05

- Added28 local workflows and searchable `/stations/image` with one reused canonical favicon route; gated out unverified AVIF output encoders. Added bounded native raster operations, static-SVG sanitizer, source formatter/minifier, image Base64/DataURI, actual EXIF fields and approximate palettes.
- Added linked aspect sizing, keyboard/pointer cropper, verified output signatures and stale/object URL cleanup. No dependency/global theme/privacy sink added. Typecheck and265 focused tests passed; live processing remains unverified after browser panel blocked input. Audit: `docs/IMAGE_STATION.md`.

### API Station — 2026-10-05

- Added16 exact-contract API tools and searchable `/stations/api`, central registry, paired cURL/Fetch routes, station navigation and factual tool metadata.
- Added bounded non-executing cURL/static Fetch converters, Axios/Python code, ordered HTTP headers/query/body serializers, typed JSON body builder, inert response source formatting, native executable GraphQL format/build/variables and UTF-8 Basic/Bearer header tools. Reused existing JSON/`saxes`; no dependencies added.
- Added explicit direct-browser API Request Tester with cancellation/stale guards, response text/status/exposed headers/client elapsed timing and network/CORS explanations. No proxy, TLS bypass, automatic requests/retries, secret telemetry/storage or executable returned markup.
- Typecheck,4,582 tests/55 files,220-tool/231-page build and16-page production markup plus nine-station route regression checks passed. Standalone lint and full browser workflow/visual/console acceptance remain open. Audit: `docs/API_STATION.md`.

### Web Station — 2026-10-05

- Added exactly 21 local Web tools and searchable `/stations/web`, central registry/SEO metadata, paired URL/query navigation and sitemap entries.
- Added bounded native URL/query/fragment/path/percent inspection, curated HTTP/MIME/header references, heuristic UA parsing, inert escaped metadata/social generators, canonical/robots/sitemap/manifest generation and HTML entity lookup.
- Added browser-local raster-to-PNG favicon processing with aspect-ratio-preserving transparent canvas fit, supported-size validation, object-URL cleanup and `.png` download. No URL fetching, uploads, proxy, storage, analytics content or external image requests.
- Added accessible structured editors, exact Copy/Clear actions, local `.txt`/`.xml`/`.webmanifest` downloads, privacy/error/warning states and Web-specific tests. Typecheck, **4,058 tests**, and production build passed; lint remains blocked by the existing missing configuration and full live-browser acceptance remains open. Documentation: `docs/WEB_STATION.md`.

### SQL & Database Station — 2026-10-05

- Added17 exact-contract tools and searchable `/stations/sql-database`, central registry/type/dialect metadata, related navigation and sitemap, preserving other station destinations/global theme.
- Added lazy `node-sql-parser@5.4.0` and `sql-formatter@15.9.0`, shared dialect/identifier/literal/conditions, strict local INSERT conversions, native DDL/PK/FK extraction, typed query builders and declared-only accessible SVG/text ER diagram. No SQL execution or database connections.
- Added local URI/ADO.NET connection tools with masked source/password results and credential parameter redaction; exact Copy/Clear and CSV-only download. Heavy parsing/conversion uses cancellable15-second workers with resource limits and no server fallback.
- `npm ci`, typecheck, **3,420 tests**, build and all17 production routes/four-dialect compiled examples passed. 129 protected sources/all166 prior tool entries unchanged; Cron discovery test expectations updated only. Lint and full live-browser acceptance remain open. Documentation: `docs/SQL_DATABASE_STATION.md`.

### Cron reference calendar/clock follow-up — 2026-10-05

- Reused `DateTimePicker` for Cron Next Run with opt-in UTC absolute-instant edits, accessible calendar/clock and manual offset input. Default shared-picker behavior remains unchanged; no dependencies added.
- Added Current date and time: every click refreshes the ISO reference from the device clock without changing the schedule timezone. Picker edits/current actions invalidate results and cancel pending work; Clear resets/closes the picker. Narrow popup styling is station-scoped.
- Typecheck, 2,978 tests, production build and updated Cron production checks passed. All 49 Cron UI tests also passed under America/New_York. Live picker acceptance and existing lint gate remain pending.

### Cron Station — 2026-10-05

- Added six exact-contract Cron tools and searchable `/stations/cron` using existing tool cards/icon/theme. Derived station registry, homepage link and sitemap preserve other station destinations.
- Added native browser-local five-field Unix parsing plus explicitly supplied seconds-first extension, field interpretation, first-error validation, deterministic Human↔Cron, selected IANA next occurrences and exact elapsed duration. Vixie day semantics, skipped gaps and both repeated instants are documented; no job execution or dialect mixing.
- Added required cancellable ten-second worker for Next Run, resource/search bounds, exact Copy/Clear, stable hydration/accessibility and monospace responsive results. No dependencies or global design changes.
- Typecheck, 2,971 tests, production build, six production routes/emitted-worker examples and timezone/DST/leap vectors passed; 112 protected hashes and all 160 prior tool entries unchanged. Browser dark/light/toggle checks are partial; full acceptance and existing lint remain pending. Audit: `docs/CRON_STATION.md`.

### Text Station contract correction

- Implemented all 31 exact-contract Text routes in a dedicated lazy workspace with structured Copy/Clear results, two reciprocal directional pairs, factual metadata and the canonical whitespace-free character-counter redirect. Generators have only their specified amount/length and unit fields.
- Corrected grapheme counting/reversal, line-content/terminal-newline preservation, literal Find & Replace, extraction occurrences/counts, NFC/LF normalization, BOM interpretation and unit-specific generator counts. Fixed public Regex Line Extractor dispatch without changing other stations.
- Added bounded local processing, mandatory timed regex/diff workers, lazy dependency-free LCS diff, readable change labels/pagination and stale-result guards. No new dependencies, uploads, telemetry or global theme edits.
- Typecheck, 2,676 tests, production build, 31 production pages/emitted-worker examples and actual regex timeout/recovery passed. Scope hashes/catalog entries unchanged; lint and live-browser acceptance remain blocked. Details: `docs/TEXT_STATION.md`. Documentation completed 2026-10-05.

### Date & Time contract correction

- Corrected all 17 public tools to exact inputs/results and native date/time controls. Canonical `/tools/unix-timestamp-converter` has a permanent legacy redirect; reciprocal date/timestamp routes have specific metadata, examples and structured output.
- Added supplied-date generation, strict unit/offset parsing, consistent local signed differences, automatic undated midnight rollover, six date formats, Sunday-start weeks, explicit weekend/holiday business counting and fixed-convention two-date age calculation. Removed unrelated controls and downloads.
- Added lazy contract engine using existing native Date/Intl IANA helpers, exact BigInt decimal timestamp parsing and explicit DST gap/fold errors. No new dependencies; shared pickers, global theme and other stations preserved.
- Typecheck, 2,141 tests, production build, all 17 production pages and compiled-engine examples passed. Added/updated contract, edge-case, dark/light DOM, keyboard, clipboard and hydration checks. Lint missing config and live browser website-access review remain blockers.
- Rewrote `docs/DATE_TIME_STATION.md` for current semantics, limits and pending browser acceptance; updated project status/handoff/TODO.

### Regex Station contract correction

- Isolated all nine Regex routes in `RegexWorkspace` with exact controls, structured match/capture/flag/split results, 50-item pagination, exact Copy, complete Clear, stable IDs and scoped factual metadata. Added no dependencies.
- Corrected implicit global replacement, single-result testing, missing `d`, silent input/result truncation, flag normalization, group definitions/null values and native split semantics. Replaced unrelated builder presets with the specified mode/quantifier/case controls; Flag Tester now runs eight independent configurations.
- Added mandatory disposable workers for user regex execution, 1,500 ms timeout/cancellation, bounded output preflight and explicit resource errors. No unsafe main-thread fallback or downloads; no user-content logs/storage/telemetry.
- Added 357 Regex tests and `scripts/verify-regex.mjs`. Typecheck, 1,925 tests and production build passed; nine production routes and emitted-worker examples plus actual pathological-regex thread termination/recovery passed. Lint missing config and live-browser acceptance remain blocked.
- Updated `docs/REGEX_STATION.md`, status and handoff. Preserved other stations/global theme, 151 non-Regex metadata entries and legacy Regex consumers.

### Added

- Dedicated Security & Crypto station for all 22 specified routes, exact fields/results, per-output Copy/Clear, local worker cancellation, Security-only purpose/usage content and three legacy redirects.
- Shared native CSPRNG/Web Crypto engines and lazy local MD5 compatibility code; no new dependencies. Added 233 Security tests and `scripts/verify-security.mjs` for production routes and emitted-worker verification.
- `docs/SECURITY_STATION.md` with per-tool corrections, limits, privacy semantics, executed checks and the pending real-browser acceptance checklist. Typecheck, 1,568 tests and production build passed; lint/browser remain blocked.

### Corrected — Security & Crypto

- UUID v4/v7 layouts, password mandatory-class coverage, inclusive safe-integer random ranges/counts, unbiased alphabet sampling, token byte lengths and generic key-size outputs.
- Exact SHA/HMAC/checksum algorithms, lowercase digests/uppercase CRC32, strict UTF-8 input handling, case-sensitive trimmed hash comparison, bounded local file hashing and released selection/state.
- Category-model entropy and bounded local password-strength patterns; truthful algorithm/security notices, stable hydration IDs and unwrapped scrollable hash outputs. Other stations/global theme preserved.

### Earlier additions

- Dedicated Encoding station with 35 exact-contract routes, 17 directional pairs, seven legacy redirects, labeled multipart JWT/Data URI output, and route-specific canonical/purpose/usage content.
- Lazy HTML5 entity and IDNA tables (`entities`, `tr46`), strict shared byte/Unicode helpers, selective cancellable workers, and 472 Encoding regression/UI/hydration/registry/worker tests.
- `scripts/verify-encoding.mjs` for production route/metadata/assets and compiled-worker verification.
- Dedicated JSON & Data workspace for the 46 specified routes, JSON Unescape, registry-derived canonical aliases, local worker cancellation/timeouts, exact contract metadata, related links and concise station-only purpose/usage content.
- JSON/Data regression, UI, hydration, registry/metadata and worker lifecycle tests; interpretive JSON Schema, strict XML (`saxes`) and TOML (`smol-toml`) parsers.
- Integrated open-source `react-calendar` and `react-clock` components with custom Tactile Technical dark/light theme styling.
- Added `CalendarPicker` with `DD MM YYYY` formatted input, decade/century drill-up navigation, and quick today/clear actions.
- Added `TimePicker` featuring an analog clock dial with hour/minute/second hands, steppers, and quick time presets.
- Added unified `DateTimePicker` featuring dual Calendar and Clock tabs with live instant synchronization.
- Connected open-source Date, Time, and DateTime pickers to all date/time entry inputs across `DateTimeStation`.
- Sixteen Date & Time tools with IANA zone conversion, explicit seconds/milliseconds, device-clock snapshots, date/time differences, relative time, numeric format conversion, epoch conversion, ISO weeks, leap years, weekend-only business days, and calendar age.
- Date/time helper, registry, and UI regression tests using dev-only Testing Library/jsdom; existing Unix Timestamp Converter retained.
- Initial Next.js App Router foundation for Code Station.
- Central tool registry, searchable catalog, SEO routes, robots, and sitemap.
- Local-first JSON, Base64, URL, UUID, password, timestamp, and text tools.
- Expansion batch 1: JSON/YAML/CSV converters, JSON diff/tree viewer, JWT decoder, HTML/Unicode/hex tools, SHA-256/SHA-512, random strings, and Regex Tester.
- JSON/Data batch: JSON Schema Generator, JSONPath Tester, JSON Lines Formatter/Validator, and JSON ↔ JSON Lines directional tools.
- Completed the JSON/Data station expansion: schema validation, JSON escape/sort/array transforms, structure/statistics analysis, CSV/TSV operations, JSON/XML/TOML conversion, YAML utilities, and XML utilities.
- Added the Encoding Station expansion: binary, ASCII, Base32, Base58, Base64URL, Data URI, HTML entity, Unicode escape, URL component, Punycode, hexadecimal, and octal conversions.
- Added Security Station tools for legacy MD5/SHA-1, SHA-384, HMAC, CRC32, checksums, hash comparison, local file hashes, entropy, password strength, UUID parsing, ULID/NanoID, and secure random values.
- Expanded Regex Station with eight dedicated tools, worker timeouts, safe highlighting, capture/group inspection, replacement previews, flag controls, and split testing.
- Improved generator UX: random numbers use explicit start/end fields with empty start defaulting to zero; passwords show entropy and a strength meter.

### Fixed

- Encoding alphabet/padding/trailing-bit validation, fatal UTF-8/BOM preservation, ASCII/code-point/byte boundaries, uppercase hex, surrogate escapes, complete HTML references, non-verifying JWT parts, Data URI metadata and IDNA validation.
- Replaced Encoding's hidden in-place directions with complete route-synchronized pages; removed irrelevant generic controls/output metadata. Fixed a production-minifier regression in the Unicode escape example.
- JSON/Data field/output mismatches: removed unrequested settings; corrected complete JSON string literals, physical JSONL records/errors, recursive comparisons/key ordering, schema inference/validation, JSONPath, and interactive tree/structure/statistics.
- Strict CSV quoting/rectangular validation, safe nested values and HTML/Markdown output, selected-column analysis, all nine filters, dedupe/reorder headers and delimiter-aware TSV escaping. Corrected YAML/XML/TOML parsing instead of permissive data-changing fallbacks.
- Directional JSON/Data routes, examples, CTA/output labels, extensions and canonical metadata now follow the URL. Six legacy aliases use config-level permanent redirects.
- Linked every breadcrumb segment on tool/catalog pages, with encoded station filters and accessible current-page markers.
- Theme-root hydration warning from prepaint theme selection; safe theme storage access in restricted browsers.
- Date & Time heading, label, hint, and picker ID hydration drift using explicit tool-scoped field identifiers. Added SSR/hydration regression coverage while preserving calendar/clock controls.
- Date/time format precision for leading-zero milliseconds and business-day same-date endpoint defaults during the new station's validation.
- Fixed UUID and password generation in browsers by using a `Uint8Array` with Web Crypto.
- Added distinct generator interfaces with password length/count/character options and UUID quantity controls.

### Changed

- Lazy Date & Time/legacy-workbench client boundaries; no new processing code added to the generic tool dispatcher and no new runtime dependency.
- Project guidance and architecture now describe the implemented app and actual lint/audit/visual-check gaps rather than an empty scaffold.
- Added the first Code Station Tactile Technical design system pass: warm light/dark tokens, physical controls, station category language, responsive micro-illustration, focus states, and reduced-motion handling.
- Replaced the generic theme treatment with the supplied illustrated Sun/Moon theme instrument, including sketch displacement, clouds, moon spots, stars, shooting stars, meteor, aurora, and comets.
- Expanded Text Station with case conversion, duplicate/sort/reverse/clean line tools, prefix/suffix, find/replace counts, unified/side-by-side diffs, slug/lorem/random generators, extractors, regex line filtering, normalization, tabs/spaces, line endings, BOM, sentence, paragraph, and no-space character tools.
