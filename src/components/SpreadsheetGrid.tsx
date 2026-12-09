"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  formatA1Ref,
  indexToColLetters,
  type CellAddress,
  type CellRange,
  type Direction,
  type Grid,
  type Occurrence,
  type ResolvedRanges,
} from "excel-mapping";
import {
  EyeOff,
  MousePointerClick,
  PanelLeft,
  PanelRight,
  Plus,
  Redo2,
  Undo2,
} from "lucide-react";
import { getRuleColor, type RuleColor } from "@/lib/colors";
import { snapSelectionToHeader } from "@/lib/ruleHelpers";

export interface RuleOverlay {
  readonly ruleIndex: number;
  readonly key: string;
  readonly color: RuleColor;
  readonly resolved: ResolvedRanges;
}

interface SpreadsheetGridProps {
  readonly grid: Grid;
  readonly overlays: readonly RuleOverlay[];
  readonly nextRuleColorIndex: number;
  readonly selectedRuleIndex: number | null;
  readonly selectedRuleOccurrence: Occurrence | null;
  readonly selectedRuleDirection: Direction | null;
  readonly selectedRuleHeaderRange: CellRange | null;
  readonly pendingSelection: { readonly anchor: CellAddress; readonly focus: CellAddress } | null;
  readonly hoveredRuleIndex: number | null;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly mappingSidebarOpen: boolean;
  readonly inspectorOpen: boolean;
  readonly onToggleMappingSidebar: () => void;
  readonly onToggleInspector: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onCreateRuleFromPending: () => void;
  readonly onSelectRange: (anchor: CellAddress, focus: CellAddress) => void;
  readonly onMoveSelectedHeader: (deltaRow: number, deltaCol: number) => void;
  readonly onFocusRule: (ruleIndex: number) => void;
}

const ROW_HEIGHT = 30;
const COL_WIDTH = 132;
const ROW_GUTTER_WIDTH = 48;

function rangeContains(range: CellRange, row: number, col: number): boolean {
  return (
    row >= range.start.row &&
    row <= range.end.row &&
    col >= range.start.col &&
    col <= range.end.col
  );
}

export function SpreadsheetGrid({
  grid,
  overlays,
  nextRuleColorIndex,
  selectedRuleIndex,
  selectedRuleOccurrence,
  selectedRuleDirection,
  selectedRuleHeaderRange,
  pendingSelection,
  hoveredRuleIndex,
  canUndo,
  canRedo,
  mappingSidebarOpen,
  inspectorOpen,
  onToggleMappingSidebar,
  onToggleInspector,
  onUndo,
  onRedo,
  onCreateRuleFromPending,
  onSelectRange,
  onMoveSelectedHeader,
  onFocusRule,
}: SpreadsheetGridProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const nextRuleColor = getRuleColor(nextRuleColorIndex);
  const activePreviewColor =
    selectedRuleIndex !== null ? getRuleColor(selectedRuleIndex) : nextRuleColor;
  const [dragMode, setDragMode] = useState<"select" | "move" | "resize" | null>(null);
  const [dragAnchor, setDragAnchor] = useState<CellAddress | null>(null);
  const [dragFocus, setDragFocus] = useState<CellAddress | null>(null);
  const [hoveredCell, setHoveredCell] = useState<CellAddress | null>(null);
  const [clickedCell, setClickedCell] = useState<CellAddress | null>(null);
  const [inspectingCell, setInspectingCell] = useState<CellAddress | null>(null);

  // Reset clicked/inspecting cell when switching sheets/workbooks
  useEffect(() => {
    setClickedCell(null);
    setInspectingCell(null);
  }, [grid]);

  const displayRowCount = Math.max(grid.rowCount + 8, 28);
  const displayColCount = Math.max(grid.colCount + 4, 12);

  const rowVirtualizer = useVirtualizer({
    count: displayRowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  });

  const colVirtualizer = useVirtualizer({
    horizontal: true,
    count: displayColCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => COL_WIDTH,
    overscan: 6,
  });

  // Compute clamped move preview when dragging the selected rule's header
  const movePreview = useMemo<{
    range: CellRange;
    deltaRow: number;
    deltaCol: number;
  } | null>(() => {
    if (dragMode !== "move" || !dragAnchor || !dragFocus || !selectedRuleHeaderRange) {
      return null;
    }
    const rawDeltaRow = dragFocus.row - dragAnchor.row;
    const rawDeltaCol = dragFocus.col - dragAnchor.col;
    const minRow = Math.min(selectedRuleHeaderRange.start.row, selectedRuleHeaderRange.end.row);
    const minCol = Math.min(selectedRuleHeaderRange.start.col, selectedRuleHeaderRange.end.col);
    const deltaRow = Math.max(-minRow, rawDeltaRow);
    const deltaCol = Math.max(-minCol, rawDeltaCol);

    return {
      deltaRow,
      deltaCol,
      range: {
        start: {
          row: selectedRuleHeaderRange.start.row + deltaRow,
          col: selectedRuleHeaderRange.start.col + deltaCol,
        },
        end: {
          row: selectedRuleHeaderRange.end.row + deltaRow,
          col: selectedRuleHeaderRange.end.col + deltaCol,
        },
      },
    };
  }, [dragMode, dragAnchor, dragFocus, selectedRuleHeaderRange]);

  const snappedPreview = useMemo(() => {
    if (dragMode !== "select" || !dragAnchor || !dragFocus) return null;
    return snapSelectionToHeader(dragAnchor, dragFocus);
  }, [dragMode, dragAnchor, dragFocus]);

  const resizePreview = useMemo<CellRange | null>(() => {
    if (dragMode !== "resize" || !dragAnchor || !dragFocus) return null;
    if (selectedRuleDirection === "below") {
      return {
        start: { row: dragAnchor.row, col: Math.min(dragAnchor.col, dragFocus.col) },
        end: { row: dragAnchor.row, col: Math.max(dragAnchor.col, dragFocus.col) },
      };
    }
    return {
      start: { row: Math.min(dragAnchor.row, dragFocus.row), col: dragAnchor.col },
      end: { row: Math.max(dragAnchor.row, dragFocus.row), col: dragAnchor.col },
    };
  }, [dragMode, dragAnchor, dragFocus, selectedRuleDirection]);

  // Finalize drag even if pointer is released outside the grid
  useEffect(() => {
    if (!dragMode || !dragAnchor) return;
    const handlePointerUp = () => {
      if (dragMode === "move" && movePreview) {
        if (movePreview.deltaRow !== 0 || movePreview.deltaCol !== 0) {
          onMoveSelectedHeader(movePreview.deltaRow, movePreview.deltaCol);
        }
      } else if (dragMode === "resize" && resizePreview) {
        onSelectRange(resizePreview.start, resizePreview.end);
      } else if (dragMode === "select" && dragFocus) {
        onSelectRange(dragAnchor, dragFocus);
      }
      setDragMode(null);
      setDragAnchor(null);
      setDragFocus(null);
    };
    window.addEventListener("pointerup", handlePointerUp);
    return () => window.removeEventListener("pointerup", handlePointerUp);
  }, [
    dragMode,
    dragAnchor,
    dragFocus,
    movePreview,
    resizePreview,
    onMoveSelectedHeader,
    onSelectRange,
  ]);

  const handleResizePointerDown = useCallback(
    (anchor: CellAddress, focus: CellAddress, e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      setDragMode("resize");
      setDragAnchor(anchor);
      setDragFocus(focus);
    },
    [],
  );

  const handleCellPointerDown = useCallback(
    (row: number, col: number, e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const merge = grid.getMergeAt(row, col);
      const addr: CellAddress = merge ? merge.start : { row, col };
      setClickedCell(addr);
      setInspectingCell(null);

      if (selectedRuleHeaderRange && rangeContains(selectedRuleHeaderRange, addr.row, addr.col)) {
        setDragMode("move");
      } else {
        setDragMode("select");
      }
      setDragAnchor(addr);
      setDragFocus(addr);
    },
    [grid, selectedRuleHeaderRange],
  );

  const handleCellPointerEnter = useCallback(
    (row: number, col: number) => {
      const merge = grid.getMergeAt(row, col);
      const addr: CellAddress = merge ? merge.start : { row, col };
      setHoveredCell(addr);
      if (dragMode && dragAnchor) {
        setDragFocus(addr);
      }
    },
    [dragMode, dragAnchor, grid],
  );

  // Order overlays so selected/hovered rule paints on top
  const prioritizedOverlays = useMemo(() => {
    const activeIdx = hoveredRuleIndex ?? selectedRuleIndex;
    if (activeIdx === null) return overlays;
    return [...overlays].sort((a, b) => {
      if (a.ruleIndex === activeIdx) return 1;
      if (b.ruleIndex === activeIdx) return -1;
      return a.ruleIndex - b.ruleIndex;
    });
  }, [overlays, selectedRuleIndex, hoveredRuleIndex]);

  // Precompute O(1) cell -> overlay lookup map when overlays or focus change
  const overlayCellMap = useMemo(() => {
    const map = new Map<
      string,
      { headerMatch: RuleOverlay | null; isHeaderOrigin: boolean; dataMatch: RuleOverlay | null }
    >();
    const maxCellsPerRange = 50000;

    for (const overlay of prioritizedOverlays) {
      for (const hr of overlay.resolved.header) {
        const count = (hr.end.row - hr.start.row + 1) * (hr.end.col - hr.start.col + 1);
        if (count > maxCellsPerRange) continue;
        for (let r = hr.start.row; r <= hr.end.row; r += 1) {
          for (let c = hr.start.col; c <= hr.end.col; c += 1) {
            const key = `${r}:${c}`;
            const prev = map.get(key);
            map.set(key, {
              headerMatch: overlay,
              isHeaderOrigin: hr.start.row === r && hr.start.col === c,
              dataMatch: prev?.dataMatch ?? null,
            });
          }
        }
      }
      for (const dr of overlay.resolved.data) {
        const count = (dr.end.row - dr.start.row + 1) * (dr.end.col - dr.start.col + 1);
        if (count > maxCellsPerRange) continue;
        for (let r = dr.start.row; r <= dr.end.row; r += 1) {
          for (let c = dr.start.col; c <= dr.end.col; c += 1) {
            const key = `${r}:${c}`;
            const prev = map.get(key);
            map.set(key, {
              headerMatch: prev?.headerMatch ?? null,
              isHeaderOrigin: prev?.isHeaderOrigin ?? false,
              dataMatch: overlay,
            });
          }
        }
      }
    }
    return map;
  }, [prioritizedOverlays]);

  const hoveredGridRuleIndex = useMemo(() => {
    if (!hoveredCell) return null;
    const match = overlayCellMap.get(`${hoveredCell.row}:${hoveredCell.col}`);
    return match?.headerMatch?.ruleIndex ?? match?.dataMatch?.ruleIndex ?? null;
  }, [hoveredCell, overlayCellMap]);

  const effectiveHoveredRuleIndex = hoveredRuleIndex ?? hoveredGridRuleIndex;

  const handleCellDoubleClick = useCallback(
    (row: number, col: number) => {
      const merge = grid.getMergeAt(row, col);
      const addr: CellAddress = merge ? merge.start : { row, col };
      setClickedCell(addr);
      setInspectingCell(addr);
    },
    [grid],
  );

  const clickedCellInfo = useMemo(() => {
    if (!clickedCell) return null;
    const ref = formatA1Ref(clickedCell);
    const text = grid.getText(clickedCell.row, clickedCell.col);
    return { ref, text };
  }, [grid, clickedCell]);

  const hoveredCellInfo = useMemo(() => {
    if (!hoveredCell) return null;
    const ref = formatA1Ref(hoveredCell);
    const text = grid.getText(hoveredCell.row, hoveredCell.col);
    return { ref, text };
  }, [grid, hoveredCell]);

  const pendingRange = useMemo(() => {
    if (!pendingSelection) return null;
    return snapSelectionToHeader(pendingSelection.anchor, pendingSelection.focus);
  }, [pendingSelection]);

  const activePreviewRange: CellRange | null = movePreview
    ? movePreview.range
    : resizePreview
      ? resizePreview
      : snappedPreview
        ? { start: snappedPreview.start, end: snappedPreview.end }
        : pendingRange
          ? { start: pendingRange.start, end: pendingRange.end }
          : null;

  const pendingRangeLabel = useMemo(() => {
    if (!pendingRange) return null;
    return pendingRange.axis === "single"
      ? formatA1Ref(pendingRange.start)
      : `${formatA1Ref(pendingRange.start)}:${formatA1Ref(pendingRange.end)}`;
  }, [pendingRange]);

  const activeAddressLabel = useMemo(() => {
    if (movePreview) {
      const s = formatA1Ref(movePreview.range.start);
      const e = formatA1Ref(movePreview.range.end);
      return s === e ? `→ ${s}` : `→ ${s}:${e}`;
    }
    if (resizePreview) {
      const s = formatA1Ref(resizePreview.start);
      const e = formatA1Ref(resizePreview.end);
      return s === e ? s : `${s}:${e}`;
    }
    if (snappedPreview) {
      return snappedPreview.axis === "single"
        ? formatA1Ref(snappedPreview.start)
        : `${formatA1Ref(snappedPreview.start)}:${formatA1Ref(snappedPreview.end)}`;
    }
    if (pendingRangeLabel) {
      return pendingRangeLabel;
    }
    return clickedCellInfo?.ref ?? hoveredCellInfo?.ref ?? "—";
  }, [movePreview, resizePreview, snappedPreview, pendingRangeLabel, clickedCellInfo, hoveredCellInfo]);

  const formulaBarText = clickedCellInfo ? clickedCellInfo.text : hoveredCellInfo?.text;

  const totalWidth = ROW_GUTTER_WIDTH + colVirtualizer.getTotalSize();
  const virtualCols = colVirtualizer.getVirtualItems();

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      {/* Formula-bar / Interaction Status Strip */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-3 py-1.5 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleMappingSidebar}
            title={mappingSidebarOpen ? "Hide Mapping panel" : "Show Mapping panel"}
            aria-label={mappingSidebarOpen ? "Hide Mapping panel" : "Show Mapping panel"}
            aria-pressed={mappingSidebarOpen}
            className={`inline-flex items-center justify-center rounded border p-1 transition ${
              mappingSidebarOpen
                ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                : "border-accent-200 bg-accent-50 text-accent-700 hover:bg-accent-100"
            }`}
          >
            <PanelLeft className="h-3.5 w-3.5" />
          </button>
          <span className="inline-flex min-w-[56px] items-center justify-center rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
            {activeAddressLabel}
          </span>
          <span className="truncate font-mono text-slate-600 select-text" title={formulaBarText || undefined}>
            {formulaBarText || (
              <span className="font-sans italic text-slate-400">
                {grid.rowCount} rows × {grid.colCount} cols
              </span>
            )}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Undo / Redo for cell mappings */}
          <div className="inline-flex items-center rounded-md border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo mapping change (Ctrl+Z)"
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>
            <div className="mx-0.5 h-3.5 w-px bg-slate-200" />
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo mapping change (Ctrl+Y)"
              className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Redo mapping change"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {pendingRangeLabel ? (
            <button
              type="button"
              onClick={onCreateRuleFromPending}
              style={{ backgroundColor: nextRuleColor.badgeBg, color: nextRuleColor.badgeText }}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-2xs transition hover:opacity-90"
              title="Create a new mapping rule from the selected cell(s)"
            >
              <Plus className="h-3 w-3" />
              <span>Map {pendingRangeLabel}</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <MousePointerClick className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden sm:inline">
                Click cells + &ldquo;Add Mapping&rdquo;
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleInspector}
            title={inspectorOpen ? "Hide Live Preview & JSON" : "Show Live Preview & JSON"}
            aria-label={inspectorOpen ? "Hide Live Preview & JSON" : "Show Live Preview & JSON"}
            aria-pressed={inspectorOpen}
            className={`inline-flex items-center justify-center rounded border p-1 transition ${
              inspectorOpen
                ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                : "border-accent-200 bg-accent-50 text-accent-700 hover:bg-accent-100"
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Virtualized Sheet Area */}
      <div
        ref={scrollRef}
        onPointerLeave={() => setHoveredCell(null)}
        className={`relative min-h-0 flex-1 overflow-auto select-none ${
          dragMode === "move"
            ? "cursor-grabbing"
            : dragMode === "resize"
              ? selectedRuleDirection === "below"
                ? "cursor-ew-resize"
                : "cursor-ns-resize"
              : "cursor-cell"
        }`}
      >
        <div
          style={{
            width: totalWidth,
            height: ROW_HEIGHT + rowVirtualizer.getTotalSize(),
            position: "relative",
          }}
        >
          {/* Sticky Column Header Row */}
          <div
            className="sticky top-0 z-30 border-b border-slate-300 bg-slate-100 text-[11px] font-semibold text-slate-600"
            style={{ height: ROW_HEIGHT, width: totalWidth }}
          >
            <div
              className="sticky left-0 z-40 flex shrink-0 items-center justify-center border-r border-slate-300 bg-slate-200/80 text-[10px] text-slate-500"
              style={{ width: ROW_GUTTER_WIDTH, height: ROW_HEIGHT }}
            >
              A1
            </div>
            {virtualCols.map((virtualCol) => {
              const col = virtualCol.index;
              const isInPreview =
                activePreviewRange &&
                col >= activePreviewRange.start.col &&
                col <= activePreviewRange.end.col;
              return (
                <div
                  key={col}
                  className={`absolute top-0 flex items-center justify-center border-r border-slate-200 font-mono ${
                    isInPreview ? "bg-accent-100 text-accent-700" : ""
                  }`}
                  style={{
                    left: ROW_GUTTER_WIDTH + virtualCol.start,
                    width: COL_WIDTH,
                    height: ROW_HEIGHT,
                  }}
                >
                  {indexToColLetters(col)}
                </div>
              );
            })}
          </div>

          {/* Virtualized Rows */}
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const row = virtualRow.index;
            const isHidden = grid.hiddenRows.has(row);
            const isRowInPreview =
              activePreviewRange &&
              row >= activePreviewRange.start.row &&
              row <= activePreviewRange.end.row;

            return (
              <div
                key={row}
                className={`absolute left-0 flex ${isHidden ? "opacity-55" : ""}`}
                style={{
                  top: ROW_HEIGHT + virtualRow.start,
                  height: ROW_HEIGHT,
                  width: totalWidth,
                }}
              >
                {/* Sticky Row Number Gutter */}
                <div
                  className={`sticky left-0 z-20 flex shrink-0 items-center justify-center gap-0.5 border-r border-b border-slate-200 font-mono text-[11px] ${
                    isRowInPreview
                      ? "bg-accent-100 font-semibold text-accent-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                  style={{ width: ROW_GUTTER_WIDTH, height: ROW_HEIGHT }}
                  title={isHidden ? `Row ${row + 1} (hidden in workbook)` : `Row ${row + 1}`}
                >
                  <span>{row + 1}</span>
                  {isHidden && <EyeOff className="h-2.5 w-2.5 text-slate-400" />}
                </div>

                {/* Row Cells (Horizontally Virtualized) */}
                {virtualCols.map((virtualCol) => {
                  const col = virtualCol.index;
                  const merge = grid.getMergeAt(row, col);
                  const isMergeOrigin =
                    merge !== null && merge.start.row === row && merge.start.col === col;
                  const isMergeCovered = merge !== null && !isMergeOrigin;

                  // O(1) lookup of highest-priority matching overlay for this cell
                  const cellOverlay = overlayCellMap.get(`${row}:${col}`);
                  const headerMatch = cellOverlay?.headerMatch ?? null;
                  const isHeaderOrigin = cellOverlay?.isHeaderOrigin ?? false;
                  const dataMatch = cellOverlay?.dataMatch ?? null;

                  const isInsideSelectedHeader =
                    selectedRuleHeaderRange !== null &&
                    rangeContains(selectedRuleHeaderRange, row, col);

                  const inDragPreview =
                    activePreviewRange !== null && rangeContains(activePreviewRange, row, col);

                  const activeOverlay = headerMatch ?? dataMatch;
                  const isFocusedRule =
                    activeOverlay !== null &&
                    (activeOverlay.ruleIndex === selectedRuleIndex ||
                      activeOverlay.ruleIndex === effectiveHoveredRuleIndex);

                  let cellBg: string | undefined;
                  let boxShadow: string | undefined;

                  if (inDragPreview) {
                    if (dragMode === "move") {
                      cellBg = activePreviewColor.headerBg;
                      boxShadow = `inset 0 0 0 2px ${activePreviewColor.headerBorder}`;
                    } else if (dragMode === "select" || dragMode === "resize") {
                      cellBg = activePreviewColor.headerBg;
                      boxShadow = `inset 0 0 0 2px ${activePreviewColor.headerBorder}`;
                    } else {
                      // Passive cell selection uses the next mapping's color
                      cellBg = nextRuleColor.headerBg;
                      boxShadow = `inset 0 0 0 2px ${nextRuleColor.headerBorder}`;
                    }
                  } else if (headerMatch) {
                    const isHeaderFull =
                      headerMatch.ruleIndex === selectedRuleIndex ||
                      headerMatch.ruleIndex === effectiveHoveredRuleIndex;
                    cellBg = isHeaderFull
                      ? headerMatch.color.headerBg
                      : headerMatch.color.mutedHeaderBg;
                    boxShadow = `inset 0 0 0 ${isHeaderFull ? 2 : 1}px ${
                      isHeaderFull
                        ? headerMatch.color.headerBorder
                        : headerMatch.color.mutedHeaderBorder
                    }`;
                  } else if (dataMatch) {
                    const isDataFull =
                      dataMatch.ruleIndex === selectedRuleIndex ||
                      dataMatch.ruleIndex === effectiveHoveredRuleIndex;
                    cellBg = isDataFull ? dataMatch.color.dataBg : dataMatch.color.mutedDataBg;
                    boxShadow = `inset 0 0 0 1px ${
                      isDataFull ? dataMatch.color.dataBorder : dataMatch.color.mutedDataBorder
                    }`;
                  }

                  const spanCols = isMergeOrigin ? merge.end.col - merge.start.col + 1 : 1;
                  const spanRows = isMergeOrigin ? merge.end.row - merge.start.row + 1 : 1;
                  const cellText = isMergeCovered ? "" : grid.getText(row, col);
                  const isPendingEndCell =
                    dragMode === null &&
                    pendingRange !== null &&
                    row === pendingRange.end.row &&
                    col === pendingRange.end.col;
                  const isInspecting =
                    inspectingCell !== null &&
                    inspectingCell.row === row &&
                    inspectingCell.col === col;

                  const isContinuousResizeTarget =
                    selectedRuleOccurrence === "continuous" &&
                    selectedRuleHeaderRange !== null &&
                    dragMode !== "move";
                  const isResizeStartCell =
                    isContinuousResizeTarget &&
                    row === selectedRuleHeaderRange.start.row &&
                    col === selectedRuleHeaderRange.start.col;
                  const isResizeEndCell =
                    isContinuousResizeTarget &&
                    row === selectedRuleHeaderRange.end.row &&
                    col === selectedRuleHeaderRange.end.col;

                  return (
                    <div
                      key={col}
                      data-grid-cell="true"
                      onPointerDown={(e) => handleCellPointerDown(row, col, e)}
                      onPointerEnter={() => handleCellPointerEnter(row, col)}
                      onDoubleClick={() => {
                        handleCellDoubleClick(row, col);
                      }}
                      className={`absolute top-0 border-r border-b border-slate-200/90 px-2 text-[12px] leading-[28px] transition-[background-color,box-shadow] duration-200 ease-out ${
                        isInspecting
                          ? "z-40"
                          : isPendingEndCell || isResizeStartCell || isResizeEndCell
                            ? "z-30"
                            : isMergeOrigin
                              ? "z-10 bg-white font-semibold text-slate-800"
                              : "text-slate-700"
                      } ${
                        isInsideSelectedHeader && dragMode !== "move" ? "cursor-grab" : ""
                      }`}
                      style={{
                        left: ROW_GUTTER_WIDTH + virtualCol.start,
                        width: COL_WIDTH,
                        height: ROW_HEIGHT,
                        backgroundColor: cellBg,
                        boxShadow,
                      }}
                    >
                      {/* Read-only selectable input on double-click so user can highlight & copy without editing */}
                      {isInspecting ? (
                        <input
                          type="text"
                          readOnly
                          autoFocus
                          value={cellText}
                          aria-label={`Read-only value of cell ${formatA1Ref({ row, col })}`}
                          onFocus={(e) => e.currentTarget.select()}
                          onPointerDown={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => {
                            if (e.key === "Escape" || e.key === "Enter") {
                              e.stopPropagation();
                              setInspectingCell(null);
                            }
                          }}
                          onBlur={() => setInspectingCell(null)}
                          style={{
                            width: Math.max(spanCols * COL_WIDTH, COL_WIDTH),
                            height: Math.max(spanRows * ROW_HEIGHT, ROW_HEIGHT),
                          }}
                          className="absolute top-0 left-0 z-40 cursor-text border-0 bg-white px-2 text-[12px] text-slate-900 shadow-md ring-2 ring-accent-500 select-text focus:outline-none"
                        />
                      ) : isMergeOrigin && (spanCols > 1 || spanRows > 1) ? (
                        <div
                          className="pointer-events-none absolute top-0 left-0 flex items-center truncate border-r border-b border-slate-300 bg-slate-50/95 px-2.5 text-[12px] font-semibold text-slate-800"
                          style={{
                            width: spanCols * COL_WIDTH,
                            height: spanRows * ROW_HEIGHT,
                            backgroundColor: cellBg ?? undefined,
                            boxShadow,
                          }}
                        >
                          <span className="truncate">{cellText}</span>
                        </div>
                      ) : (
                        <span className="block truncate">{cellText}</span>
                      )}

                      {/* Floating Rule Key Pill on top-left header cell */}
                      {headerMatch && isHeaderOrigin && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onFocusRule(headerMatch.ruleIndex);
                          }}
                          className={`absolute -top-2.5 left-1 z-20 rounded px-1.5 py-0 text-[9px] font-bold tracking-wide shadow-sm transition-all hover:scale-105 ${
                            isFocusedRule ? "opacity-100" : "opacity-60"
                          }`}
                          style={{
                            backgroundColor: headerMatch.color.badgeBg,
                            color: headerMatch.color.badgeText,
                          }}
                          title={`Select rule "${headerMatch.key}"`}
                        >
                          {headerMatch.key}
                        </button>
                      )}
                      {/* Edge-only resize handles between two cells for continuous header ranges */}
                      {isContinuousResizeTarget &&
                        selectedRuleDirection === "below" &&
                        isResizeEndCell && (
                          <div
                            onPointerDown={(e) =>
                              handleResizePointerDown(
                                selectedRuleHeaderRange.start,
                                selectedRuleHeaderRange.end,
                                e,
                              )
                            }
                            style={
                              spanCols > 1
                                ? { left: spanCols * COL_WIDTH - 4 }
                                : undefined
                            }
                            className={`group/edge absolute top-0 z-30 flex h-full w-2 cursor-ew-resize items-center justify-center ${
                              spanCols > 1 ? "" : "-right-1"
                            }`}
                            title="Drag border to resize header range"
                          >
                            <span className="h-full w-0.5 rounded-full bg-transparent transition-colors group-hover/edge:bg-accent-600" />
                          </div>
                        )}
                      {isContinuousResizeTarget &&
                        selectedRuleDirection === "below" &&
                        isResizeStartCell && (
                          <div
                            onPointerDown={(e) =>
                              handleResizePointerDown(
                                selectedRuleHeaderRange.end,
                                selectedRuleHeaderRange.start,
                                e,
                              )
                            }
                            className="group/edge absolute top-0 -left-1 z-30 flex h-full w-2 cursor-ew-resize items-center justify-center"
                            title="Drag border to resize header range"
                          >
                            <span className="h-full w-0.5 rounded-full bg-transparent transition-colors group-hover/edge:bg-accent-600" />
                          </div>
                        )}
                      {isContinuousResizeTarget &&
                        (selectedRuleDirection === "right" || selectedRuleDirection === "left") &&
                        isResizeEndCell && (
                          <div
                            onPointerDown={(e) =>
                              handleResizePointerDown(
                                selectedRuleHeaderRange.start,
                                selectedRuleHeaderRange.end,
                                e,
                              )
                            }
                            style={
                              spanRows > 1
                                ? { top: spanRows * ROW_HEIGHT - 4 }
                                : undefined
                            }
                            className={`group/edge absolute left-0 z-30 flex h-2 w-full cursor-ns-resize items-center justify-center ${
                              spanRows > 1 ? "" : "-bottom-1"
                            }`}
                            title="Drag border to resize header range"
                          >
                            <span className="h-0.5 w-full rounded-full bg-transparent transition-colors group-hover/edge:bg-accent-600" />
                          </div>
                        )}
                      {isContinuousResizeTarget &&
                        (selectedRuleDirection === "right" || selectedRuleDirection === "left") &&
                        isResizeStartCell && (
                          <div
                            onPointerDown={(e) =>
                              handleResizePointerDown(
                                selectedRuleHeaderRange.end,
                                selectedRuleHeaderRange.start,
                                e,
                              )
                            }
                            className="group/edge absolute -top-1 left-0 z-30 flex h-2 w-full cursor-ns-resize items-center justify-center"
                            title="Drag border to resize header range"
                          >
                            <span className="h-0.5 w-full rounded-full bg-transparent transition-colors group-hover/edge:bg-accent-600" />
                          </div>
                        )}

                      {/* Floating "+" Quick-Map Button on top-right of end of highlighted selection */}
                      {isPendingEndCell && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onCreateRuleFromPending();
                          }}
                          style={{
                            backgroundColor: nextRuleColor.badgeBg,
                            color: nextRuleColor.badgeText,
                            ...(spanCols > 1 ? { left: spanCols * COL_WIDTH - 10 } : {}),
                          }}
                          className={`absolute -top-2.5 z-30 flex h-5 w-5 items-center justify-center rounded-full shadow-md ring-2 ring-white transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                            spanCols > 1 ? "" : "-right-2.5"
                          }`}
                          title={`Use ${pendingRangeLabel ?? "selection"} as header`}
                          aria-label={`Add mapping using ${pendingRangeLabel ?? "selection"} as header`}
                        >
                          <Plus className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
