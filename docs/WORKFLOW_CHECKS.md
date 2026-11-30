# Declarative workflow checks

Implemented locally on 2026-11-30 in `/workflows`. Checks extend the existing builder, intermediate results, checkpoints, saved recipes and batch worker. They are internal recipe instructions, not additional public tool routes or station entries. The catalog stays **385 tools / 30 stations**.

## User flow

1. Choose a starting format and transformation steps, or open a saved recipe.
2. Open **Add a workflow check**. Only checks for the current format are offered. Configure fields and choose **Add check**.
3. Move the check between compatible steps with the existing arrows/drag controls. Edit its configuration and choose **Apply check changes**; drafts do not alter the applied recipe or its last result.
4. Run the pipeline or batch. A passing check forwards the exact input string, including whitespace, line endings and BOM. It never forwards a validation-report object in place of the data. The displayed format remains unchanged.
5. A failed check stops that file and identifies a field, schema location or CSV data row. Successful earlier results remain in the existing memory-only checkpoint. Correct the failing check and retry from it, or edit the original input and run again. Editing an earlier step invalidates that checkpoint.
6. Batch files run independently. A failing file does not stop others; replace and retry it. Successful result ZIPs exclude failed files. Changing the applied recipe clears the old batch so outputs cannot be mixed across definitions. Opening another recipe hash on the same page replaces the instructions and clears execution/checkpoint results; current input remains in memory for explicit review.

## Supported checks

| Check | Contract |
| --- | --- |
| Require JSON fields | One or more RFC 6901 JSON Pointers, such as `/customer/email`. Escape `~` as `~0` and `/` in a key as `~1`. No JSONPath, wildcard, dot notation or script expressions. Choose document root or every item of a nonempty top-level array. Presence accepts null, false, zero and empty strings; use a schema to constrain values. Array indices use canonical nonnegative decimal notation; inherited properties never count. |
| Check JSON schema | Explicit bounded subset: boolean schemas; single `type` (`null`, `boolean`, `object`, `array`, `number`, `integer`, `string`); `properties`, `required`, `items`, boolean `additionalProperties`, `minItems/maxItems`, `minLength/maxLength`, `minimum/maximum`. Type-specific constraints apply only to their applicable values; include `type` when a type is required. Strings count Unicode code points. Unknown keywords, schema URIs/references, patterns, combinators, enums, const, defaults, descriptions and sample values are rejected. This is not a full JSON Schema implementation. |
| Require unique CSV keys | One or more exact header names form a composite key. Exact text comparison preserves case, whitespace and empty cells. Empty keys can be duplicated and fail. No trimming, coercion or joining that could cause delimiter collisions. Errors identify logical data-row numbers, excluding the header and counting quoted newlines inside a cell as part of one record. A header-only table has no duplicate rows; combine with a row-count check to require data. |
| Check CSV row count | Inclusive minimum/maximum data rows, excluding the header. Zero is allowed. CSV uses comma delimiters, proper quoting, consistent widths and unique nonempty headers. |
| Require nonempty text | Reject whitespace-only or empty output in any supported format. JSON `null`, `{}`, `[]` and a CSV header are nonempty text; structural checks are separate. The builder requires a nonblank original input, while earlier steps can produce an empty result that this check stops. |

JSON checks use the existing strict parser and reject duplicate keys and unsafe numeric precision. CSV checks reject ambiguous headers. Failure messages contain locations/counts rather than scalar/cell values. Field names and header names may themselves be sensitive and remain visible as instructions/errors; they require review before sharing.

## Recipe version 3

Versions 1 and 2 retain their existing string-only steps and source/step limits. Version 3 permits strings and explicit check objects, up to 12 combined steps and 32,000 recipe characters. Older recipe limits remain 8,000 characters and 6 steps for v1 / 12 for v2. Adding a check upgrades the recipe to v3; adding another tool preserves v3.

```json
{
  "version": 3,
  "source": "csv",
  "steps": [
    { "check": "csv-unique", "columns": ["customer_id", "region"] },
    { "check": "csv-rows", "min": 1, "max": 10000 },
    "csv-to-json",
    { "check": "json-required", "paths": ["/customer_id"], "scope": "each-item" },
    "json-minifier"
  ]
}
```

Other object forms:

```json
{ "check": "json-schema", "schema": { "type": "object", "required": ["id"], "properties": { "id": { "type": "integer", "minimum": 1 } } } }
```

```json
{ "check": "nonempty" }
```

Strict parsing rejects unknown check keys and data-bearing options. Definitions round-trip through saved recipes, JSON import/export, explicit recipe hash links, collection setup exports and reviewed reproduction packs. Existing collection envelope/storage versions do not change: their embedded recipe carries v3. Collection edits/exports enforce the 512 KiB UTF-8 setup limit, including export formatting; oversized changes fail explicitly while keeping the previous collection state. Large definitions may require smaller separate collections/exports. Saved recipe loading sanitizes supported metadata and validates definitions before offering them. Only recipe names, declared field/schema constraints and instructions may persist or be shared. Inputs, outputs, files, checkpoint contents and execution/error records do not persist.

Check definitions and field/schema constraints are public configuration. Do not paste source values into these fields or display names. The subset excludes examples/defaults/enum/const payloads, but arbitrary property/header names cannot be assumed nonsensitive. Recipe links contain instructions in the fragment; they never contain working input/results.

## Processing and bounds

Single checks use a disposable local worker with abort/unmount cleanup and a 15-second timeout. Batch execution uses the same engine directly inside the existing per-file worker, subject to its 45-second timeout. No input uploads, tracking, new dependencies, `eval`, user scripts, schema fetches or server URL proxies were added. Existing transformation steps retain their existing limits.

- Check input: 1,000,000 characters / 4 MiB. JSON: 50,000 nodes / 30 levels.
- CSV: up to 50,000 data rows / 200,000 cells, at most 200 unique nonempty headers of 200 characters.
- Field/header lists: 1–50 distinct entries, at most 200 characters each. JSON pointers: at most 30 segments. Schema `required` may be empty and permits empty literal property names.
- Schema: 16,000 characters, 200 schema nodes, 12 levels, at most 100 properties per object, 50 required names, 200,000 schema validation visits. Length/count bounds are integers between 0 and 1,000,000. Numeric bounds must be finite.
- Failure details expose the check kind, stable error code and up to 20 locations; displayed schema failures summarize the first five. Batch failures also identify the zero-based step index and internal step ID. Successful batch results report how many checks passed.
- Browser check execution and Node fallback share the same pure engine. The subsequent [Workspace Superpowers](WORKSPACE_SUPERPOWERS.md) batch adds a local CLI runner for compatible text recipes. A first-class workflow WebMCP/MCP execution contract remains unimplemented. Existing individual tools retain their canonical agent contracts.

## Verification and next work

Final recorded results appear in `PROJECT_STATUS.md`. Tests cover positive/negative checks, exact byte preservation, quoted CSV, Unicode, prototype-looking keys, strict input errors, bounds, structured failures, abort/timeout cleanup, legacy recipes, collection/reproduction-pack portability, UI validation, checkpoint recovery and real downloaded recipe/ZIP bytes.

The subsequent [Workspace Superpowers](WORKSPACE_SUPERPOWERS.md) batch implements supported browser/terminal/CI text-recipe parity, using shared helpers, input-free setup exports and explicit rejection of browser-only steps. That document records its additional validation and limits.


## Recorded local validation

- Full unit/component regression: **7,083 passed / 20 existing skips**. A subsequent capacity-boundary regression passed in the final **36-test** focused run. Final worker/editor/recovery/redactor/catalog coverage passed 45 focused tests and the isolated command-palette suite passed 15; these overlap the full regression.
- **51 Chromium browser tests passed on the final build**: 12 new check/capacity flows, 19 discovery/tokenizer/HAR flows, 12 connected-file/batch/collection flows and 8 redactor flows. Check flows cover 310/768/1440px, successful downstream values, failure/resume, actual recipe/ZIP bytes, metadata-only persistence, same-page hashes, long field errors and retained collections on capacity refusal.
- Initial contended runs hit existing search/lazy-dialog timing thresholds, and an older error-copy assertion required preserving the v2 text. The complete suite subsequently passed with four workers; the palette passed its isolated 15-test recheck. Thresholds were not weakened. A light-theme failed-step contrast defect found by axe was fixed with the shared code-text token, and mobile Copy Output buttons no longer shrink into broken words.
- **12 final light/dark axe WCAG A/AA and layout checks passed**, covering single JSON check errors/success and mixed CSV batch results at 390/1440px. Zero violations and zero page overflow were detected. Mobile screenshots were inspected; this is automated coverage, not accessibility certification.
- Final production build passed: **834 generated pages / 254 offline assets**. MCP bundle, TypeScript, strict lint, generated catalog drift and whitespace checks passed. UI token audit: **0 errors / 29 existing advisories**. Existing CSS/autoprefixer warnings remain.
- Chromium automation only. Firefox/WebKit, physical devices and native experimental WebMCP-host acceptance were not run. This batch adds no first-class workflow MCP/CLI runner.
- Local preview: `http://localhost:3101/workflows`. No commit, push, deployment or package publication in this batch. Logs/screenshots are under `/private/tmp/codestation-responsive/checks-*`.
