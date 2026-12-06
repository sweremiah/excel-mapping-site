"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  formatA1Ref,
  indexToColLetters,
  type CellAddress,
  type CellRange,
  type Grid,
  type ResolvedRanges,
} from "excel-mapping";
import {
  EyeOff,
  GripHorizontal,
  MousePointerClick,
  Plus,
  Redo2,
  Undo2,
  X,
} from "lucide-react";
import type { RuleColor } from "@/lib/colors";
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
  readonly selectedRuleIndex: number | null;
  readonly selectedRuleKey: string | null;
  readonly selectedRuleHeaderRange: CellRange | null;
  readonly pendingSelection: { readonly anchor: CellAddress; readonly focus: CellAddress } | null;
  readonly hoveredRuleIndex: number | null;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onDeselectRule: () => void;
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
  selectedRuleIndex,
  selectedRuleKey,
  selectedRuleHeaderRange,
  pendingSelection,
  hoveredRuleIndex,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onDeselectRule,
  onCreateRuleFromPending,
  onSelectRange,
  onMoveSelectedHeader,
  onFocusRule,
}: SpreadsheetGridProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [dragMode, setDragMode] = useState<"select" | "move" | null>(null);
  const [dragAnchor, setDragAnchor] = useState<CellAddress | null>(null);
  const [dragFocus, setDragFocus] = useState<CellAddress | null>(null);
  const [hoveredCell, setHoveredCell] = useState<CellAddress | null>(null);

  const displayRowCount = Math.max(grid.rowCount + 8, 28);
  const displayColCount = Math.max(grid.colCount + 4, 12);

  const rowVirtualizer = useVirtualizer({
    count: displayRowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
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

  // Finalize drag even if pointer is released outside the grid
  useEffect(() => {
    if (!dragMode || !dragAnchor) return;
    const handlePointerUp = () => {
      if (dragMode === "move" && movePreview) {
        if (movePreview.deltaRow !== 0 || movePreview.deltaCol !== 0) {
          onMoveSelectedHeader(movePreview.deltaRow, movePreview.deltaCol);
        }
      } else if (dragMode === "select" && dragFocus) {
        onSelectRange(dragAnchor, dragFocus);
      }
      setDragMode(null);
      setDragAnchor(null);
      setDragFocus(null);
    };
    window.addEventListener("pointerup", handlePointerUp);
    return () => window.removeEventListener("pointerup", handlePointerUp);
  }, [dragMode, dragAnchor, dragFocus, movePreview, onMoveSelectedHeader, onSelectRange]);

  const handleCellPointerDown = useCallback(
    (row: number, col: number, e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const merge = grid.getMergeAt(row, col);
      const addr: CellAddress = merge ? merge.start : { row, col };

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
    if (snappedPreview) {
      return snappedPreview.axis === "single"
        ? formatA1Ref(snappedPreview.start)
        : `${formatA1Ref(snappedPreview.start)}:${formatA1Ref(snappedPreview.end)}`;
    }
    if (pendingRangeLabel) {
      return pendingRangeLabel;
    }
    return hoveredCellInfo?.ref ?? "—";
  }, [movePreview, snappedPreview, pendingRangeLabel, hoveredCellInfo]);

  const totalWidth = ROW_GUTTER_WIDTH + displayColCount * COL_WIDTH;
  const colIndices = useMemo(
    () => Array.from({ length: displayColCount }, (_, i) => i),
    [displayColCount],
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      {/* Formula-bar / Interaction Status Strip */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-3 py-1.5 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex min-w-[56px] items-center justify-center rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
            {activeAddressLabel}
          </span>
          <span className="truncate font-mono text-slate-600">
            {hoveredCellInfo?.text || (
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

          {selectedRuleKey ? (
            <div className="flex items-center gap-2 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-800 ring-1 ring-indigo-200">
              <GripHorizontal className="h-3.5 w-3.5 text-indigo-600" />
              <span>
                Editing <code className="font-semibold">{selectedRuleKey}</code>
                <span className="hidden text-indigo-600/80 xl:inline">
                  {" "}
                  — drag header to move, or click/drag cells to reassign
                </span>
              </span>
              <button
                type="button"
                onClick={onDeselectRule}
                className="inline-flex items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-100"
                title="Deselect rule (Esc)"
              >
                <X className="h-2.5 w-2.5" />
                Done
              </button>
            </div>
          ) : pendingRangeLabel ? (
            <button
              type="button"
              onClick={onCreateRuleFromPending}
              className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
              title="Create a new mapping rule from the selected cell(s)"
            >
              <Plus className="h-3 w-3" />
              <span>Map {pendingRangeLabel}</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <MousePointerClick className="h-3.5 w-3.5 text-slate-400" />
              <span>Select a rule to edit, or click cells + &ldquo;Add Rule&rdquo;</span>
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Virtualized Sheet Area */}
      <div
        ref={scrollRef}
        className={`relative min-h-0 flex-1 overflow-auto select-none ${
          dragMode === "move" ? "cursor-grabbing" : "cursor-cell"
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
            className="sticky top-0 z-30 flex border-b border-slate-300 bg-slate-100 text-[11px] font-semibold text-slate-600"
            style={{ height: ROW_HEIGHT, width: totalWidth }}
          >
            <div
              className="sticky left-0 z-40 flex shrink-0 items-center justify-center border-r border-slate-300 bg-slate-200/80 text-[10px] text-slate-500"
              style={{ width: ROW_GUTTER_WIDTH, height: ROW_HEIGHT }}
            >
              A1
            </div>
            {colIndices.map((col) => {
              const isInPreview =
                activePreviewRange &&
                col >= activePreviewRange.start.col &&
                col <= activePreviewRange.end.col;
              return (
                <div
                  key={col}
                  className={`flex shrink-0 items-center justify-center border-r border-slate-200 font-mono ${
                    isInPreview ? "bg-indigo-100 text-indigo-700" : ""
                  }`}
                  style={{ width: COL_WIDTH, height: ROW_HEIGHT }}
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
                      ? "bg-indigo-100 font-semibold text-indigo-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                  style={{ width: ROW_GUTTER_WIDTH, height: ROW_HEIGHT }}
                  title={isHidden ? `Row ${row + 1} (hidden in workbook)` : `Row ${row + 1}`}
                >
                  <span>{row + 1}</span>
                  {isHidden && <EyeOff className="h-2.5 w-2.5 text-slate-400" />}
                </div>

                {/* Row Cells */}
                {colIndices.map((col) => {
                  const merge = grid.getMergeAt(row, col);
                  const isMergeOrigin =
                    merge !== null && merge.start.row === row && merge.start.col === col;
                  const isMergeCovered = merge !== null && !isMergeOrigin;

                  // Find highest-priority matching overlay for this cell
                  let headerMatch: RuleOverlay | null = null;
                  let isHeaderOrigin = false;
                  let dataMatch: RuleOverlay | null = null;

                  for (const overlay of prioritizedOverlays) {
                    for (const hr of overlay.resolved.header) {
                      if (rangeContains(hr, row, col)) {
                        headerMatch = overlay;
                        isHeaderOrigin = hr.start.row === row && hr.start.col === col;
                      }
                    }
                    for (const dr of overlay.resolved.data) {
                      if (rangeContains(dr, row, col)) {
                        dataMatch = overlay;
                      }
                    }
                  }

                  const isInsideSelectedHeader =
                    selectedRuleHeaderRange !== null &&
                    rangeContains(selectedRuleHeaderRange, row, col);

                  const inDragPreview =
                    activePreviewRange !== null && rangeContains(activePreviewRange, row, col);

                  const activeOverlay = headerMatch ?? dataMatch;
                  const isFocusedRule =
                    activeOverlay !== null &&
                    (activeOverlay.ruleIndex === selectedRuleIndex ||
                      activeOverlay.ruleIndex === hoveredRuleIndex);

                  let cellBg: string | undefined;
                  let boxShadow: string | undefined;

                  if (inDragPreview) {
                    if (dragMode === "move") {
                      cellBg = "rgba(79, 70, 229, 0.28)";
                      boxShadow = "inset 0 0 0 2px #4f46e5";
                    } else if (dragMode === "select") {
                      cellBg = "rgba(79, 70, 229, 0.20)";
                      boxShadow = "inset 0 0 0 2px #4f46e5";
                    } else {
                      // Passive cell selection when no rule is active
                      cellBg = "rgba(15, 23, 42, 0.06)";
                      boxShadow = "inset 0 0 0 2px #64748b";
                    }
                  } else if (headerMatch) {
                    cellBg = headerMatch.color.headerBg;
                    boxShadow = `inset 0 0 0 ${isFocusedRule ? 2 : 1.5}px ${headerMatch.color.headerBorder}`;
                  } else if (dataMatch) {
                    cellBg = dataMatch.color.dataBg;
                    boxShadow = `inset 0 0 0 1px ${dataMatch.color.dataBorder}`;
                  }

                  const spanCols = isMergeOrigin ? merge.end.col - merge.start.col + 1 : 1;
                  const spanRows = isMergeOrigin ? merge.end.row - merge.start.row + 1 : 1;
                  const cellText = isMergeCovered ? "" : grid.getText(row, col);

                  return (
                    <div
                      key={col}
                      onPointerDown={(e) => handleCellPointerDown(row, col, e)}
                      onPointerEnter={() => handleCellPointerEnter(row, col)}
                      onDoubleClick={() => {
                        if (activeOverlay) {
                          onFocusRule(activeOverlay.ruleIndex);
                        }
                      }}
                      className={`relative shrink-0 border-r border-b border-slate-200/90 px-2 text-[12px] leading-[28px] transition-colors ${
                        isMergeOrigin ? "z-10 bg-white font-semibold text-slate-800" : "text-slate-700"
                      } ${
                        isInsideSelectedHeader && dragMode !== "move" ? "cursor-grab" : ""
                      }`}
                      style={{
                        width: COL_WIDTH,
                        height: ROW_HEIGHT,
                        backgroundColor: cellBg,
                        boxShadow,
                      }}
                    >
                      {/* Render merged cell content spanning full merged dimensions */}
                      {isMergeOrigin && (spanCols > 1 || spanRows > 1) ? (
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
                          className="absolute -top-2.5 left-1 z-20 rounded px-1.5 py-0 text-[9px] font-bold tracking-wide shadow-sm transition-transform hover:scale-105"
                          style={{
                            backgroundColor: headerMatch.color.badgeBg,
                            color: headerMatch.color.badgeText,
                          }}
                          title={`Select rule "${headerMatch.key}"`}
                        >
                          {headerMatch.key}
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
