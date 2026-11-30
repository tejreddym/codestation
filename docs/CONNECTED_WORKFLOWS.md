# Connected files, batch recipes, HAR comparison and portable collections

Implemented locally on 2026-11-30. These extend existing pages; the catalog remains 384 tools / 30 stations. No new canonical tool slug, station, dependency, upload endpoint or input persistence is introduced.

## Processed file handoffs

Successful image results provide **Send file output to**. Resize an image, open its PNG result in Image Compressor, then send the actual JPEG/WebP result to a compatible converter. The destination receives the processed bytes, rather than the original upload. It does not process automatically.

`lib/workbench/file-output-targets.ts` derives directional image choices from the shared conversion capability registry and offers only actual File receivers. Current sources/destinations:

- Generated PNG/JPEG/WebP: compatible directional converters and supported image operations/inspectors.
- Generated XLSX: viewer, workbook inspector, and Excel-to-CSV/JSON/TSV.
- Retained modified PDF results (watermark/page numbering): PDF split, rotate and watermark.

Multipart results keep their existing downloads. Unsupported MIME types retain Download and receive no invented destination. Handoffs are nonempty, limited to 16 MiB, canonical, memory-only and expire after 60 seconds if unused. Files never enter URLs or browser storage. Editing or clearing a source invalidates the result and removes its handoff actions.

The processed result becomes the destination's new source. Subsequent output-format changes in that destination still convert from that source according to the Smart Converter Standard; changing formats does not repeatedly convert lossy intermediate results automatically. Refresh/new tabs start without the file. Back/Forward does not promise a persistent history of specialized operation results.

## Batch workflow execution

Open `/workflows#batch-workflow`, build/import/load a recipe, then choose multiple **Batch input files**. The current pipeline applies to every file. A saved-recipe selector also loads an existing recipe without loading working data.

The starting format is explicit: file extensions are not used to reinterpret input. JSON, CSV and other UTF-8 text must satisfy the selected recipe. Files are decoded and processed locally in a dedicated worker, sequentially. Each file has ready/running/success/error/cancelled status. One file failure does not discard other successes. The error identifies the failing step.

**Retry file N** reruns that file's recipe from its source, while preserving other successful files. **Replace input for file N** discards only that file's previous result; retry is explicit. **Retry unfinished files** handles ready/failed/cancelled files. Cancel terminates active work; Clear, recipe/source/step changes and unmount release work and results. Name-only recipe changes preserve the batch because its processing instructions have not changed. Editing the separate single-input area does not modify batch files.

Limits:

- 1–20 nonempty input files; 2 MiB each, 16 MiB combined, at most 1,000,000 decoded characters per file. Invalid UTF-8/binary NUL data fails explicitly.
- Per-step/per-file output: 4 MiB. Retained successful outputs and ZIP contents: 32 MiB total.
- A worker request (one file or ZIP creation) times out at 45 seconds and can be cancelled by terminating the worker.

Download individual successful results or **Download successful results ZIP**. The ZIP contains successful output files only. Prefixes preserve input order and disambiguate duplicate filenames; names are sanitized to prevent archive paths. MIME/extension follow the actual final workflow format. Missing or failed files are not represented by empty success files. ZIP compression runs inside the local worker with bounded bytes.

No file content, filenames, intermediate values, outputs or per-file errors are saved with a recipe or collection. Refresh discards the queue. Explicitly downloaded result files/ZIPs contain the output data the user chose to export.

## HAR comparison

In `/tools/har-analyzer`, expand **Compare two HAR captures**. Choose/paste before and after HAR 1.2 captures or copy the analyzer input into the before field. Each capture retains the analyzer's 10 MiB / 10,000 request bound. Changes invalidate old comparisons and terminate active work. The analyzer's Clear button also clears comparison state; comparison has its own Clear control.

Matching is by normalized HTTP method and sanitized origin/path. Query variants are deliberately grouped together, because secret query data is never comparison identity or exported output. Invalid/non-HTTP URLs are not falsely paired across captures. Repeated requests compare mean recorded duration and total body bytes, with before/after request and HTTP-error counts. Missing/negative/out-of-safe-range measurements stay unknown; missing durations/sizes never become zero differences. A larger group total can reflect more requests, so counts remain visible.

Filters show slower groups, larger body totals, more HTTP errors, added groups and removed groups; search and sorting work within the comparison. Tables render 200 groups at a time and scroll within their panel on narrow screens. Exports contain aggregate sanitized summaries only: no bodies, cookies, header values, URL credentials, queries or fragments. Paths and hostnames remain; review them before sharing.

Different captures may have different conditions. Differences describe recorded captures, not a controlled benchmark or proof of causation.

Browser WebMCP and Node MCP retain canonical `har-analyzer` / `codestation_har_analyzer`. For comparison, provide the after capture as `input` and the before capture as `options.baseline`; omitting baseline retains single-capture behavior. The metadata, browser schema, dispatcher and Node bridge document the optional baseline.

## Portable project collections

Workbench collections now support rename, keyboard-accessible up/down ordering of collections/tools/workflows, per-collection export, whole-setup export and reviewed import. Existing tool-only collections remain compatible with the same local storage key.

Attach a saved workflow by copying its sanitized definition into the collection. This is an independent snapshot of its version/source/tool sequence, rather than a fragile reference to a recipe ID in another browser. Opening it loads those instructions through the existing privacy-safe recipe hash; it does not load saved input. Workflows saved in another mounted view are available on focus/Refresh saved workflows.

Setup envelope: `{ format: "code-station-collections", version: 1, collections: [...] }`. Each collection permits only ID, name, canonical ordered tool IDs and optional ordered workflows; each workflow permits ID, name and a validated version/source/steps recipe. Unknown data-bearing properties are stripped on parse/export/import. Unsupported tools, invalid recipes, duplicate IDs, unsupported setup versions or oversized files fail import explicitly.

Limits: 20 collections, 50 tools and 20 workflows per collection; names/IDs up to 80 characters; import up to 512 KiB. Preview displays names/counts, then the user chooses Import. Imported collections receive fresh IDs and append to the current setup; they do not replace existing collections. Capacity overflow blocks import. Names, tool order and workflow instructions may persist locally; source data/results/files/options never do. Storage failure keeps changes for the visit and displays a notice.

## Verification

Verification completed locally:

- Full unit/component regression: **7,035 passed, 20 skipped** (220 test files passed / 1 skipped). Two additional batch worker lifecycle tests passed; final focused processing/metadata/protocol/ZIP checks passed 16 tests across six files. These focused sets overlap the full run and are not added to its total.
- **55 combined Chromium browser tests passed**: 12 connected-feature tests, 19 prior feature tests and 24 responsive/search tests. The responsive sweep checked 436 routes at 310/768/1440px (1,308 route-width checks), plus header interactions at 12 widths in both themes.
- The final contrast fix changed only the workflow Compatible badge foreground to the shared ink token. All **12 connected-feature browser tests passed again** on the final production build. The tests verified actual 20×10 processed image dimensions through resize/compress/WebP conversion, genuine WebP/PDF/XLSX bytes, JSON and CSV batch worker output, partial/successful ZIP contents, replacement/retry, sanitized HAR comparison export, and collection rename/order/portable workflow round-trip with input exclusion.
- **16 scoped axe WCAG A/AA and layout checks passed**: image output actions, batch success/error results, HAR comparison and collections at 390/1440px, light/dark themes. No violations or page overflow were detected. This is automated coverage, not an accessibility certification.
- Production build passed: **832 generated pages, 247 offline application assets / 11,686,823 bytes**. MCP bundles and generated catalog/readme drift checks passed. Existing CSS/autoprefixer warnings remain.
- TypeScript, strict lint and `git diff --check` passed. UI token audit: 0 errors / 29 advisories.
- Chromium only; Firefox/WebKit, physical devices and a native experimental WebMCP host were not tested in this batch. Browser and Node MCP comparison handlers were verified against the same sanitized comparison result.
- Preview: `http://localhost:3101/`. This batch remains local with no commit, push, package publication or deployment.

Logs and screenshots are under `/private/tmp/codestation-responsive/` (`next-batch-*.log`, `next-batch-axe.json`, `next-*.png`).


## Version 3 check definitions — 2026-11-30 follow-up

Recipes can now include input-preserving declarative checks. Collections and reviewed reproduction packs retain validated v3 definitions, with working data excluded. The existing 512 KiB collection setup limit is enforced for UTF-8 save/export bytes; oversized changes are rejected while preserving existing collections. See [Workflow Checks](WORKFLOW_CHECKS.md). The current catalog is 385 tools / 30 stations after the separate redactor addition.
