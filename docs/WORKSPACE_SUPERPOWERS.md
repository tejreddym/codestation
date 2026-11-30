# Workspace superpowers — section 1

Implemented locally, 2026-11-30. No package publication, push or deployment. This extends existing routes; no new canonical tool slug/station. Catalog stays 385 tools / 30 stations.

## Split-pane workbench

`/workbench` opens two tools by default and supports three. Existing `/embed/[slug]?workbench=1` screens run in independent same-origin frames, isolating DOM IDs, tool state, workers, converter source sessions and browser WebMCP registries. Desktop/tablet display columns; phones switch the visible pane while keeping others mounted. Clear/replacing/removing panes releases their working sessions. Shared header, brand tokens and illustrated theme control remain unchanged; theme changes synchronize with panes.

Shared text/file result actions publish sendable output to the parent in memory. Date/Time, Encoding multipart and Text results publish their contracted text as well. A send action replaces a supported destination's primary input through its existing adapter, clears stale output, and never invokes its Run action. File destinations are filtered against the processed Blob MIME and actual file receiver capabilities. Some tools can be opened but do not expose a result publisher or receiving adapter; their Send action is unavailable. File handoffs support up to 16 MiB and text handoffs up to 1,000,000 characters. No DOM scraping or arbitrary scripts are used.

Controlled pane navigation keeps canonical tool identities and converter direction semantics, while retaining the frame's original source session across compatible target changes. Parent messages check origin, the exact frame window and a per-instance token. Replaced/removed frames cannot update a new session. Canonical public URLs, tool metadata and agent names are unchanged.

## Named local workspaces

The user explicitly selected **layout-only saves by default, with an optional input snapshot**. This is an authorized exception to the prior no-input-persistence feature scope. It applies only to the explicit workspace Save/export checkbox; no other tool autosave was introduced.

IndexedDB database `code-station-workspaces` stores layout metadata in `layouts`. Only explicit opt-in Save stores supported text controls in the separate `inputs` store. Listing layouts does not read input snapshots. Loading/deleting are explicit; refresh starts fresh working panes. Saving a layout without the checkbox removes any older input snapshot for that selected workspace. Delete removes both saved records while leaving current working panes alone.

Snapshots support flat controls from JSON/Data, Encoding, Text, Date/Time and Code Generation. All panes must advertise snapshot support; unsupported capture fails without partially saving. Outputs, original files, image/PDF/workbook bytes, private redaction mappings and execution records are excluded. Snapshots can contain secrets; the UI labels this and the privacy notice describes storage. Restored values use each tool's invalidation/edit path and are not processed automatically.

Workspace files use `.codestation.json` and the envelope `{format:"code-station-workspace",version:1,workspace:{id,name,updatedAt,panes:[{slug,inputs?}]}}`. Export excludes inputs unless explicitly selected. Import shows whether inputs are present and requires Open imported workspace before applying them. Input/control fields are bounded primitives, not scripts or arbitrary nested state; restoration rejects fields/types that do not match the tool.

Limits: 20 saved workspaces, 2–3 panes, 80-character names/IDs, 250,000 characters / 50 flat fields per pane snapshot and 2 MiB UTF-8 per workspace/export. Storage errors are explicit; a failed Save leaves current tools intact. Browser/site-data deletion can remove saves.

## Universal smart paste

An explicit paste on noneditable page space offers compatible destinations. Pasting into inputs, search, contenteditable, code editors and existing dialogs retains native behavior. There is no background polling, clipboard-read permission request or automatic tool execution. Pasted text stays in memory, is cleared on dismissal and expires after one minute. The handoff uses existing adapters and puts no source data in URLs/storage.

Existing JWT, JSON, certificate, cron, CIDR/IP, timestamps and other supported patterns remain. Added possible cURL and SVG candidates route to real local parsers without executing commands/markup or fetching URLs. Recognized JS/Python stack-shaped text goes to Text Counter for text/line inspection; a dedicated stack parser is not implemented. Unsupported/ambiguous content is not silently treated as validated data. Detection limit: 200,000 characters. Controlled panes support the same explicit paste gesture.

## Browser recipes and CLI export

The existing visual step list/check editor and `#recipe=` metadata-only sharing remain. Export recipe + CLI command downloads validated version/source/steps only and displays a command with fixed filenames. Names, raw input, keys, results and arbitrary shell fragments are excluded.

```
codestation-mcp workflow --recipe ./recipe.json --in ./input.txt --out ./output.txt --no-update-check
```

The local CLI source build supports `workflow` with v1/v2/v3 recipes and stdin or one UTF-8 input file. It uses the same step/check engines and bounds as the browser batch runner. All steps must be supported registered Node-pure text operations. Pro steps retain existing license gates, checked before reading input/executing. Check failure returns a nonzero exit code without emitting partial stdout or changing the requested output file. Successful output preserves exact result bytes, with no injected newline. Recipe/input output-path aliases are refused.

Recipe file: up to 128,000 UTF-8 bytes and the existing 8,000/32,000 recipe-character limits. Input: 1,000,000 characters / 2 MiB; step output: 4 MiB. File/DOM/media pipelines are rejected. The example Base64 → Gzip → JSONPath chain is not advertised as supported: arbitrary binary steps and configurable JSONPath transforms are not implemented by this recipe contract. Existing compatible pipelines/checks are exported faithfully. Published packages may not yet include this local CLI source change; publication is a separate action. No workflow MCP execution tool was added.

## Validation

- Full unit/component regression: **7,096 passed / 20 existing skips**. The subsequent focused run passed **28 tests**, including an additional hardlink-output regression; totals overlap.
- **11 new Chromium flows passed** on the final production build: duplicate tool isolation at 310/768/1440px, explicit transfer/stale clearing, layout-only storage, optional input save/load/removal, reviewed import, real resized/compressed/converted PNG bytes, source retention across target changes, smart paste, exact recipe exports, independent simulated WebMCP registrations and rejected forged messages.
- Existing browser regression: **75 Chromium tests passed**, including all **437 routes** at 310/768/1440px and both-theme header checks. Together with the 11 new flows, **86 browser tests passed** on the final build.
- **24 light/dark axe/layout scans passed** with zero WCAG A/AA violations and zero page/frame overflow. Workbench scans covered 310/390/768/1440px with two/three panes and open saved-workspace controls; dialog/CLI scans covered 390/1440px. Screenshots were inspected.
- Web build: **834 generated pages / 248 offline assets**. MCP bundle, bundled CLI exact-Unicode-output/failure-preserves-file smoke checks, TypeScript, strict lint, generated catalog drift and `git diff --check` passed. UI token audit: **0 errors / 29 existing advisories**. Existing build CSS/autoprefixer warnings remain.
- Real-browser checks found and fixed missing iframe form permission and a narrow saved-workspace label overflow. A synthetic paste test initially targeted a frame below the viewport; scrolling it into view fixed the test without bypassing click actionability. A one-off dialog audit was rerun after waiting for page hydration before dispatching paste.
- Chromium automation only. OS clipboard gestures, Firefox/WebKit, physical devices and acceptance by a native experimental WebMCP host were not run. WebMCP pane isolation uses a simulated host. No package publication, push or deployment.
- Evidence: `/private/tmp/codestation-responsive/workspace-*` logs, axe JSON and screenshots. Local preview: `http://localhost:3101/workbench`.
