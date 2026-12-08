# Architecture — Excel Map Studio (`excel-map-site`)

`excel-map-site` is a 100% client-side Next.js 15 (App Router) visual designer for the [`excel-mapping`](../../excel-map-lib) library. Uploaded workbooks are parsed, validated, and extracted entirely in the browser—no backend API or file upload server is required.

---

## Routes

| Route | File | Purpose |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Primary Studio workspace rendering `<MapperStudio />` |
| `/home` | `src/app/home/page.tsx` | Overview landing page with product preview, capabilities, and Studio CTA |
| Error boundary | `src/app/error.tsx` | Client-side recovery screen with **Try Again** and **Reset Autosave & Retry** |
| 404 fallback | `src/app/not-found.tsx` | Clean fallback linking back to `/` and `/home` |

---

## Data Flow

```text
File / Sample Workbook
        │
        ▼
parseWorkbook(Uint8Array)          (excel-mapping)
        │
        ▼
   ParsedWorkbook ──► workbook.grid(activeSheet) ──► Grid
                                                       │
   MappingRule[] (useRulesHistory)                     │
        │                                              │
        ▼                                              ▼
validateConfig(config) ──► resolveRanges(grid, rule) ──► SpreadsheetGrid overlays
        │                                              │
        ▼                                              ▼
extractFromGrid(grid, config, opts) ─────────────► InspectorPanel / ExtractedView
```

1. **Workbook Parsing**: Files dropped onto the viewport or selected via `TopBar` are read with `file.arrayBuffer()` and parsed synchronously via `parseWorkbook(new Uint8Array(buffer))`. Built-in samples in `src/lib/samples.ts` construct `ParsedWorkbook` instances via `createGridFromArray`.
2. **State & History (`src/lib/useRulesHistory.ts`)**: `rules`, `selectedRuleIndex`, and a 50-step `undoStack`/`redoStack` live in a single `useReducer`. Rapid edits to the same rule coalesce within a 650ms window so typing a key creates one undo step. Switching samples calls `replaceAll` to clear stale history.
3. **Validation & Overlays**: Every config change runs `validateConfig(config)` in `useMemo`. Valid rules are resolved against the active `Grid` via `resolveRanges` and pre-indexed into an $O(1)$ `Map<string, CellOverlay>` inside `SpreadsheetGrid`.
4. **Live Extraction**: Valid configs run through `extractFromGrid` with user-configurable options (`valueMode`, `trim`, `strict`, `skipHiddenRows`) and display either structured tables/cards or raw JSON alongside clickable warnings.

---

## Component Hierarchy

```text
MapperStudio
├── TopBar                   # Brand link (/home), upload, samples, sheet selector, drafts, import/export, 2-click reset
├── RulesSidebar             # Collapsible left pane: rule list + RuleForm
│   └── RuleForm             # Spec v1 rule editor + EditColumnsModal
│       └── EditColumnsModal # Modal for continuous column snake_case keys & label aliases
├── SpreadsheetGrid          # Center pane: row + column virtualized grid (@tanstack/react-virtual), drag-to-move headers
├── InspectorPanel           # Collapsible right pane: Live Preview & Config JSON tabs
│   └── ExtractedView        # Structured KV/table + raw JSON output & warning jump links
├── ImportConfigModal        # Paste/upload & validate MappingConfig JSON
└── DraftsModal              # Save/load/delete named localStorage drafts
```

All three modals share `src/components/Modal.tsx` (`role="dialog"`, `aria-modal="true"`, `Escape` dismissal, backdrop click-to-close).

---

## Browser Persistence (`src/lib/drafts.ts`)

Only validated `MappingConfig` JSON is stored in `window.localStorage`—never spreadsheet files or cell values:

- `excel-map-studio:autosave:v1` — Automatically updated whenever the active config is valid and restored on initial mount.
- `excel-map-studio:drafts:v1` — Array of named `SavedDraft` entries managed via `DraftsModal`.

---

## Library Integration (`next.config.ts`)

- `excel-mapping` is linked locally via `"excel-mapping": "link:../excel-map-lib/packages/core"` and listed in `transpilePackages`.
- `next.config.ts` disables Node-only modules (`fs`, `path`, `crypto`, `stream`, `buffer`) in the client webpack bundle so `excel-mapping` runs cleanly in the browser.
