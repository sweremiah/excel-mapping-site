# Changelog — `excel-map-site`

## Unreleased

### Added
- **`/home` landing page** (`src/app/home/page.tsx`): Editorial two-column hero with live A1 spreadsheet-to-JSON visual preview, three capability boxes, launch CTA band, and responsive 4-column footer.
- **Clickable brand icon**: Made the top-left `FileSpreadsheet` icon in `TopBar` link to `/home`.
- **Resilience routes**: Added `src/app/error.tsx` (with **Try Again** and **Reset Autosave & Retry**) and `src/app/not-found.tsx`.
- **Shared utilities & accessible modal**:
  - `src/components/Modal.tsx` with `role="dialog"`, `aria-modal="true"`, `Escape` dismissal, and backdrop click-to-close.
  - `src/lib/useClipboard.ts` with async error handling, `execCommand` fallback, and timer cleanup.
  - `src/lib/useRulesHistory.ts` reducer-based undo/redo history with 650ms edit coalescing and history reset on sample switches.
- **Collapsible sidebars**: Added left/right panel toggles in the `SpreadsheetGrid` toolbar for narrower viewports.
- **Top/Bottom single search & Column Fields**: Added `Start From` (`Fixed Cell` / `Top` / `Bottom`) search mode in `RuleForm` and `EditColumnsModal` for custom continuous column keys and label aliases.
- **Documentation**: Created `docs/` (`ARCHITECTURE.md`, `USER_GUIDE.md`, `DEVELOPMENT.md`, `CHANGELOG.md`).

### Changed
- Configured `dev` and `start` scripts in `package.json` to use port `3001`.
- Optimized `SpreadsheetGrid` with an $O(1)$ precomputed overlay cell map and horizontal column virtualization (`@tanstack/react-virtual`).
- Memoized `JSON.stringify(config, null, 2)` in `InspectorPanel` so it only runs when the Config JSON tab is active.
- Added 2-click inline confirmation (`Clear all?`) on the destructive reset button in `TopBar`.
- Removed unused direct `zod` dependency from `package.json`.

### Fixed
- Fixed `ExtractedView` structured table rendering to look up cells by column key (`row[col]`) rather than `Object.values(row)`.
- Guarded viewport `onDragOver` so only file drags (`e.dataTransfer.types.includes("Files")`) activate the upload overlay.
- Fixed `RulesSidebar` row keys (`key={idx}`) so editing a rule's `key` no longer remounts the list row on every keystroke.
- Reset `ImportConfigModal` state on close and added `try/catch` around `file.text()`.
- Paused `MapperStudio`'s global `Escape` deselect shortcut while modals are open.
