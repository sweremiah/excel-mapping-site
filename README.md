# Excel Map Studio (`excel-map-site`)

A client-side visual mapping designer for the [`excel-mapping`](../excel-map-lib) library. Upload an Excel or CSV workbook (or try a built-in sample), visually select header cells on an interactive spreadsheet grid, preview extracted JSON and warnings live, and export a validated `specVersion: 1` `MappingConfig` JSON file.

All spreadsheet parsing, range resolution, validation, and extraction run **100% in the browser** using `excel-mapping`'s designer primitives (`parseWorkbook`, `resolveRanges`, `extractFromGrid`, `suggestKey`, and `validateConfig`)—uploaded files never leave your machine.

---

## Features

- **100% Client-Side Workbook Parsing**: Load `.xlsx`, `.xls`, `.csv`, or `.ods` files via file picker or drag-and-drop anywhere on the window, with automatic trailing empty row/column trimming and upfront safety limit errors (`LimitExceededError`, `UnsupportedFileError`).
- **Built-in Sample Workbooks**: Start exploring immediately with two ready-to-use samples:
  - *Invoice (KV + Line Items)* — single key-value fields + continuous `below` table with merged banner cells.
  - *Quarterly KPI Matrix (Horizontal)* — continuous `right` extraction stopping at a sentinel value (`untilValue`).
- **Interactive Virtualized Spreadsheet Grid**:
  - Powered by `@tanstack/react-virtual` (both row and column virtualization) for smooth scrolling on large/wide sheets, with collapsible left/right sidebars for narrower viewports.
  - Renders merged cell spans, hidden row indicators, sticky A1 column/row headers, and live color-coded header + data range overlays from `resolveRanges`.
  - **Selected-Rule Grid Binding**: When a rule is selected in the sidebar, clicking/dragging cells reassigns its header range, and grabbing inside its highlighted header drags the header across the grid.
  - **Passive Cell Selection**: When no rule is selected, clicking/dragging cells highlights them without auto-creating rules; click **+ Map `<A1>`** or **+ Add Rule** to create a rule explicitly.
  - **Undo / Redo**: 50-step history stack for cell mapping changes (`Ctrl+Z` / `Ctrl+Y` or toolbar buttons).
- **Full `specVersion: 1` Rule Editor**:
  - Configure `key` (with `suggestKey` normalization), `occurrence` (`single` / `continuous`), `direction` (`above` for `single`; `below` / `right` / `left`), `Start From` for `single` (`Fixed Cell` with A1 `header`, or dynamic `Top` / `Bottom` sheet search with live match feedback), `rangeType` (`untilBlank`, `untilValue`, `limiter`, `cellRange`), `rangeValue`, custom continuous **Column Fields** (`columns`: `snake_case` keys + semicolon-separated label aliases with one-click auto-fill via `extractHeaderColumns`), and `expectedHeaderText` (one-click capture for layout drift detection).
  - Real-time validation via `validateConfig` with inline error details per rule.
- **Live Extraction Preview & Config Inspector**:
  - Switch between **Structured View** (key-value cards + tables) and **Raw JSON View**.
  - Toggle extraction options live (`valueMode`: `formatted` / `raw`, `trim`, `strict`, `skipHiddenRows`) and inspect clickable warnings (`HEADER_MISMATCH`, `HEADER_NOT_FOUND`, `RANGE_TRUNCATED`, `EMPTY_RESULT`, `MERGED_CELL_ADJUSTED`).
  - Import, copy, or export `MappingConfig` JSON, plus automatic `localStorage` autosave and named local drafts.

---

## Prerequisites

- **Node.js** `>= 20`
- **pnpm** (`>= 10`)
- The sibling `excel-map-lib` repository located at `../excel-map-lib` with its `packages/core` package built (`dist/` generated).

If `excel-map-lib` has not been built yet:

```bash
cd ../excel-map-lib
pnpm install
pnpm run build
```

---

## Getting Started

```bash
# Install dependencies (links ../excel-map-lib/packages/core)
pnpm install

# Start the development server
pnpm dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser (or [http://localhost:3001/home](http://localhost:3001/home) for the overview page).

### Scripts

| Command          | Description                              |
| ---------------- | ---------------------------------------- |
| `pnpm dev`       | Start the Next.js development server     |
| `pnpm build`     | Create an optimized production build     |
| `pnpm start`     | Serve the production build               |
| `pnpm typecheck` | Run strict TypeScript checking (`tsc`)   |

---

## Keyboard Shortcuts

| Shortcut                       | Action                                           |
| ------------------------------ | ------------------------------------------------ |
| `Esc`                          | Deselect the active mapping rule / cell selection |
| `Ctrl+Z` / `Cmd+Z`             | Undo the last mapping change                     |
| `Ctrl+Y` / `Cmd+Shift+Z`       | Redo the last undone mapping change              |

---

## Project Structure

```text
excel-map-site/
├── next.config.ts                  # Next.js config + excel-mapping transpile & client shims
├── package.json
└── src/
    ├── app/
    │   ├── layout.tsx              # Root layout & metadata
    │   ├── globals.css             # Tailwind CSS v4 theme & base styles
    │   ├── page.tsx                # Entry page rendering <MapperStudio />
    │   ├── home/page.tsx           # Overview landing page
    │   ├── error.tsx               # App Router error boundary with autosave recovery
    │   └── not-found.tsx           # 404 fallback page
    ├── components/
    │   ├── MapperStudio.tsx        # Top-level state, shortcuts, & excel-mapping orchestration
    │   ├── Modal.tsx               # Shared accessible modal shell (Escape, backdrop, ARIA)
    │   ├── TopBar.tsx              # Upload, sample switcher, sheet selector, import/export, drafts
    │   ├── RulesSidebar.tsx        # Mapping rules list & rule selection
    │   ├── RuleForm.tsx            # Editor for MappingRule properties & inline validation
    │   ├── EditColumnsModal.tsx    # Modal editor for continuous column keys & label aliases
    │   ├── SpreadsheetGrid.tsx     # Row/column virtualized grid, drag-to-move headers, & overlays
    │   ├── InspectorPanel.tsx      # Right pane tabs: Live Preview & Config JSON
    │   ├── ExtractedView.tsx       # Structured KV/table + raw JSON output & warnings
    │   ├── ImportConfigModal.tsx   # Paste/upload & validate MappingConfig JSON
    │   └── DraftsModal.tsx         # Save/load/delete named localStorage drafts
    └── lib/
        ├── colors.ts               # Color palette for rule overlays
        ├── drafts.ts               # localStorage autosave & named drafts helpers
        ├── ruleHelpers.ts          # Selection snapping, header move, key & rule normalization
        ├── samples.ts              # Built-in sample workbooks & starter configs
        ├── useClipboard.ts         # Safe clipboard copy hook with fallback & timer cleanup
        └── useRulesHistory.ts      # Reducer-based rules & coalesced undo/redo history
```

---

## Documentation

Additional project documentation lives in [`docs/`](./docs):

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Routing, data flow, component hierarchy, and `localStorage` persistence
- [`docs/USER_GUIDE.md`](./docs/USER_GUIDE.md) — Step-by-step guide to mapping spreadsheets, drift checks, drafts, and shortcuts
- [`docs/DEVELOPMENT.md`](./docs/DEVELOPMENT.md) — Local setup with `excel-map-lib`, scripts, and Windows/`pnpm` troubleshooting
- [`docs/CHANGELOG.md`](./docs/CHANGELOG.md) — Summary of recent additions, optimizations, and bug fixes

---

## Tech Stack

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + `lucide-react`
- **Grid Virtualization**: `@tanstack/react-virtual`
- **Extraction Engine**: `excel-mapping` (`link:../excel-map-lib/packages/core`)
