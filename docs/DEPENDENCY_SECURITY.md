# Dependency remediation — 2026-11-30

The security update targets all 13 Dependabot alerts originally reported against the root `package-lock.json`. These comprise two critical, three high and eight moderate advisories. Alerts are resolved by changing the installed graph; none are dismissed or suppressed.

## Changes and compatibility

| Dependency path | Previous resolution | Updated resolution | Reason |
| --- | --- | --- | --- |
| Vitest | 3.2.7 | 4.1.12 | Includes the patched mocker and removes Tinypool entirely, eliminating both critical Tinypool advisories. |
| OpenNext Cloudflare | 1.20.16 | 1.20.19 | Upstream patch upgrades AWS adapter/minifier dependencies and resolves glob to 14.0.7. No glob override is needed. |
| Next.js → PostCSS | 8.4.31 | 8.5.34 | Scoped override retains Next.js 15 and replaces its pinned vulnerable PostCSS dependency. |
| TypeScript ESLint → minimatch | 10.2.6 | 11.0.9 | Override applies only to the affected `>=7 <11.0.1` range; older unaffected major lines remain unchanged. |
| ExcelJS → uuid | 8.3.2 | 11.1.1 | Scoped override uses the patched release with CommonJS exports compatible with ExcelJS's `require('uuid').v4` call. |

Vitest is pinned to the patched 4.1 release rather than introducing a further major upgrade. Its Vite 8 dependency uses Oxc, so the test configuration now explicitly selects the automatic JSX runtime through `oxc.jsx.runtime`. Three Web Audio constructor mocks now use normal functions rather than arrow functions, as required by Vitest 4's constructor mocking. These changes preserve the test contracts without changing application behavior. Test assertions, skips and timeouts are not relaxed.

The project continues to require Node 22.13+; the recorded validation uses Node 22.23.5 and npm 10.9.11. Installation uses `npm ci` with the checked-in lockfile and existing `.npmrc`. No `npm audit fix --force`, registry substitution, manual lockfile integrity edits or node_modules patches are used. Remove overrides only when upstream manifests resolve patched versions and the same checks pass.

## Verification scope

- Initial full npm audit: 17 vulnerable dependency entries, including inherited findings. Dependabot reports 13 distinct advisory alerts; these counts measure different things.
- Patched lockfile, clean installation and full npm audit: **zero known vulnerabilities**, including development dependencies.
- Every installed lockfile resolution was compared against the vulnerable version range in each of the 13 original alerts: **zero matches**.
- GitHub's main verification job now runs `npm audit --audit-level=moderate` immediately after installation. Moderate, high or critical findings in runtime or development dependencies fail that job. The existing weekly production-only report remains separate.
- Final full regression: **7,097 tests passed / 20 existing skips** across 230 passing test files. TypeScript, strict lint, MCP bundle and generated catalog drift checks passed. An initial Vitest 4 run exposed the obsolete esbuild JSX option and three arrow-function constructor mocks; the migration corrected both without changing assertions. Focused React/spreadsheet/workbench coverage (276 tests) and audio coverage (5 tests) also passed; these overlap the full run. The production build generated **834 pages / 248 offline assets** and the OpenNext Worker bundle completed. **42 Chromium browser tests passed**, including real XLSX/PDF/image output handoffs, pane isolation, snapshots, HAR comparison and recipe behavior at phone/tablet/desktop widths. UI audit: **0 errors / 29 existing advisories**. Existing CSS/autoprefixer warnings and the Vite warning about its future native config loader remain non-blocking.

Evidence is recorded under `/private/tmp/codestation-responsive/dependency-*`, including the original advisory metadata, full audit JSON, version-range comparison and test/build logs. GitHub re-evaluates the pushed lockfile; no manual alert dismissals are part of this remediation.

This update changes the repository's installed dependency graph. It does not publish a new `codestation-mcp` npm package. Root npm overrides are not inherited by consumers installing that package; its separate release needs its own dependency audit and packaging review.

## Primary references

- [Vitest 4 migration and Tinypool removal](https://v4.vitest.dev/guide/migration)
- [Vite shared transform configuration](https://vite.dev/config/shared-options.html#oxc)
- [Tinypool run-options advisory](https://github.com/advisories/GHSA-85c8-ppgw-ccpr)
- [Glob cancellation advisory](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)
- [UUID buffer-bounds advisory and patched versions](https://github.com/advisories/GHSA-w5hq-g745-h8pq)
