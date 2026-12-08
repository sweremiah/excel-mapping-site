# User Guide — Excel Map Studio

This guide walks through loading a workbook, creating mapping rules visually on the grid, previewing extracted output, and exporting a `specVersion: 1` JSON configuration.

---

## 1. Load a Workbook

When you first open the Studio, the **Left Side** shows the **Mapping** section and the **Right Side** shows an empty upload area (the Excel grid stays hidden until you load a sheet):

- **Upload a file**: Click **Upload a Sheet** (in the Right Side or top bar) or drag and drop any `.xlsx`, `.xls`, `.csv`, or `.ods` file anywhere onto the Studio window. All parsing happens locally in your browser.
- **Try Sample Sheet**: Click **Try Sample Sheet** in the Right Side empty state to load the built-in **Invoice (KV + Line Items)** sample workbook immediately.
- **Switch sheets**: Once a workbook is loaded, use the **Sheet** dropdown to preview another worksheet and choose how `MappingConfig.sheet` is saved (`by name`, `by index`, or `first (null)`).

---

## 2. Select Cells & Create Rules

- **Passive selection (no rule selected)**: Click or drag across cells on the spreadsheet grid to highlight them, then click **+ Map `<A1>`** in the grid toolbar (or **+ Add Rule** in the sidebar) to create a rule.
- **Editing an active rule**: Click any rule in the left **Mapping Rules** sidebar (or double-click its overlay on the grid). While selected:
  - Clicking or dragging new cells reassigns the rule's header range.
  - Grabbing inside the highlighted header cells drags the entire header span to a new position.
  - Press `Esc` or click **Done** in the toolbar to deselect.

---

## 3. Configure Rule Properties

### Occurrence & Direction
- **Single**: Extracts one scalar value:
  - **Start From**:
    - **Fixed Cell** — reads the adjacent cell relative to an A1 header (`above`, `below`, `right`, or `left`).
    - **Exact Cell** — retrieves the value directly from the specified A1 cell itself (no direction offset).
    - **Top / Bottom** — dynamically searches the sheet top-to-bottom or bottom-to-top for matching header text and reads in the selected direction.
- **Continuous**: Extracts an array of records starting from a horizontal or vertical header range (`below`, `right`, or `left`).
  - **Stopping Rule (`rangeType`)**:
    - `untilBlank` — stops at the first blank row/column.
    - `untilValue` — stops before a sentinel text (e.g., `"Subtotal"` or `"YTD Total"`).
    - `limiter` — extracts at most $N$ records.
    - `cellRange` — stops at an explicit 1-based end row or column letter.

### Column Fields & Drift Detection
- **Column Fields (`columns`)**: For continuous rules, click **Auto-fill** to generate `snake_case` keys from the current sheet headers, or click **Edit** to customize output keys and semicolon-separated label aliases (e.g., `BARCODE;ITEM CODE`).
- **Expected Header Text**: Click **Capture** to record the current header cell text. If a future workbook's headers shift or change, extraction emits a `HEADER_MISMATCH` warning.

---

## 4. Preview, Validate & Export

Scroll down below the Mapping + Excel workspace—or click **Preview & JSON ↓** in the top bar—to view the full-width **Live Preview & Config JSON** section:

- **Live Preview tab**: Toggle between **Structured** (cards + tables) and **JSON** views, adjust extraction options (`formatted`/`raw`, `trim`, `strict`, `skipHidden`), and click any warning card to jump straight to the offending rule.
- **Config JSON tab**: View validation status and copy the full `MappingConfig` JSON (works even before a sheet is uploaded).
- **Back to Workspace ↑**: Click the button in the Inspector header to scroll smoothly back up to the Mapping + Excel workspace.
- **Import / Export**: Use **Import JSON** to paste or load an existing config, **Copy Config** to copy to clipboard, or **Export JSON** to download `<filename>.mapping.json`. Nothing is saved to a server or `localStorage`.
- **Clear All Rules**: Click the reset icon (`↺`) twice to clear all rules in the current session.

---

## Keyboard Shortcuts & Layout Controls

| Control / Shortcut | Action |
| --- | --- |
| `Esc` | Close active modal, or deselect active rule / cell selection |
| `Ctrl+Z` / `Cmd+Z` | Undo last mapping change |
| `Ctrl+Y` / `Cmd+Shift+Z` | Redo undone mapping change |
| Left / Right panel icons (grid toolbar) | Collapse or expand the Rules sidebar and Inspector panel on narrower screens |
| Top-left indigo icon | Navigate to the `/home` overview page |
