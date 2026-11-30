# Reviewed JSON/CSV redaction and reproduction packs

Implemented locally on 2026-11-30 at `/tools/data-redactor`. This is an explicit preparation and review tool, not guaranteed sensitive-data detection or anonymization. It adds one canonical tool to JSON & Data: **385 tools / 30 stations; 48 JSON & Data tools**.

## Use it

1. Paste or open local UTF-8 documents and choose JSON or CSV for each. File names are not retained in tool state or included in exports.
2. Inspect scalar field paths. Array items share a wildcard path, displayed as `[*]`; machine rules use `null` for that wildcard. Literal keys, including `*`, remain strings.
3. Select fields explicitly. Suggested fields are opt-in hints based on names and limited value patterns; they never run transformations automatically.
4. Choose **Mask**, **Remove**, or **Replace consistently**. Use the same public replacement group for matching identities across files.
5. Transform, inspect every output, and review field names, group labels, unselected data and optional reproduction notes. Attach a saved workflow if useful.
6. Acknowledge review and download the ZIP. Editing sources or rules invalidates the result; editing notes or the workflow revokes approval. Clear session terminates the worker and releases tool input/output/alias references.

## Transformation contract

- Mask replaces selected scalars with the fixed string `[REDACTED]`.
- Remove deletes JSON object properties and CSV columns. JSON array positions and a removed scalar root become `null`; array indices stay aligned. At least one CSV column must remain.
- Replace returns alias strings such as `customer_0001`, including when the original was a number, boolean or null. Replacement changes those JSON types. A shared group matches equal text representations: JSON number `42` and CSV text `42` receive the same alias. Use separate groups for unrelated identities.
- Aliases remain consistent while editing and reinspecting within the current tool session. Reset aliases, Clear, navigation/unmount, worker failure or timeout discards them. Aliases avoid current input values; a later source colliding with an existing alias requires a reset. Mappings are never exported or persisted.
- CSV is comma-delimited with unique, nonempty headers and consistent row widths. Correct quoting and embedded newlines are preserved. Spreadsheet formula protection defaults on and prefixes formula-like cells, including headers, with an apostrophe; it changes text and can be explicitly disabled.
- JSON uses the existing strict parser, rejecting duplicate keys and unsafe numeric precision. No evaluation, user code or server processing is used.

## Review and privacy boundaries

All inputs, rules, outputs and alias maps are processed in a local Web Worker. No input storage, upload endpoint, analytics payload, URL input parameters or new dependency was added. Existing site services and static asset loading are separate from tool computation. Clear releases references; it does not promise secure memory erasure.

The duplicate-value check blocks ZIP export when a selected original scalar of at least four characters still appears identically in another output scalar. It does not detect substrings, encoded values, unrelated sensitive data, short identifiers, sensitive keys or all numeric identifiers. Manual review remains required. Notes containing such a selected original string are rejected. Public field/group metadata exactly equal to a selected original is also rejected; other field/group names remain public and need review.

ZIP contents:

- `transformed-01.json` / `.csv` and subsequent numbered files, with generic names.
- `redaction-report.json`: document-to-export-file correspondence, applied field/group rules, action counts, CSV protection counts and limits. It contains no raw value samples or private alias map.
- `README.txt`: local reproduction instructions, limitations and explicitly reviewed custom notes.
- Optional `workflow.json`: validated version/source/step identifiers only. Original input, options, file names and recipe display metadata are excluded. The workflow starting format must match its transformed file; mixed-format inputs may need separate workflows.

Unselected values remain in transformed files by design. The pack is suitable for sharing only after reviewing those values and the full archive. HAR integration and automatic issue publication are outside this first version.

## Bounds and integrations

- 1–10 documents; 250,000 characters per document; 1,000,000 characters / 4 MiB combined.
- Local file picker: nonempty UTF-8 files up to 1 MiB, also subject to document limits.
- 50,000 scalar values, 1,000 discovered fields/rules, 30 JSON levels; CSV up to 10,000 data rows and 200 columns. Field names are bounded to 200 characters.
- 4 MiB combined transformed output; 50,000 aliases / 8 MiB private lookup-key budget; 4,000 characters of notes; 30-second worker timeout.
- Canonical identity `data-redactor`, route `/tools/data-redactor`, WebMCP `codestation_data_redactor`, and matching workspace DOM attributes.
- Search aliases and sensitive-key JSON suggestions lead to the input without auto-execution or source values in URLs. Station tools/counts and site directory derive from the central registries; JSON & Data and Security are linked in both directions.
- Browser WebMCP and Node MCP/CLI inspect one document when rules are omitted, or transform it with explicit rules. Calls are stateless, so alias consistency is within each request. ZIP export stays in the UI review flow.
- Shared tool routes supply canonical metadata, semantic headings, instructions, FAQPage, HowTo and SoftwareApplication schemas according to site indexing configuration.

## Next product work

The [declarative workflow checks](WORKFLOW_CHECKS.md) first version is now implemented locally. Reproduction packs can include its validated version 3 instructions. Supported browser/terminal/CI recipe parity is the next proposal and remains unimplemented.

## Verification

Recorded final checks are in `PROJECT_STATUS.md`. Automated browser coverage exercises phone/tablet/desktop review gates, decoded ZIP contents, shared aliases, local CSV file handling, notes recovery, workflow exclusion, native search, invalid input and the WebMCP contract through a controlled registry stub. Native experimental WebMCP-host acceptance, Firefox/WebKit and physical-device testing remain separate.
