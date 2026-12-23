"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
  Check,
  EyeOff,
  MousePointerClick,
  PanelLeft,
  PanelRight,
  Plus,
  Redo2,
  RotateCcw,
  Undo2,
  ZoomIn,
  ZoomOut,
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

const BASE_ROW_HEIGHT = 30;
const BASE_COL_WIDTH = 132;
const BASE_ROW_GUTTER_WIDTH = 48;
const MIN_ZOOM = 50;
const MAX_ZOOM = 150;
const ZOOM_STEP = 10;
const ZOOM_PRESETS = [50, 75, 90, 100, 125, 150] as const;
const ZOOM_STORAGE_KEY = "excel-map-studio-zoom";

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value)));
}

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
  const zoomMenuRef = useRef<HTMLDivElement | null>(null);
  const nextRuleColor = getRuleColor(nextRuleColorIndex);
  const activePreviewColor =
    selectedRuleIndex !== null ? getRuleColor(selectedRuleIndex) : nextRuleColor;
  const [zoom, setZoom] = useState<number>(100);
  const [zoomMenuOpen, setZoomMenuOpen] = useState(false);
  const prevScaleRef = useRef<number>(1);
  const pendingScrollAnchorRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const [dragMode, setDragMode] = useState<"select" | "move" | "resize" | null>(null);
  const [dragAnchor, setDragAnchor] = useState<CellAddress | null>(null);
  const [dragFocus, setDragFocus] = useState<CellAddress | null>(null);
  const [hoveredCell, setHoveredCell] = useState<CellAddress | null>(null);
  const [clickedCell, setClickedCell] = useState<CellAddress | null>(null);
  const [inspectingCell, setInspectingCell] = useState<CellAddress | null>(null);

  // Hydrate persisted zoom preference after mount (avoids SSR mismatch)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ZOOM_STORAGE_KEY);
      if (saved !== null) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed)) {
          setZoom(clampZoom(parsed));
        }
      }
    } catch {
      // Ignore storage access failures
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(ZOOM_STORAGE_KEY, String(zoom));
    } catch {
      // Ignore storage access failures
    }
  }, [zoom]);

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => clampZoom(prev + ZOOM_STEP));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => clampZoom(prev - ZOOM_STEP));
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoom(100);
    setZoomMenuOpen(false);
  }, []);

  // Close zoom preset menu on outside click or Escape
  useEffect(() => {
    if (!zoomMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (zoomMenuRef.current && !zoomMenuRef.current.contains(e.target as Node)) {
        setZoomMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [zoomMenuOpen]);

  // Ctrl/Cmd + Scroll Wheel zooms the grid around the cursor
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      pendingScrollAnchorRef.current = { clientX: e.clientX, clientY: e.clientY };
      const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setZoom((prev) => clampZoom(prev + delta));
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd + (+ / - / 0)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "=" || e.key === "+") {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === "0") {
        e.preventDefault();
        handleZoomReset();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleZoomIn, handleZoomOut, handleZoomReset]);

  const scale = zoom / 100;
  const rowHeight = Math.max(15, Math.round(BASE_ROW_HEIGHT * scale));
  const colWidth = Math.max(66, Math.round(BASE_COL_WIDTH * scale));
  const rowGutterWidth = Math.max(32, Math.round(BASE_ROW_GUTTER_WIDTH * scale));
  const cellFontSize = Math.max(8, Math.round(12 * scale * 10) / 10);
  const headerFontSize = Math.max(8, Math.round(11 * scale * 10) / 10);
  const cornerFontSize = Math.max(7, Math.round(10 * scale * 10) / 10);
  const pillFontSize = Math.max(8, Math.round(9 * scale * 10) / 10);
  const cellPaddingX = Math.max(4, Math.round(8 * scale));
  const cellLineHeight = Math.max(12, rowHeight - 2);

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
    estimateSize: () => rowHeight,
    overscan: 12,
  });

  const colVirtualizer = useVirtualizer({
    horizontal: true,
    count: displayColCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => colWidth,
    overscan: 6,
  });

  // Re-measure virtualized rows/columns and anchor scroll position when zoom changes
  useLayoutEffect(() => {
    rowVirtualizer.measure();
    colVirtualizer.measure();

    const prevScale = prevScaleRef.current;
    if (prevScale !== scale && scrollRef.current) {
      const el = scrollRef.current;
      const ratio = scale / prevScale;
      const pendingAnchor = pendingScrollAnchorRef.current;

      if (pendingAnchor) {
        const rect = el.getBoundingClientRect();
        const anchorX = pendingAnchor.clientX - rect.left;
        const anchorY = pendingAnchor.clientY - rect.top;
        el.scrollLeft = Math.max(0, (el.scrollLeft + anchorX) * ratio - anchorX);
        el.scrollTop = Math.max(0, (el.scrollTop + anchorY) * ratio - anchorY);
        pendingScrollAnchorRef.current = null;
      } else {
        const centerX = el.clientWidth / 2;
        const centerY = el.clientHeight / 2;
        el.scrollLeft = Math.max(0, (el.scrollLeft + centerX) * ratio - centerX);
        el.scrollTop = Math.max(0, (el.scrollTop + centerY) * ratio - centerY);
      }
    }
    prevScaleRef.current = scale;
  }, [rowHeight, colWidth, scale, rowVirtualizer, colVirtualizer]);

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

  const totalWidth = rowGutterWidth + colVirtualizer.getTotalSize();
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
          {/* Zoom Controls */}
          <div
            ref={zoomMenuRef}
            data-keep-selection="true"
            className="relative inline-flex items-center rounded-md border border-slate-200 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= MIN_ZOOM}
              title="Zoom out (Ctrl+-)"
              aria-label="Zoom out"
              className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <div className="mx-0.5 h-3.5 w-px bg-slate-200" />
            <button
              type="button"
              onClick={() => setZoomMenuOpen((open) => !open)}
              onDoubleClick={handleZoomReset}
              title="Zoom level (click for presets, double-click to reset to 100%)"
              aria-label={`Zoom level ${zoom}%`}
              aria-expanded={zoomMenuOpen}
              aria-haspopup="menu"
              className="inline-flex min-w-[44px] items-center justify-center rounded px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
            >
              {zoom}%
            </button>
            <div className="mx-0.5 h-3.5 w-px bg-slate-200" />
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= MAX_ZOOM}
              title="Zoom in (Ctrl++)"
              aria-label="Zoom in"
              className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>

            {zoomMenuOpen && (
              <div
                role="menu"
                aria-label="Zoom presets"
                className="absolute top-full right-0 z-50 mt-1.5 w-32 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
              >
                {ZOOM_PRESETS.map((preset) => {
                  const isActive = zoom === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      onClick={() => {
                        setZoom(preset);
                        setZoomMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between px-2.5 py-1 text-left font-mono text-[11px] transition hover:bg-slate-100 ${
                        isActive ? "font-semibold text-accent-700" : "text-slate-700"
                      }`}
                    >
                      <span>{preset}%</span>
                      {isActive && <Check className="h-3 w-3 text-accent-600" />}
                    </button>
                  );
                })}
                {zoom !== 100 && (
                  <>
                    <div className="my-1 h-px bg-slate-200" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleZoomReset}
                      className="flex w-full items-center gap-1.5 px-2.5 py-1 text-left text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset (100%)</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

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
            height: rowHeight + rowVirtualizer.getTotalSize(),
            position: "relative",
          }}
        >
          {/* Sticky Column Header Row */}
          <div
            className="sticky top-0 z-30 border-b border-slate-300 bg-slate-100 font-semibold text-slate-600"
            style={{ height: rowHeight, width: totalWidth, fontSize: headerFontSize }}
          >
            <div
              className="sticky left-0 z-40 flex shrink-0 items-center justify-center border-r border-slate-300 bg-slate-200/80 text-slate-500"
              style={{ width: rowGutterWidth, height: rowHeight, fontSize: cornerFontSize }}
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
                    left: rowGutterWidth + virtualCol.start,
                    width: colWidth,
                    height: rowHeight,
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
                  top: rowHeight + virtualRow.start,
                  height: rowHeight,
                  width: totalWidth,
                }}
              >
                {/* Sticky Row Number Gutter */}
                <div
                  className={`sticky left-0 z-20 flex shrink-0 items-center justify-center gap-0.5 border-r border-b border-slate-200 font-mono ${
                    isRowInPreview
                      ? "bg-accent-100 font-semibold text-accent-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                  style={{ width: rowGutterWidth, height: rowHeight, fontSize: headerFontSize }}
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
                      className={`absolute top-0 border-r border-b border-slate-200/90 transition-[background-color,box-shadow] duration-200 ease-out ${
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
                        left: rowGutterWidth + virtualCol.start,
                        width: colWidth,
                        height: rowHeight,
                        paddingLeft: cellPaddingX,
                        paddingRight: cellPaddingX,
                        fontSize: cellFontSize,
                        lineHeight: `${cellLineHeight}px`,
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
                            width: Math.max(spanCols * colWidth, colWidth),
                            height: Math.max(spanRows * rowHeight, rowHeight),
                            paddingLeft: cellPaddingX,
                            paddingRight: cellPaddingX,
                            fontSize: cellFontSize,
                          }}
                          className="absolute top-0 left-0 z-40 cursor-text border-0 bg-white text-slate-900 shadow-md ring-2 ring-accent-500 select-text focus:outline-none"
                        />
                      ) : isMergeOrigin && (spanCols > 1 || spanRows > 1) ? (
                        <div
                          className="pointer-events-none absolute top-0 left-0 flex items-center truncate border-r border-b border-slate-300 bg-slate-50/95 font-semibold text-slate-800"
                          style={{
                            width: spanCols * colWidth,
                            height: spanRows * rowHeight,
                            paddingLeft: Math.max(4, Math.round(10 * scale)),
                            paddingRight: Math.max(4, Math.round(10 * scale)),
                            fontSize: cellFontSize,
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
                          className={`absolute -top-2.5 left-1 z-20 rounded px-1.5 py-0 font-bold tracking-wide shadow-sm transition-all hover:scale-105 ${
                            isFocusedRule ? "opacity-100" : "opacity-60"
                          }`}
                          style={{
                            backgroundColor: headerMatch.color.badgeBg,
                            color: headerMatch.color.badgeText,
                            fontSize: pillFontSize,
                            lineHeight: "1.4",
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
                                ? { left: spanCols * colWidth - 4 }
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
                                ? { top: spanRows * rowHeight - 4 }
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
                            ...(spanCols > 1 ? { left: spanCols * colWidth - 10 } : {}),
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
