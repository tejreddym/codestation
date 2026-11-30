# Project Status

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

## Product Differentiation Review — 2026-11-30

- Reviewed current capabilities and primary CyberChef/DevToys/IT-Tools documentation. Local processing, recipes and detection are shared category features; the proposed positioning centers on connected developer work, setup portability and supported AI-client access.
- Recorded current claim boundaries, stale comparison-copy gaps, candidate USPs and scoped MVPs in [Product Differentiation](docs/PRODUCT_DIFFERENTIATION.md). Candidate features remain proposals; no new application code or deployment was added by this review.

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


**Updated:** 2026-11-30 · **Baseline:** **385 browser tools** across **30 stations** · **Companion MCP:** `codestation-mcp` v1.2.1

## Responsive Layout — 2026-11-30

- Shared header keeps identical logo proportions and the illustrated theme switch across widths. Navigation collapses at 1200px; phones now use one top row, with appearance/install controls inside Menu.
- Shrinkable grids, wrapping documentation/legal identifiers and Pro cards, bounded tool-page ad slots, locally scrolling invoice previews, and wrapping IEEE-754 bit groups address narrow-screen overflow.
- Registry-driven responsive checks cover all 383 tools, all 30 stations, and general pages. See [`docs/RESPONSIVE_LAYOUT.md`](docs/RESPONSIVE_LAYOUT.md) for coverage and verification limits. Tool behavior, registries, converter sessions, and station counts are unchanged.
- Validation: production build, typecheck, strict lint, and UI audit passed; 435 routes were swept at three widths, with the two discovered defects corrected and their batches rechecked on the final build. The full unit run had one throughput timing failure whose 29-test suite passed separately; exact results are recorded in the responsive-layout document.

## Unified Search & Detection — 2026-11-30

- One header search trigger replaces the duplicate Search/lightbulb controls. Existing native search fields handle both names and pasted structured text, using one catalog-scoped suggestion helper.
- Full source input travels in client memory after selection; no automatic execution, clipboard reading, URL input parameters, or content storage. Missing destination adapters and multiline/oversized paste handling are addressed.
- Workbench uses native search; obsolete clipboard settings/history UI is retired. Counts and tool contracts are unchanged. See [`docs/SEARCH_AND_DETECTION.md`](docs/SEARCH_AND_DETECTION.md).
- Validation: 7,007 unit/component tests passed (20 skipped), final focused checks 32/32, responsive browser suite 20/20, search browser suite 4/4, and build/typecheck/strict lint passed. UI audit has 0 errors / 29 advisories; six header/menu axe checks found no WCAG A/AA violations. Changes remain local.

## Companion Product Discovery — 2026-11-29

The About page describes Code Station Speed and links to its product and privacy
pages. Footer and site-directory links open Speed with `?auto=0` so navigation
does not immediately run a bandwidth test. Speed is a separate product, outside
the toolbox's station counts and browser-native tool contracts.

## Implemented Platform Summary

- **Browser-First Toolbox (`codestation.in`):** Next.js 15 App Router, React 19, strict TypeScript, deployed to Cloudflare Workers via `@opennextjs/cloudflare`.
- **30 Implemented Stations & 384 Registered Tools:** JSON & Data (47), Encoding (35), Text (31), Image (28), Security & Crypto (23), Web (21), Spreadsheet (20), Markdown (18), Date & Time (17), SQL & Database (17), API (18), PDF (13, including self-hosted `pdfjs-dist@6.5.438` and `pdf-compressor`), Regex (9), Color & CSS (7), Git & Version Control (7 owned + shared `gitignore-generator`), Cron (6), Code Generation (8), Network & DevOps (8), Frontend & CSS (6), Developer Math (7), Compression & Archives (5), WebPKI & Advanced Cryptography, AI & Prompt Engineering, Policy Generators (5), QR & Barcode (3), Audio (1), Video (2: `video-thumbnail-generator` with Canva-style overlay studio + `video-trimmer`), Finance & Calculators (4), Productivity (2: `pomodoro-timer` + `invoice-generator`), and Converters discovery hub.
- **Canonical Engine & WebMCP Protocol:** Unified declarative contracts in `lib/engine/` (`ToolDefinition`, `ToolEngine`, `BlobUrlRegistry`, `workerRunner`, `useToolEngine`, `registryAdapter`) + browser-native WebMCP (`document.modelContext` via `components/WebMcpBridge.tsx` and `lib/webmcp/dispatcher.ts`).
- **SEO / AEO / GEO & Offline Manifest:** Origin-guarded canonical URLs/OG/Twitter/sitemap (`SITE_INDEXING=index` required both at build and runtime on Workers), JSON-LD (`WebSite`, `WebApplication`, `FAQPage`, `SoftwareApplication`, `HowTo`), `public/llms.txt`, and build-time generated `public/THIRD_PARTY_NOTICES.md` (`npm run generate:notices`) and `public/offline-assets.json`.
- **Pro Tier & MCP Server (`codestation-mcp`):** Free web tools remain 100% free with zero paywalls. Pro keys support local CLI/MCP tools via Razorpay checkout (`/api/create-order`, `/api/verify-payment`) and SHA-256 hashed license records in Cloudflare KV (`/api/v1/license/*`).
- **Monetization Scaffolding:** Production-only, opt-in Adsterra placements (`NEXT_PUBLIC_ADS_ENABLED` and per-format flags default to `false` in `.env.example`; see `docs/ADVERTISING.md`).

## Core Invariants & Constraints

1. **Client-Side Privacy:** Tools process data locally in browser memory or abortable Web Workers with zero uploads or telemetry. Documented exceptions: explicit `Send Request` in `api-request-tester` (direct browser fetch, `credentials: omit`, masked credentials) and safe remote image previews in Markdown.
2. **Strict Slug Rules:** Tool `id === slug` in lowercase `kebab-case`, route `/tools/[slug]`, WebMCP `codestation_[snake_case_slug]`, and DOM `data-webmcp-slug`.
3. **Date/Time & Converter Rules:** Date & Time covers Gregorian years `0001–9999`, rejects DST gaps/folds explicitly, and requires user-supplied holiday lists. Converters follow `docs/SMART_CONVERTER_STANDARD.md` with memory-only source sessions.
4. **Build Isolation:** Stop any running `next dev` / `next start` / preview server using `.next` before running `npm run build` or OpenNext commands.

## Current Health & Verification Baseline

- **ESLint 9 (`npm run lint -- --max-warnings=0`):** Clean (`eslint.config.mjs`, `0` errors, `0` warnings).
- **UI Token Audit (`npm run audit:ui`):** `0` errors (`26` pre-existing advisory hex/breakpoint warnings).
- **TypeScript (`npm run typecheck`):** Clean (`0` errors).
- **Tests (`npm test`):** `198` files passed, `1` conditional skip (`pdf-compressor.e2e.test.ts`), `6,891` tests passed (`0` failures).
- **Production Build (`npm run build`):** Clean (`438/438` pages, `201` offline assets, generates `public/pdfjs/` and `public/THIRD_PARTY_NOTICES.md`).

## Known Open Gaps

- Live real-browser end-to-end verification (themes, mobile 310/390px overflow checks, cross-browser codecs in Safari/Firefox, real WebMCP host execution, clipboard/download-bytes inspection) remains open for several stations; per-station checklists live under `docs/*_STATION.md`.
- Pre-existing production dependency advisories in `npm audit --omit=dev` (Next/PostCSS, `exceljs`/`uuid`, OpenNext/Wrangler toolchain) require a dedicated, separately tested upgrade task (never run `npm audit fix --force`).
- Owner decisions pending before marketing/ad activation or finalizing legal pages: Adsterra privacy/consent compliance, operator/legal entity & retention facts on `/privacy` and `/terms`, and verified illustrated theme-toggle provenance for `/licenses`.

---

For historical milestone audits (2026-10-02 through 2026-11-16), see [`docs/archive/HISTORICAL_LOGS.md`](docs/archive/HISTORICAL_LOGS.md). For recorded architecture decisions (`D-001`–`D-019`), see [`docs/DECISIONS.md`](docs/DECISIONS.md).
