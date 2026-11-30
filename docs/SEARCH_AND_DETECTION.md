# Search and pasted-content suggestions

## Decision — 2026-11-30

Keep local format detection inside the existing tool-search fields. Remove the
second header Search button and the separate lightbulb/clipboard dialog. The
header has one search trigger; phones keep one compact top row, with the
illustrated theme switch and optional installation controls inside Menu.

Removing detection entirely would lose useful routing from structured data to
tools. Integrating it into native search removes the competing interfaces and
clipboard-permission dependency. Ordinary tool-name searches continue to use
the existing metadata search and ranking.

## Behavior

- Home, the tools directory, station catalogs, Converters, Workbench, and the
  header palette use `lib/tool-discovery.ts` through `useToolDiscovery`.
- Pasted structured text produces scoped, deduplicated suggestions in the same
  results. Select one or press Enter to fill a compatible destination's input.
  Nothing runs or navigates automatically merely because text was detected.
- Formats are suggestions based on local structural evidence. Ambiguous input
  is labeled possible; confidence percentages are not presented as calibrated
  probabilities. Validators can be suggested for malformed input.
- Only destinations with explicit text-handoff adapters are suggested. File-only
  tools, key/policy generators, unsupported subnet types, and SELECT-to-JSON
  conversions are excluded. Converter suggestions reuse real capabilities;
  JSON-to-YAML is available in Converters for valid JSON.
- The search limit is 200,000 characters. Oversized input gets a visible message,
  rather than a crash or a truncated format guess. Multiline paste handlers
  retain source line breaks and surrounding whitespace in client memory.
- The existing provider carries full source text to the selected tool, with a
  target slug, one-shot token, and 60-second expiry. No source text enters URL
  queries, storage, or requests. Refresh/new tabs start without that handoff.
  Modified-click links retain ordinary browser navigation without carrying text.
- Source edits use each destination's invalidation path. Missing adapters were
  added for timestamp, SQL, cron, Markdown, network, and conflict inputs.
- The old Workbench textarea/history panel is replaced by one native search
  field. Results appear when searching, leaving favorites and recents close by.
  Search never automatically reads the clipboard or intercepts native paste
  shortcuts. Old content-bearing triage session records are removed on startup.

Station/tool membership, canonical routes, converter sessions, WebMCP contracts,
and processing engines are unchanged. Legacy standalone `ToolLauncher` source
remains unmounted; its clipboard settings are no longer exposed in the app.

## Verification

Unit coverage includes ordinary name search, catalog scoping, compatible routes,
ambiguous/oversized text, exact multiline handoff, storage privacy, retirement
of legacy session records, and real destination controls. Browser tests in
`tests/e2e/search-discovery.spec.ts` cover all six search surfaces, source text
longer than the former 2,000-character URL truncation, refresh clearing,
query-free routes, no source-bearing requests/storage, format adapters, and
phone/tablet/desktop overflow. The responsive suite retains both themes and
12 header widths, including the one-row phone header and Menu controls.

Tests cover Chromium viewport behavior; physical-device Safari/Firefox
acceptance remains separate. No deployment is part of this change.

### Recorded local results

- Full unit/component suite: 7,007 passed, 20 skipped (214 files passed, one skipped).
- Final focused discovery/handoff checks: 32 passed, including the last helper and Markdown invalidation adjustments.
- Production build passed: 830 generated pages; 220 offline code assets. Existing CSS/autoprefixer warnings remain.
- Standalone TypeScript and strict lint passed. UI audit: 0 errors, 29 advisory warnings.
- Responsive browser suite: all 20 tests passed, including 435 routes at three widths and both-theme headers at 12 widths.
- Search browser suite: all four tests passed at 310/768/1440px, covering 18 search-surface journeys, seven format handoffs, name search, ambiguity, limits, refresh clearing, storage/request privacy, and canonical URLs. The first run hit a test-locator ambiguity between a Workbench result and recent-tool link; scoping the locator to the result card resolved it without an application change.
- Six focused header/menu axe checks (310/768/1440px, light/dark): no WCAG A/AA violations. Compact phone-header screenshots were visually inspected.

The preview remains local on port 3101. No commit, push, or deployment was made.

## Extended discovery batch (2026-11-30)

Native search now includes curated intent aliases and expandable safe examples. HAR-shaped JSON offers a **possible HAR network capture** suggestion; actual HAR validation happens in the analyzer. Station-scoped search continues to filter destinations against its registry.

**Open a local file** uses bounded content recognition and actual local parsers/decoders for supported images, PDFs, XLSX, ZIP, HAR, JSON and UTF-8 text. Handoffs carry a File or exact text in client memory, never an input-bearing URL or storage record. Recognition does not rely solely on a file extension. Ambiguous text formats are left for the user to choose. Limits and validation behavior are documented in [the feature batch](FEATURE_BATCH_2026_11_30.md).
