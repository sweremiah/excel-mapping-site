# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Software developers (JavaScript/TypeScript in Node.js, browsers, Bun, or Deno, as well as developers in other languages via the CLI) who need to extract structured JSON from messy, non-tabular Excel (`.xlsx`, `.xls`, `.ods`) and CSV spreadsheets without writing brittle cell-loop parsing code.

## Product Purpose

Excel Map Studio (`excel-map-site`) is the visual companion designer for the `@jeremiahmanalang/excel-mapping` npm library. Developers use the studio to load sample workbooks, visually select headers and table ranges on a grid, verify extracted JSON and drift warnings live, and export a validated `specVersion: 1` `MappingConfig` JSON file that `@jeremiahmanalang/excel-mapping` consumes in production.

Success means a developer can go from a messy spreadsheet to a working, spec-valid `mapping.config.json` and integrate `@jeremiahmanalang/excel-mapping` into their codebase in minutes.

## Positioning

A developer-first **visual designer + declarative npm extraction engine** pair: the studio runs the exact same `excel-mapping` core primitives (`parseWorkbook`, `resolveRanges`, `extractFromGrid`, `extractHeaderColumns`, `suggestKey`, `validateConfig`) 100% client-side in the browser, so what a developer previews in the studio is guaranteed to match what `@jeremiahmanalang/excel-mapping` extracts in Node.js, the browser, or via CLI.

## Operating Context

- **Workflow**: Load sample workbook → visually click/drag cells to define single key-value and continuous table rules → inspect live extracted output and layout-drift warnings → export `*.mapping.json` → run `@jeremiahmanalang/excel-mapping` in Node.js, browser, or CLI (`npx excel-mapping extract`).
- **Ecosystem**: Two sibling repositories planned under a shared GitHub Organization: `excel-map-lib` (the `@jeremiahmanalang/excel-mapping` core library & CLI) and `excel-map-site` (Excel Map Studio + `/home` landing page).
- **Creator**: Built and maintained by Jeremiah L. Manalang (attribution with Portfolio and LinkedIn links on the site).

## Capabilities and Constraints

- **100% client-side spreadsheet parsing**: Uploaded workbooks are parsed strictly in-memory in the browser and never uploaded to any server.
- **Supported formats**: `.xlsx`, `.xls`, `.csv`, `.ods` (via `excel-mapping` / SheetJS adapter; cached values only, no formula evaluation).
- **Specification**: Declarative `specVersion: 1` `MappingConfig` JSON validated with Zod / JSON Schema.
- **Community feedback (planned)**: A Supabase-backed submit-only suggestions & feedback form on `/home` (submissions stored privately in Supabase, not displayed publicly). Spreadsheet data remains strictly client-side and never touches Supabase.
- **Package metrics (planned)**: Live npm download count for `@jeremiahmanalang/excel-mapping` fetched server-side from the npm Downloads API.
- **Binding visual constraint**: Brand accent color is emerald green derived from the site logo (`#059669` primary, `#10B981`–`#047857` gradient).
- **Open / undecided facts**:
  - Final GitHub Organization URL (hosting `excel-map-lib` and `excel-map-site`).
  - Final Portfolio URL and LinkedIn URL for creator attribution.
  - Supabase project URL / keys and whether initial suggestions require moderation or publish immediately.

## Brand Commitments

- **Product names**: **Excel Map Studio** (`excel-map-site`) and **`@jeremiahmanalang/excel-mapping`** (`excel-map-lib`).
- **Voice**: Technical, concise, developer-to-developer, grounded in real code and real spreadsheet artifacts—no vague marketing hype.
- **Accent color**: Logo emerald green (`#059669` / `#10B981` → `#047857`).

## Evidence on Hand

- Live npm package metadata and API docs in `../excel-map-lib/packages/core/package.json` and `../excel-map-lib/README.md` (`@jeremiahmanalang/excel-mapping` v0.1.0, MIT license, Node >= 20, browser + Node + CLI).
- Real client-side extraction primitives (`extractFromGrid`, `resolveRanges`, `validateConfig`) already linked in `excel-map-site`, usable directly in interactive landing-page demos.
- Live npm download numbers to be fetched from `https://api.npmjs.org/downloads/...` (do not fabricate counts if the API fails or returns zero).
- No customer testimonials, logos, or third-party benchmarks exist—do not invent them.

## Product Principles

1. **Developer-first clarity**: Lead with real spreadsheets, real JSON, and copy-pasteable `@jeremiahmanalang/excel-mapping` code rather than abstract marketing claims.
2. **Engine parity**: Every interactive preview on the site should reflect real `excel-mapping` extraction behavior, not faked static mocks.
3. **Zero-upload privacy boundary**: Spreadsheet parsing stays 100% local in the browser; any backend (such as Supabase) is strictly scoped to opt-in community suggestions.
4. **Studio-to-code continuity**: Make the handoff from visual mapping in Excel Map Studio to running `@jeremiahmanalang/excel-mapping` in production effortless and obvious.
