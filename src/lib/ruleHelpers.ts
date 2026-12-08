import {
  colLettersToIndex,
  extractHeaderColumns,
  formatA1Ref,
  indexToColLetters,
  MAX_EXCEL_COLUMN,
  parseCellAddress,
  suggestKey,
  type CellAddress,
  type ContinuousRangeType,
  type Direction,
  type Grid,
  type HeaderRange,
  type MappingRule,
  type Occurrence,
  type RangeType,
} from "excel-mapping";

/**
 * Generates a unique snake_case key from human-readable text using excel-mapping's suggestKey.
 */
export function makeUniqueKey(
  rawLabel: string,
  existingKeys: readonly string[],
  excludeKey?: string,
): string {
  const base = suggestKey(rawLabel) || "field";
  const taken = new Set(existingKeys.filter((k) => k !== excludeKey));
  if (!taken.has(base)) {
    return base;
  }
  let suffix = 2;
  while (taken.has(`${base}_${suffix}`)) {
    suffix += 1;
  }
  return `${base}_${suffix}`;
}

/**
 * Reads the trimmed text of each cell in header.start..header.end in reading order.
 */
export function captureExpectedHeaders(grid: Grid, header: HeaderRange | null): string[] {
  if (!header) {
    return [];
  }
  const start = parseCellAddress(header.start);
  const end = parseCellAddress(header.end);
  if (!start || !end) {
    return [];
  }

  const minRow = Math.min(start.row, end.row);
  const maxRow = Math.max(start.row, end.row);
  const minCol = Math.min(start.col, end.col);
  const maxCol = Math.max(start.col, end.col);

  const texts: string[] = [];
  if (minRow === maxRow) {
    for (let c = minCol; c <= maxCol; c += 1) {
      texts.push(grid.getText(minRow, c));
    }
  } else {
    for (let r = minRow; r <= maxRow; r += 1) {
      texts.push(grid.getText(r, minCol));
    }
  }
  return texts;
}

/**
 * Snaps an arbitrary 2-point grid drag into a valid 1D header span (single cell, row span, or col span).
 */
export function snapSelectionToHeader(
  anchor: CellAddress,
  focus: CellAddress,
): { start: CellAddress; end: CellAddress; axis: "single" | "horizontal" | "vertical" } {
  const rowSpan = Math.abs(focus.row - anchor.row);
  const colSpan = Math.abs(focus.col - anchor.col);

  if (rowSpan === 0 && colSpan === 0) {
    return { start: anchor, end: anchor, axis: "single" };
  }

  if (colSpan >= rowSpan) {
    const startCol = Math.min(anchor.col, focus.col);
    const endCol = Math.max(anchor.col, focus.col);
    return {
      start: { row: anchor.row, col: startCol },
      end: { row: anchor.row, col: endCol },
      axis: "horizontal",
    };
  }

  const startRow = Math.min(anchor.row, focus.row);
  const endRow = Math.max(anchor.row, focus.row);
  return {
    start: { row: startRow, col: anchor.col },
    end: { row: endRow, col: anchor.col },
    axis: "vertical",
  };
}

/**
 * Builds a brand-new spec-valid MappingRule from a click/drag selection on the Grid.
 */
export function buildRuleFromSelection(
  grid: Grid,
  anchor: CellAddress,
  focus: CellAddress,
  existingKeys: readonly string[],
): MappingRule {
  const { start, end, axis } = snapSelectionToHeader(anchor, focus);
  const header: HeaderRange = {
    start: formatA1Ref(start),
    end: formatA1Ref(end),
  };

  const expected = captureExpectedHeaders(grid, header);
  const labelHint = expected.find((t) => t.length > 0) ?? header.start;

  if (axis === "single") {
    // Smart direction heuristic: default to "right", unless right is blank and below has data
    let direction: Direction = "right";
    if (grid.isBlank(start.row, start.col + 1) && !grid.isBlank(start.row + 1, start.col)) {
      direction = "below";
    }
    return {
      key: makeUniqueKey(labelHint, existingKeys),
      direction,
      occurrence: "single",
      header,
      rangeType: null,
      rangeValue: null,
      expectedHeaderText: expected.some((t) => t.length > 0) ? expected : null,
    };
  }

  const direction: "below" | "right" = axis === "horizontal" ? "below" : "right";
  const keyBase = axis === "horizontal" ? `${labelHint}_table` : `${labelHint}_series`;
  const autoColumns = extractHeaderColumns(grid, header, direction);

  return {
    key: makeUniqueKey(keyBase, existingKeys),
    direction,
    occurrence: "continuous",
    header,
    rangeType: "untilBlank",
    rangeValue: null,
    columns: autoColumns.length > 0 ? autoColumns : null,
    expectedHeaderText: expected.some((t) => t.length > 0) ? expected : null,
  };
}

/**
 * Applies a click/drag selection to an existing rule while keeping its fields spec-consistent.
 */
export function applySelectionToRule(
  rule: MappingRule,
  grid: Grid,
  anchor: CellAddress,
  focus: CellAddress,
): MappingRule {
  const { start, end, axis } = snapSelectionToHeader(anchor, focus);
  const header: HeaderRange = {
    start: formatA1Ref(start),
    end: formatA1Ref(end),
  };

  let occurrence: Occurrence = rule.occurrence;
  let direction: Direction = rule.direction;
  let rangeType: RangeType | null = rule.rangeType;
  let rangeValue: string | number | null = rule.rangeValue;

  if (axis === "single") {
    if (occurrence === "single") {
      if (rangeType !== "exact") {
        rangeType = null;
      }
      rangeValue = null;
    }
  } else if (axis === "horizontal") {
    occurrence = "continuous";
    direction = "below";
    if (rangeType === null) {
      rangeType = "untilBlank";
      rangeValue = null;
    }
  } else {
    occurrence = "continuous";
    if (direction === "below") {
      direction = "right";
    }
    if (rangeType === null) {
      rangeType = "untilBlank";
      rangeValue = null;
    }
  }

  const nextExpected =
    rule.expectedHeaderText !== null && rule.expectedHeaderText !== undefined
      ? captureExpectedHeaders(grid, header)
      : rule.expectedHeaderText;

  let nextColumns = rule.columns;
  if (occurrence === "continuous" && direction !== "above") {
    const extracted = extractHeaderColumns(grid, header, direction);
    if (rule.columns && rule.columns.length > 0) {
      // Preserve custom key/label alias definitions for headers whose label still matches
      const existingByLabel = new Map<string, (typeof rule.columns)[number]>();
      for (const col of rule.columns) {
        for (const lbl of col.labels) {
          const norm = lbl.trim().toLowerCase();
          if (norm.length > 0 && !existingByLabel.has(norm)) {
            existingByLabel.set(norm, col);
          }
        }
      }
      const usedKeys = new Set<string>();
      nextColumns = extracted.map((fresh) => {
        const firstLabel = fresh.labels[0]?.trim().toLowerCase();
        const prev = firstLabel ? existingByLabel.get(firstLabel) : undefined;
        if (prev && !usedKeys.has(prev.key)) {
          usedKeys.add(prev.key);
          return prev;
        }
        usedKeys.add(fresh.key);
        return fresh;
      });
    } else {
      nextColumns = extracted.length > 0 ? extracted : null;
    }
  }

  return normalizeRule({
    ...rule,
    header,
    occurrence,
    direction,
    rangeType,
    rangeValue,
    columns: nextColumns,
    expectedHeaderText: nextExpected,
  });
}

/**
 * Translates an existing rule's header range by (deltaRow, deltaCol), preserving span size.
 */
export function moveRuleHeader(
  rule: MappingRule,
  grid: Grid,
  deltaRow: number,
  deltaCol: number,
): MappingRule {
  if (deltaRow === 0 && deltaCol === 0) return rule;
  if (rule.header === null) return rule;
  const start = parseCellAddress(rule.header.start);
  const end = parseCellAddress(rule.header.end);
  if (!start || !end) return rule;

  const minRow = Math.min(start.row, end.row);
  const minCol = Math.min(start.col, end.col);
  const clampedDeltaRow = Math.max(-minRow, deltaRow);
  const clampedDeltaCol = Math.max(-minCol, deltaCol);

  if (clampedDeltaRow === 0 && clampedDeltaCol === 0) return rule;

  const nextHeader: HeaderRange = {
    start: formatA1Ref({ row: start.row + clampedDeltaRow, col: start.col + clampedDeltaCol }),
    end: formatA1Ref({ row: end.row + clampedDeltaRow, col: end.col + clampedDeltaCol }),
  };

  const nextExpected =
    rule.expectedHeaderText !== null && rule.expectedHeaderText !== undefined
      ? captureExpectedHeaders(grid, nextHeader)
      : rule.expectedHeaderText;

  return normalizeRule({
    ...rule,
    header: nextHeader,
    expectedHeaderText: nextExpected,
  });
}

/**
 * Ensures dependent fields (rangeType, rangeValue, header.end, direction) remain spec-valid after edits.
 */
export function normalizeRule(rule: MappingRule): MappingRule {
  const next: MappingRule = { ...rule };

  if (next.occurrence === "single") {
    const isSearchMode = next.rangeType === "top" || next.rangeType === "bottom";
    const expectedHeaderText =
      next.expectedHeaderText && next.expectedHeaderText.length > 1
        ? [next.expectedHeaderText[0]!]
        : next.expectedHeaderText;

    if (isSearchMode) {
      return {
        ...next,
        header: null,
        rangeType: next.rangeType,
        rangeValue: typeof next.rangeValue === "string" ? next.rangeValue : "",
        columns: null,
        expectedHeaderText,
      };
    }

    const fixedStart = next.header?.start || "A1";
    const isExactMode = next.rangeType === "exact";
    return {
      ...next,
      header: { start: fixedStart, end: fixedStart },
      rangeType: isExactMode ? "exact" : null,
      rangeValue: null,
      columns: null,
      expectedHeaderText,
    };
  }

  // occurrence === "continuous"
  const direction: Direction = next.direction === "above" ? "below" : next.direction;
  const rangeType: ContinuousRangeType =
    next.rangeType === "cellRange" ||
    next.rangeType === "limiter" ||
    next.rangeType === "untilValue" ||
    next.rangeType === "untilBlank"
      ? next.rangeType
      : "untilBlank";
  let rangeValue = next.rangeValue;
  let header: HeaderRange = next.header ?? { start: "A1", end: "A1" };

  if (rangeType === "untilBlank") {
    rangeValue = null;
  } else if (rangeType === "limiter") {
    if (typeof rangeValue !== "number" || !Number.isInteger(rangeValue) || rangeValue < 1) {
      rangeValue = 5;
    }
  } else if (rangeType === "untilValue") {
    if (typeof rangeValue !== "string") {
      rangeValue = "Total";
    }
  } else if (rangeType === "cellRange") {
    const startAddr = parseCellAddress(header.start);
    if (direction === "below") {
      const minRow = startAddr ? startAddr.row + 2 : 10; // 1-based row > header row
      if (typeof rangeValue !== "number" || !Number.isInteger(rangeValue) || rangeValue < minRow) {
        rangeValue = minRow + 4;
      }
    } else if (direction === "right") {
      const currentCol = typeof rangeValue === "string" ? colLettersToIndex(rangeValue) : null;
      const isValidRight = currentCol !== null && (!startAddr || currentCol > startAddr.col);
      if (!isValidRight) {
        if (!startAddr) {
          rangeValue = "E";
        } else if (startAddr.col >= MAX_EXCEL_COLUMN) {
          rangeValue = null;
        } else {
          rangeValue = indexToColLetters(Math.min(startAddr.col + 4, MAX_EXCEL_COLUMN));
        }
      }
    } else {
      // left
      const currentCol = typeof rangeValue === "string" ? colLettersToIndex(rangeValue) : null;
      const isValidLeft = currentCol !== null && (!startAddr || currentCol < startAddr.col);
      if (!isValidLeft) {
        if (!startAddr) {
          rangeValue = "A";
        } else if (startAddr.col > 0) {
          rangeValue = indexToColLetters(Math.max(0, startAddr.col - 4));
        } else {
          rangeValue = null;
        }
      }
    }
  }

  // Keep header orientation and expectedHeaderText consistent when switching direction in continuous mode
  const startAddr = parseCellAddress(header.start);
  const endAddr = parseCellAddress(header.end);
  let headerCollapsed = false;
  if (startAddr && endAddr) {
    if (direction === "below" && startAddr.row !== endAddr.row) {
      header = { start: header.start, end: header.start };
      headerCollapsed = true;
    } else if (
      (direction === "right" || direction === "left") &&
      startAddr.col !== endAddr.col
    ) {
      header = { start: header.start, end: header.start };
      headerCollapsed = true;
    }
  }

  const expectedHeaderText =
    headerCollapsed && next.expectedHeaderText && next.expectedHeaderText.length > 1
      ? [next.expectedHeaderText[0]!]
      : next.expectedHeaderText;

  return {
    ...next,
    direction,
    header,
    rangeType,
    rangeValue,
    expectedHeaderText,
  };
}
