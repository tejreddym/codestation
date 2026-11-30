# Code Station

[![Checks](https://github.com/tejreddym/codestation/actions/workflows/ci.yml/badge.svg)](https://github.com/tejreddym/codestation/actions/workflows/ci.yml)
[![npm codestation-mcp](https://img.shields.io/npm/v/codestation-mcp?label=codestation-mcp)](https://www.npmjs.com/package/codestation-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![tejreddym/codestation MCP server](https://glama.ai/mcp/servers/tejreddym/codestation/badges/score.svg)](https://glama.ai/mcp/servers/tejreddym/codestation)

Code Station is a browser-first developer toolbox featuring **385 utilities (380+)** across **30 specialized stations** for formatting, converting, hashing, inspecting, compressing, and generating data — **100% locally in the browser** with zero server uploads or accounts required.

- **Web App:** [codestation.in](https://codestation.in)
- **WebMCP Native Integration:** Supported tools expose the browser-native `document.modelContext` protocol so AI browser agents can discover and execute utilities directly on the page.
- **Local MCP Server (`codestation-mcp` v1.2.1):** Connect local developer utilities directly to Claude Desktop, Cursor, and MCP-compatible agents (`npx codestation-mcp`).

## Code Station Speed

[Code Station Speed](https://speed.codestation.in/?auto=0) is a separate companion
product for measuring internet download/upload speed, latency, jitter, packet
loss, bufferbloat, and connection stability. It includes local history,
JSON/CSV exports, one themed summary PNG, and self-contained summary links.
Tests transfer generated data to and from a Cloudflare edge and use bandwidth.
The link above opens without automatic testing; normal homepage visits start a
Standard test. Read its [About](https://speed.codestation.in/about) and
[Privacy](https://speed.codestation.in/privacy) pages for details.

Speed is maintained in a separate private repository and has its own proprietary
license. This repository's license and registered tool/station counts are unchanged.

## Visual Overview

| Light Mode | Dark Mode |
| --- | --- |
| ![Code Station Homepage Light Mode](docs/homepage-redesign/after/after-desktop-light-viewport.jpg) | ![Code Station Homepage Dark Mode](docs/homepage-redesign/after/after-desktop-dark-viewport.jpg) |

## Getting Started

Requirements: **Node.js `>=22.13.0 <23`** (validated with `22.19.0` via `.nvmrc`) and **npm `10.x`** (`10.9.3`).

```bash
npm ci
npm run dev
```

Checks:
- `npm run lint` — ESLint checks (completes with the project's existing warnings; do not introduce new warnings or errors)
- `npm run audit:ui` — validates design tokens in `app/styles/tokens.css` (`0` errors required)
- `npm run typecheck` — strict TypeScript check (`tsc --noEmit`)
- `npm test` — Vitest unit, component, and registry contract suites
- `npm run build` — copies self-hosted PDF.js assets, builds Next.js, and generates the offline manifest

> Stop any active `next dev` / `next start` server using `.next` before running `npm run build`. To preview a finished build: `npm run start -- -p 3001`.

### Local MCP Server (`codestation-mcp` v1.2.1)

The companion MCP package lives in [`packages/codestation-mcp`](packages/codestation-mcp/package.json) (`codestation-mcp` v1.2.1):

```bash
npm run build:mcp
npm run mcp
```

## Stations & Highlights

The [multi-tool workbench](https://codestation.in/workbench) opens two or three independent panes with supported text/file handoffs. Save named layouts locally, optionally include text inputs, and import/export `.codestation.json` files. Pasting supported content outside an editor offers a matching tool. See [Workspace Superpowers](docs/WORKSPACE_SUPERPOWERS.md) for supported controls, privacy and limits.

The [workflow builder](https://codestation.in/workflows) exports compatible text recipes for the local CLI source build:

```bash
codestation-mcp workflow --recipe ./recipe.json --in ./input.txt --out ./output.txt --no-update-check
```

Build with `npm run build:mcp` first; published package availability is separate. Recipe checks and registered Node-pure text steps share the browser engine. Browser-only/file transformations are excluded.

Code Station organizes **385 tools across 30 stations**, including:
- **JSON & Data, Encoding, Text, Regex, SQL & Database, Spreadsheet, Markdown, YAML/XML/TOML**
- **Security, WebPKI & Advanced Cryptography, Compression & Archives (ZIP/TAR/Gzip)**
- **PDF & Video Studios** — client-side PDF merge, split, rotate, watermark, reorder, compress (`pdf-compressor`), video thumbnail & Canva-style overlay editor (`video-thumbnail-generator`), and browser-side video trimmer (`video-trimmer`)
- **Date & Time, Cron, Color & CSS, Frontend CSS Playground, Code Generation, Network & DevOps, Developer Math, Git & Version Control, Finance & Calculators, Productivity (Pomodoro & Invoice Generator)**

For full Date & Time conventions, see [`docs/DATE_TIME_STATION.md`](docs/DATE_TIME_STATION.md). Run just the Date & Time station suite with:
`npm test -- lib/tools/date-time-station.test.ts config/date-time-tools.test.ts components/DateTimeStation.test.tsx`.

## Project Context

- [`AGENTS.md`](AGENTS.md) — working rules for contributors and agents
- [`PROJECT_STATUS.md`](PROJECT_STATUS.md) — current state and known gaps
- [`HANDOFF.md`](HANDOFF.md) — resumable handoff
- [`TODO.md`](TODO.md) — prioritized work
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — intended boundaries
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — recorded decisions
- [`docs/archive/HISTORICAL_LOGS.md`](docs/archive/HISTORICAL_LOGS.md) — archived session & milestone logs

## Environment

Copy `.env.example` to `.env.local` when local configuration is needed. `NEXT_PUBLIC_SITE_URL` controls canonical URLs and sitemap output. The confirmed production value is `https://codestation.in`; supply this value to production builds as well as local configuration. Do not commit secrets.

## Cloudflare Deployment

The production target is Cloudflare Workers through the OpenNext adapter. The repository includes `wrangler.jsonc`, `open-next.config.ts`, and `npm run preview`, `npm run deploy`, and `npm run upload` commands. Read [`docs/CLOUDFLARE_DEPLOYMENT.md`](docs/CLOUDFLARE_DEPLOYMENT.md) before connecting Workers Builds or the `codestation.in` custom domain.

## Contributing, Security & Licensing

- **Contributing:** See [`CONTRIBUTING.md`](CONTRIBUTING.md) for setup, verification commands, and how to add a tool via `lib/engine/`.
- **Security:** See [`SECURITY.md`](SECURITY.md) for responsible disclosure, response SLAs, and scope.

### Licensing

Code Station's open-source web app, browser utilities, and local MCP server/CLI are licensed under the **MIT License**:
- **Browser Tools, Web App & MCP Server/CLI ([`LICENSE`](LICENSE) — MIT):** All **385 browser-local tools**, stations, UI components, WebMCP integration, pure client-side engines in `lib/tools/`, and the local MCP server & pipeable CLI (`mcp/`, `packages/codestation-mcp/`) are open source under the **MIT License**.
- **Billing & License Backend ([`COMMERCIAL_LICENSE.md`](COMMERCIAL_LICENSE.md)):** Only the hosted Pro license issuance, verification, revocation, and Razorpay billing backend endpoints (`app/api/`) remain governed by the **Code Station Commercial License**. Managed Pro/Team license keys for hosted validation and support are available from [codestation.in/pro](https://codestation.in/pro).

## Discovery and workflow improvements

Search examples and intent aliases, compatible output handoffs, metadata-only project collections, content-based local file discovery, genuine local BPE token counting, workflow recovery and the HAR Network Analyzer are documented in [the November 30 feature batch](docs/FEATURE_BATCH_2026_11_30.md).

Processed file-output chaining, batch recipe runs, HAR comparison and portable project collections are described in [Connected Workflows](docs/CONNECTED_WORKFLOWS.md).

Explicit JSON/CSV field redaction, consistent session aliases and reviewed reproduction ZIPs are described in [Reviewed Redaction](docs/REVIEWED_REDACTION.md). Try `/tools/data-redactor` and its built-in example.

Workflow recipes support explicit JSON field/schema checks, unique CSV keys, row-count ranges and nonempty results. Passing checks forward the original value; failing files stop independently. See [Workflow Checks](docs/WORKFLOW_CHECKS.md).
