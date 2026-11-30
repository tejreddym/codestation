# Discovery, output actions, collections, tokenization and HAR

Implemented locally on 2026-11-30. The catalog has 384 tools in 30 stations. No deployment or publication is part of this batch.

## Discovery

`config/search-aliases.ts` adds curated intent phrases that rank canonical tools, while native name/keyword search and content detection remain available. Expand **Try an example** to put a safe payload in the current search field. Examples do not run tools.

**Open a local file** is available on Home, Directory, station/Converters catalogs, Workbench and the header palette. Station suggestions are limited to that catalog. Files are recognized using contents rather than extension alone:

- Raster images: bounded signature/dimension preflight followed by actual browser decoding, then image inspection/resizing/compression.
- PDF: actual local PDF parsing, unencrypted, 1–2,000 pages; split, rotate or watermark controls.
- XLSX: bounded archive preflight and spreadsheet-worker inspection before offering workbook tools.
- ZIP: single-disk central-directory/data bounds and safe relative names; no encrypted/ZIP64 entries, at most 1,000 entries, 64 MiB expanded and 200:1 per-entry expansion. Archive content is inspected at the ZIP tool.
- HAR 1.2: JSON and request-structure validation; handed to the HAR analyzer as a local File.
- JSON: actual syntax parsing, then formatter/validator/YAML converter.
- UTF-8 text: strict decoding; ambiguous CSV/YAML/XML/Markdown remains a user decision. Generic text controls and token counting are offered.

The file limit is 16 MiB, HAR is limited to 10 MiB, and text handoff is limited to 1,000,000 characters. Empty, malformed, unsupported or over-bound files fail explicitly. Closing or clearing discovery discards its local reference and cancels pending inspection. Late asynchronous results cannot replace newer selections.

`WorkbenchProvider` transfers text or a File in memory, to one canonical destination only. Pending handoffs expire after 60 seconds, clear after consumption or unrelated navigation, and never enter URLs, localStorage or sessionStorage. Destination adapters use the tool's existing edit/invalidation path. Opening a tool loads input; the user chooses its processing action (local file metadata inspection can happen on selection).

## Shared result controls

`TextResultActions` provides native Copy, Download and **Send output to** controls for text results across JSON/Data, Encoding, Markdown, Text, SQL, API, Security, token counting and HAR. Existing specialized copy/download callbacks, invalid-result handling, file extensions, and multipart controls remain in place. Text/SQL/Security use these controls only for their applicable single-output cases.

Destinations are canonical tools with implemented text-input adapters. Converter direction comes from the capability registry. JSON-to-CSV is offered only for a nonempty flat object array with scalar values. Universal text receivers remain available for arbitrary output. Handoff replaces the next tool's primary input; it does not run it. Output edits discard stale results through the existing tool state logic.

## Project collections

Workbench creates/deletes collections and adds/removes canonical tools. Tool pages offer **Save to collection**. `code-station-collections-v1` stores only `{ id, name, tools }`: at most 20 collections, 50 tools per collection, 80-character names. Parsing strips unknown fields, invalid/duplicate IDs and unknown tool slugs. Inputs, outputs, files and processing options are not collection data. Storage failures show that changes last only for the visit.

## Token counting

Pinned MIT dependency `gpt-tokenizer@4.1.2`, loaded lazily in a local worker:

- GPT-4o / `o200k_base`: genuine BPE text tokens.
- GPT-4 / `cl100k_base`: genuine BPE text tokens.
- Claude, Gemini, Llama and Generic: clearly labeled heuristic estimates.

Counts cover text only, excluding chat wrappers, tool schemas, images, audio and provider-specific overhead. Decoded display segments can combine several byte tokens to preserve Unicode; the reported token count is the token-ID array length. Visual display is capped at 1,000 segments, the table at 200, while the downloadable report retains all IDs and segments. Maximum prompt length is 100,000 characters. Special-token-looking user text is treated as ordinary text.

No provider is contacted. Costs use editable example rates, not live quotes. Worker failures/timeouts are explicit and support retry; exact requests never silently fall back to estimates. The WebMCP and local Node MCP handlers use the same asynchronous counting helper. Existing synchronous system-prompt estimates remain labeled estimates.

Primary implementation reference: [gpt-tokenizer official documentation](https://github.com/niieani/gpt-tokenizer).

## Workflow recovery

The builder ranks compatible next tools and hides incompatible choices by default. An explicit checkbox reveals incompatible choices, disabled with their format transitions. Adding a step is blocked if an earlier step is incompatible. Recipes, presets, imports, saved definitions and intermediate output previews continue to work.

On a step failure, the builder retains a memory-only checkpoint of the successful prefix. **Retry / resume from step N** reruns that step and the remainder. Changing original input, source format or a successful earlier step discards the checkpoint. Replacing a failing/later step while keeping the same prefix can reuse it. Run All always starts from original input. Cancel/unmount abort active work. Original input and intermediate results are never saved with recipes.

## HAR Network Analyzer

Canonical identity: `har-analyzer`, `/tools/har-analyzer`, `codestation_har_analyzer`, API station. The global registry, station count, search keywords/aliases, docs directory, browser WebMCP dispatcher and Node MCP bridge include it. Shared route rendering provides canonical metadata, sitemap discovery, tool-purpose/use sections, FAQ/HowTo/SoftwareApplication structured data and agent DOM attributes.

The analyzer accepts HAR 1.2 up to 10 MiB / 10,000 requests. A local worker produces a waterfall, status/error counts, start/duration/size sorting, capture search and request timing/header details. Tables render 200 rows at a time inside a keyboard-scrollable region. All URLs are inert text. No URL fetch, request replay or HTML rendering occurs.

The downloadable summary omits bodies and cookies, removes URL credentials/query data/fragments and replaces every header value. Paths, hostnames, header names, MIME labels and timestamps remain and may be sensitive; the UI asks the user to review before sharing. Missing/negative timing or size fields remain unknown. HTTP status 0 is separate from HTTP errors. Known wire body bytes and decoded content bytes are separate measures. SSL is a subset of connect; the capture span respects overlapping requests and is not a performance score.

Primary format reference: [HAR 1.2 specification](https://www.softwareishard.com/blog/har-12-spec/).

## Verification

Final results are recorded in PROJECT_STATUS.md and HANDOFF.md. Test coverage includes exact Unicode token reconstruction, metadata-only collection parsing, compatible output targets, alias ranking, real/mislabeled files, bounded ZIP rejection, HAR redaction/unknowns, and workflow checkpoint execution. Browser coverage exercises phone/tablet/desktop native controls, actual workers, memory-only file/text handoffs, sanitized downloads and specialized file receivers.


Final local verification:

- Node 22.23.5 / npm 10.9.11, locked `npm ci` passed.
- Full unit/component run: 7,026 passed, 20 skipped. Late adapter changes passed 209 focused checks; final registry/contract checks passed 7, then final HAR metadata/engine/docs checks passed 5 (overlapping sets). The additional HAR discovery test passed in a 63-test discovery/detection run.
- Production web build passed: 832 generated pages; offline application code 241 assets / 11,432,110 bytes. Existing CSS/autoprefixer warnings remain. MCP bundles and generated catalog/readme drift checks passed.
- Strict lint, TypeScript and `git diff --check` passed. UI token audit: 0 errors / 29 advisories.
- 19 feature browser tests passed against the final build. Actual local workers, real/mislabeled image/PDF/XLSX/ZIP files, HAR sanitized download, WebMCP execution, output transfer, collection reload and real workflow failure/recovery were exercised.
- 24 responsive/search browser tests passed: 436 routes at 310/768/1440px (1,308 route-width checks); header interactions across 12 widths in both themes. The final HAR-only semantics/table change was followed by the complete 19-test feature rerun.
- 12 axe WCAG A/AA scans of HAR, token counter and Workbench at 390/1440px in both themes passed with zero violations after adding the waterfall's image role. This is automated scoped coverage, not an accessibility certification.
- Chromium only: Firefox/WebKit and physical devices were not run. Public structured-data rendering remains disabled when the existing site indexing configuration is disabled; the HAR route schema itself is covered by a server-rendered contract test. No indexing configuration was changed.
- Preview remains available at `http://localhost:3101/`. The user authorized a Git push after validation. No package publication or deployment command was performed.

Evidence logs and screenshots for this local run are in `/private/tmp/codestation-responsive/` (`batch-*.log`, `batch-axe.json`, `batch-*.png`).
