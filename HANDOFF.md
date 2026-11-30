# Handoff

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


**Updated:** 2026-11-30 · **Branch:** `main` · **Baseline:** **385 tools / 30 stations**

## Responsive Layout Follow-up

Native search and format-suggestion consolidation is documented in
[`docs/SEARCH_AND_DETECTION.md`](docs/SEARCH_AND_DETECTION.md). Header search is
now a single trigger; phone appearance/install controls live inside Menu.

Shared header/site responsive changes and the registry-driven browser regression
suite are documented in [`docs/RESPONSIVE_LAYOUT.md`](docs/RESPONSIVE_LAYOUT.md).
The local production preview uses port 3101; stop it before building into `.next`.
The responsive layout and feature batch are included in this source delivery. No deployment command was performed.

## Environment & Tooling Guardrails

- **Node Toolchain:** Validate and lock to Node `>=22.13.0 <23` (`.nvmrc` pins `22.19.0`) and npm `10.x` before running `npm ci` or updating `package-lock.json`. Never run `npm audit fix --force`.
- **Generated Artifacts:** `public/pdfjs/`, `public/offline-assets.json`, `public/THIRD_PARTY_NOTICES.md`, `THIRD_PARTY_NOTICES.md`, and `.eslintcache` are `.gitignore`d build outputs. `npm run build` automatically runs `copy-pdfjs-assets.mjs` and `generate-third-party-notices.mjs` before `next build`, then `generate-offline-manifest.mjs` after it, keeping `/licenses` (`app/licenses/page.tsx`) backed by `public/THIRD_PARTY_NOTICES.md`.
- **Single `.next` Owner:** Stop any running `next dev` or `next start` server before building or previewing OpenNext.

## Recent Work Completed (Pending User Approval to Push)

1. **Tools & Stations (pushed earlier in `48b8f25`, `8625806`):**
   - `video-trimmer` (`/tools/video-trimmer`), `pdf-compressor` (`/tools/pdf-compressor`), Canva-style overlay studio inside `video-thumbnail-generator`, and `invoice-generator` (`/tools/invoice-generator`).
   - Fixed CSS Module print selector purity in `components/InvoiceGeneratorTool.module.css`.
2. **Open-Source Community Files (committed locally in `ce24440`, not yet pushed):**
   - Added `LICENSE` (MIT, Tej Reddy 2026), `SECURITY.md`, `CONTRIBUTING.md`, `.github/dependabot.yml`, `.github/ISSUE_TEMPLATE/{bug_report,tool_request}.yml`, `.github/pull_request_template.md`, and updated `README.md` with CI/npm/license badges and screenshots.
3. **ESLint 9 Flat Config Migration & Clean Pass (uncommitted working changes):**
   - Migrated `.eslintrc.json` -> `eslint.config.mjs` (ESLint 9 + `@eslint/eslintrc` `FlatCompat` extending `next/core-web-vitals`, preserving bundled `jsx-a11y`), switched `package.json` `"lint"` script to `"eslint . --cache"`, and fixed all 18 lint problems (0 errors, 0 warnings).
4. **Repository Hygiene & Docs Consolidation (uncommitted working changes):**
   - Converted `THIRD_PARTY_NOTICES.md` to build-time generated `public/THIRD_PARTY_NOTICES.md` (`npm run generate:notices` wired into `build`), added to `.gitignore`, and untracked the 1.5 MB root/public copies from git.
   - Consolidated historical status/handoff/session logs into [`docs/archive/HISTORICAL_LOGS.md`](docs/archive/HISTORICAL_LOGS.md), leaving crisp snapshots in `PROJECT_STATUS.md`, `HANDOFF.md`, and active-only items in `TODO.md`.

## Next Steps for Incoming Agent

1. Check [`TODO.md`](TODO.md) for remaining active items (cross-browser codecs, real-browser station acceptance checklists, owner compliance/provenance decisions, or new scoped features).
2. Verify `git status` and only push local commits once the user gives explicit approval (`okay`).

Historical logs (2026-10-02 – 2026-11-16) are preserved in [`docs/archive/HISTORICAL_LOGS.md`](docs/archive/HISTORICAL_LOGS.md).
