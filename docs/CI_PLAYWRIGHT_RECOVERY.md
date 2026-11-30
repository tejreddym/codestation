# Sharded Playwright recovery — 2026-11-30

Inspected both job logs from [Checks run 46395133980](https://github.com/tejreddym/codestation/actions/runs/46395133980). The dependency audit, unit verification and cross-browser media job passed. Chromium shard 1 failed its `/docs` 310px overflow check; shard 2 failed three command-palette smoke tests. Both shards also recorded initialization-related flaky cases.

## Causes and corrections

- The docs search input retained its intrinsic minimum width, producing a 329px document on the Linux runner's 310px viewport. It now allows shrinking, while its keyboard hint stays readable. A regression exercises wider monospace input metrics, typing and clearing at 310px.
- Three smoke tests still selected the old search placeholder. They now select the dialog's accessible combobox and retain search, navigation, theme, keyboard and accessibility assertions.
- The palette's examples and local-file disclosures add real Tab stops. The shared trap now includes summaries and excludes inputs inside closed disclosures or hidden sections. A nested-disclosure unit regression and browser focus-cycle assertions cover forward/backward wrapping and Escape restoration.
- Batch file selection could reach server-rendered controls before the linked recipe had initialized. Applying the recipe then remounted the runner and discarded the selection. Batch controls now mount after initial recipe parsing. A browser regression holds JavaScript responses, verifies the initial loading state, releases hydration, selects a file and runs it successfully.
- The synthetic native-paste browser test could dispatch before the application registered its listener. It now confirms a real interactive palette open/close cycle before dispatching paste. Native editor behavior and input privacy assertions remain.

Worker counts, timeout limits, retry defaults and existing skips are retained. Local shard acceptance runs explicitly use zero retries. No dependency changes, input persistence, uploads, new tool identities or station changes are introduced.

## Verification

Focused unit/component coverage: **24 passed**. Targeted real-browser regressions: **5 passed**. TypeScript, strict lint, generated MCP catalog drift and production build passed (**834 pages / 248 offline assets**). UI token audit: **0 errors / 29 existing advisories**. **Both complete local shards passed with zero retries: 64 tests in shard 1 and 63 in shard 2 (127 total)**. Coverage includes all 437 routes at 310/768/1440px, all 30 station landings and the complete smoke/accessibility suite. GitHub checks evaluate the pushed repair commit; this source record describes the completed local acceptance.

Evidence is under `/private/tmp/codestation-responsive/ci-*`, including the original job logs, local reproduction, targeted checks and full shard logs. The three stale-placeholder failures were reproduced locally before correction. The original dependency remediation remains separate: all 13 original Dependabot alerts were confirmed fixed after commit `364f8da`.
