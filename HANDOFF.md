# Handoff

## Discovery and Tool Workflow Batch — 2026-11-30

- Added search examples/intent aliases, shared text-result actions with compatible output handoffs, and project collections containing names/tool IDs only.
- AI Token Counter now loads genuine local o200k_base/cl100k_base BPE tokenizers; other model families remain labeled estimates. Workflow Builder offers compatible next steps and memory-only retry checkpoints.
- Local file recognition checks file contents and routes supported images, PDFs, XLSX, ZIP, HAR, JSON and text into specialized inputs. Added the local HAR Network Analyzer to the API station and WebMCP/Node MCP registries.
- Current catalog: **384 tools / 30 stations**, API: **18 tools**. Added pinned MIT dependency `gpt-tokenizer@4.1.2`. No input persistence, upload endpoint or deployment added.
- See [feature contracts and limits](docs/FEATURE_BATCH_2026_11_30.md).
- Verification: `npm ci`, production build (832 generated pages), MCP bundle build, TypeScript and strict lint passed. Full regression run: **7,026 passed / 20 skipped**; later file adapters and final HAR/registry changes passed focused checks (209 adapter/discovery, 7 registry/contract, and 5 final HAR checks; these sets overlap).
- Browser validation: **43 Chromium tests passed** (19 feature flows plus 24 responsive/search regressions). All **436 routes** fit at 310/768/1440px; header interactions covered 12 widths in light/dark themes. Final new-panel axe scans: **12 checks, zero WCAG A/AA violations**. UI audit: 0 errors / 29 advisories. Production retains existing CSS/autoprefixer warnings.
- Preview: `http://localhost:3101/` serves the final production build. Validation was completed before source delivery; the user subsequently authorized a Git push. No package publication or deployment command was performed. Firefox/WebKit and physical devices were not tested; only Chromium is installed locally.


**Updated:** 2026-11-30 · **Branch:** `main` · **Baseline:** **384 tools / 30 stations**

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
