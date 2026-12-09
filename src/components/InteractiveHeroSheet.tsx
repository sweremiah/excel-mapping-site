"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  createGridFromArray,
  extractFromGrid,
  formatA1Ref,
  resolveRanges,
  suggestKey,
  type CellRange,
  type MappingConfig,
  type MappingRule,
} from "excel-mapping";
import { Check, CheckCircle2, Copy, MousePointerClick, RotateCcw, X } from "lucide-react";
import { getRuleColor } from "@/lib/colors";
import { useClipboard } from "@/lib/useClipboard";

interface DemoPreset {
  readonly id: string;
  readonly label: string;
  readonly refLabel: string;
  readonly rule: MappingRule;
}

const DEMO_ROWS: readonly (readonly (string | number | null)[])[] = [
  ["Invoice No:", "INV-2048", "Date:", "2026-04-12"],
  ["Client:", "Northwind Co.", "Status:", "Issued"],
  [null, null, null, null],
  ["Item", "Qty", "Unit Price", "Total"],
  ["Sensor Pack", 12, "$45.00", "$540.00"],
  ["Mount Kit", 4, "$18.50", "$74.00"],
  ["Cable Harness", 6, "$12.00", "$72.00"],
];

const COL_LETTERS = ["A", "B", "C", "D"] as const;

const PRESETS: readonly DemoPreset[] = [
  {
    id: "invoice_no",
    label: "invoice_no",
    refLabel: "A1",
    rule: {
      key: "invoice_no",
      direction: "right",
      occurrence: "single",
      header: { start: "A1", end: "A1" },
      rangeType: null,
      rangeValue: null,
      expectedHeaderText: ["Invoice No:"],
    },
  },
  {
    id: "client",
    label: "client",
    refLabel: "A2",
    rule: {
      key: "client",
      direction: "right",
      occurrence: "single",
      header: { start: "A2", end: "A2" },
      rangeType: null,
      rangeValue: null,
      expectedHeaderText: ["Client:"],
    },
  },
  {
    id: "date",
    label: "date",
    refLabel: "C1",
    rule: {
      key: "date",
      direction: "right",
      occurrence: "single",
      header: { start: "C1", end: "C1" },
      rangeType: null,
      rangeValue: null,
      expectedHeaderText: ["Date:"],
    },
  },
  {
    id: "line_items",
    label: "line_items",
    refLabel: "A4:D4",
    rule: {
      key: "line_items",
      direction: "below",
      occurrence: "continuous",
      header: { start: "A4", end: "D4" },
      rangeType: "untilBlank",
      rangeValue: null,
      expectedHeaderText: ["Item", "Qty", "Unit Price", "Total"],
    },
  },
];

const DEFAULT_PRESET_IDS: readonly string[] = ["invoice_no", "line_items"];

function cellInRange(row: number, col: number, range: CellRange | null): boolean {
  if (!range) return false;
  return (
    row >= range.start.row &&
    row <= range.end.row &&
    col >= range.start.col &&
    col <= range.end.col
  );
}

function cellInRanges(
  row: number,
  col: number,
  ranges: readonly CellRange[] | null,
): boolean {
  if (!ranges || ranges.length === 0) return false;
  return ranges.some((range) => cellInRange(row, col, range));
}

interface DragState {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export function InteractiveHeroSheet() {
  const grid = useMemo(() => createGridFromArray(DEMO_ROWS.map((r) => [...r])), []);
  const [activeRules, setActiveRules] = useState<MappingRule[]>(() =>
    PRESETS.filter((p) => DEFAULT_PRESET_IDS.includes(p.id)).map((p) => p.rule),
  );
  const [outputTab, setOutputTab] = useState<"extracted" | "config">("extracted");
  const [drag, setDrag] = useState<DragState | null>(null);
  const { copied, copy } = useClipboard();

  const isDefault = useMemo(() => {
    if (activeRules.length !== DEFAULT_PRESET_IDS.length) return false;
    return DEFAULT_PRESET_IDS.every((id) => activeRules.some((r) => r.key === id));
  }, [activeRules]);

  const togglePreset = useCallback((preset: DemoPreset) => {
    setActiveRules((prev) => {
      const exists = prev.some((r) => r.key === preset.rule.key);
      if (exists) {
        return prev.filter((r) => r.key !== preset.rule.key);
      }
      return [...prev, preset.rule];
    });
  }, []);

  const resetDefaults = useCallback(() => {
    setActiveRules(
      PRESETS.filter((p) => DEFAULT_PRESET_IDS.includes(p.id)).map((p) => p.rule),
    );
  }, []);

  const commitDragSelection = useCallback(
    (selection: DragState) => {
      const minRow = Math.min(selection.startRow, selection.endRow);
      const maxRow = Math.max(selection.startRow, selection.endRow);
      const minCol = Math.min(selection.startCol, selection.endCol);
      const maxCol = Math.max(selection.startCol, selection.endCol);

      const startRef = formatA1Ref({ row: minRow, col: minCol });
      const endRef = formatA1Ref({ row: maxRow, col: maxCol });

      // Check if selection matches one of the built-in presets -> toggle it
      const matchingPreset = PRESETS.find(
        (p) => p.rule.header?.start === startRef && p.rule.header?.end === endRef,
      );
      if (matchingPreset) {
        togglePreset(matchingPreset);
        return;
      }

      // Single-row multi-column selection -> continuous table rule (below, untilBlank)
      if (minRow === maxRow && maxCol > minCol) {
        const headers: string[] = [];
        for (let c = minCol; c <= maxCol; c++) {
          const val = DEMO_ROWS[minRow]?.[c];
          if (val !== null && val !== undefined && String(val).trim() !== "") {
            headers.push(String(val).trim());
          }
        }
        if (headers.length === 0) return;

        const key =
          minRow === 3 ? "line_items" : suggestKey(`${headers[0]}_table`) || "table_rows";

        const nextRule: MappingRule = {
          key,
          direction: "below",
          occurrence: "continuous",
          header: { start: startRef, end: endRef },
          rangeType: "untilBlank",
          rangeValue: null,
          expectedHeaderText: headers,
        };

        setActiveRules((prev) => {
          const filtered = prev.filter(
            (r) => !(r.header?.start === startRef && r.header?.end === endRef) && r.key !== key,
          );
          return [...filtered, nextRule];
        });
        return;
      }

      // Single cell selection -> single right key-value rule if cell has text
      if (minRow === maxRow && minCol === maxCol) {
        const rawVal = DEMO_ROWS[minRow]?.[minCol];
        if (rawVal === null || rawVal === undefined || String(rawVal).trim() === "") {
          return;
        }
        const labelText = String(rawVal).trim();

        // If the user clicked a value cell right next to a preset label, toggle that preset
        if (minCol > 0) {
          const leftRef = formatA1Ref({ row: minRow, col: minCol - 1 });
          const leftPreset = PRESETS.find(
            (p) => p.rule.header?.start === leftRef && p.rule.header?.end === leftRef,
          );
          if (leftPreset) {
            togglePreset(leftPreset);
            return;
          }
        }

        const key = suggestKey(labelText) || `field_${startRef.toLowerCase()}`;
        const nextRule: MappingRule = {
          key,
          direction: "right",
          occurrence: "single",
          header: { start: startRef, end: endRef },
          rangeType: null,
          rangeValue: null,
          expectedHeaderText: [labelText],
        };

        setActiveRules((prev) => {
          const exists = prev.some(
            (r) => r.header?.start === startRef && r.header?.end === endRef,
          );
          if (exists) {
            return prev.filter(
              (r) => !(r.header?.start === startRef && r.header?.end === endRef),
            );
          }
          return [...prev.filter((r) => r.key !== key), nextRule];
        });
      }
    },
    [togglePreset],
  );

  useEffect(() => {
    if (!drag) return;
    const handlePointerUp = () => {
      commitDragSelection(drag);
      setDrag(null);
    };
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [drag, commitDragSelection]);

  const config: MappingConfig = useMemo(
    () => ({
      specVersion: 1,
      sheet: "Invoice",
      mappings: activeRules,
    }),
    [activeRules],
  );

  const overlays = useMemo(() => {
    return activeRules.map((rule, idx) => {
      try {
        const resolved = resolveRanges(grid, rule, { trim: true, skipHiddenRows: true });
        return {
          rule,
          color: getRuleColor(idx),
          header: resolved.header,
          data: resolved.data,
        };
      } catch {
        return {
          rule,
          color: getRuleColor(idx),
          header: null,
          data: null,
        };
      }
    });
  }, [grid, activeRules]);

  const extractedJson = useMemo(() => {
    if (activeRules.length === 0) {
      return "{}";
    }
    try {
      const res = extractFromGrid(grid, config, {
        sheetName: "Invoice",
        valueMode: "formatted",
        trim: true,
      });
      return JSON.stringify(res.fields, null, 2);
    } catch {
      return "{}";
    }
  }, [grid, config, activeRules.length]);

  const configJson = useMemo(() => JSON.stringify(config, null, 2), [config]);
  const activeJsonText = outputTab === "extracted" ? extractedJson : configJson;

  const dragRange: CellRange | null = drag
    ? {
        start: {
          row: Math.min(drag.startRow, drag.endRow),
          col: Math.min(drag.startCol, drag.endCol),
        },
        end: {
          row: Math.max(drag.startRow, drag.endRow),
          col: Math.max(drag.startCol, drag.endCol),
        },
      }
    : null;

  const dragRangeLabel = dragRange
    ? dragRange.start.row === dragRange.end.row && dragRange.start.col === dragRange.end.col
      ? formatA1Ref(dragRange.start)
      : `${formatA1Ref(dragRange.start)}:${formatA1Ref(dragRange.end)}`
    : null;

  const customRules = useMemo(
    () => activeRules.filter((r) => !PRESETS.some((p) => p.rule.key === r.key)),
    [activeRules],
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_45px_-20px_rgba(15,23,42,0.18)]">
      {/* Window Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="ml-2 font-mono text-[11px] font-medium text-slate-600">
            invoice_sample.xlsx
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200 tabular-nums">
            <CheckCircle2 className="h-3 w-3" />
            {activeRules.length} {activeRules.length === 1 ? "rule" : "rules"} active
          </span>
          {!isDefault && (
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
              title="Reset sample rules"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="p-4">
        {/* Interactive Preset Rule Toggles */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Toggle sample mapping rules">
            {PRESETS.map((preset) => {
              const activeIdx = activeRules.findIndex((r) => r.key === preset.rule.key);
              const isActive = activeIdx !== -1;
              const color = isActive ? getRuleColor(activeIdx) : null;

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => togglePreset(preset)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                    isActive
                      ? "border-slate-300 bg-white text-slate-900 shadow-2xs"
                      : "border-slate-200/80 bg-slate-50 text-slate-500 hover:border-slate-300 hover:bg-white hover:text-slate-700"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: color ? color.hex : "#cbd5e1",
                    }}
                  />
                  <span>{preset.label}</span>
                  <span className="text-[10px] text-slate-500">{preset.refLabel}</span>
                </button>
              );
            })}

            {customRules.map((rule) => {
              const activeIdx = activeRules.findIndex((r) => r.key === rule.key);
              const color = activeIdx !== -1 ? getRuleColor(activeIdx) : null;
              const refLabel = rule.header
                ? rule.header.start === rule.header.end
                  ? rule.header.start
                  : `${rule.header.start}:${rule.header.end}`
                : "";

              return (
                <button
                  key={rule.key}
                  type="button"
                  onClick={() =>
                    setActiveRules((prev) => prev.filter((r) => r.key !== rule.key))
                  }
                  aria-label={`Remove custom rule ${rule.key}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-accent-300 bg-accent-50/70 px-2 py-1 font-mono text-[11px] font-medium text-slate-900 shadow-2xs transition hover:bg-accent-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: color ? color.hex : "#047857" }}
                  />
                  <span>{rule.key}</span>
                  {refLabel && <span className="text-[10px] text-slate-600">{refLabel}</span>}
                  <X className="h-3 w-3 text-slate-500" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-600">
            <MousePointerClick className="h-3 w-3 text-accent-600" aria-hidden="true" />
            {dragRangeLabel ? (
              <span className="font-mono text-accent-700">Selecting {dragRangeLabel}</span>
            ) : (
              <span>Click or drag cells</span>
            )}
          </span>
        </div>

        {/* Interactive A1 Grid */}
        <div className="overflow-x-auto rounded-lg border border-slate-200">
        <div
          className="min-w-[360px] font-mono text-[11px] tabular-nums select-none touch-none"
          role="grid"
          aria-label="Interactive sample spreadsheet"
        >
          <div className="grid grid-cols-[28px_1.2fr_0.85fr_0.9fr_0.85fr] border-b border-slate-200 bg-slate-100/90 text-center text-[10px] font-semibold text-slate-600">
            <div className="border-r border-slate-200 py-1" />
            {COL_LETTERS.map((letter, idx) => (
              <div
                key={letter}
                className={`py-1 ${idx < COL_LETTERS.length - 1 ? "border-r border-slate-200" : ""}`}
              >
                {letter}
              </div>
            ))}
          </div>

          {DEMO_ROWS.map((rowValues, rowIdx) => (
            <div
              key={rowIdx}
              role="row"
              className="grid grid-cols-[28px_1.2fr_0.85fr_0.9fr_0.85fr] border-b border-slate-100 last:border-b-0"
            >
              <div className="border-r border-slate-200 bg-slate-50 py-1.5 text-center text-[10px] text-slate-500">
                {rowIdx + 1}
              </div>

              {rowValues.map((val, colIdx) => {
                const isDragging = cellInRange(rowIdx, colIdx, dragRange);
                const matchedHeader = overlays.find((o) => cellInRanges(rowIdx, colIdx, o.header));
                const matchedData = overlays.find((o) => cellInRanges(rowIdx, colIdx, o.data));
                const display = val === null ? "" : String(val);

                let style: React.CSSProperties | undefined;
                if (isDragging) {
                  style = {
                    backgroundColor: "rgba(5, 150, 105, 0.16)",
                    boxShadow: "inset 0 0 0 1px #047857",
                  };
                } else if (matchedHeader) {
                  style = {
                    backgroundColor: matchedHeader.color.headerBg,
                    boxShadow: `inset 0 0 0 1px ${matchedHeader.color.headerBorder}`,
                  };
                } else if (matchedData) {
                  style = {
                    backgroundColor: matchedData.color.dataBg,
                  };
                }

                return (
                  <button
                    key={colIdx}
                    type="button"
                    role="gridcell"
                    aria-label={
                      display
                        ? `${formatA1Ref({ row: rowIdx, col: colIdx })}: ${display}`
                        : `${formatA1Ref({ row: rowIdx, col: colIdx })}: empty cell`
                    }
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setDrag({
                        startRow: rowIdx,
                        startCol: colIdx,
                        endRow: rowIdx,
                        endCol: colIdx,
                      });
                    }}
                    onPointerEnter={() => {
                      if (drag) {
                        setDrag((prev) =>
                          prev ? { ...prev, endRow: rowIdx, endCol: colIdx } : null,
                        );
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        commitDragSelection({
                          startRow: rowIdx,
                          startCol: colIdx,
                          endRow: rowIdx,
                          endCol: colIdx,
                        });
                      }
                    }}
                    style={style}
                    className={`truncate px-2 py-1.5 text-left transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                      colIdx < COL_LETTERS.length - 1 ? "border-r border-slate-100" : ""
                    } ${
                      matchedHeader
                        ? "font-semibold text-slate-950"
                        : matchedData
                          ? "font-medium text-slate-800"
                          : display
                            ? "text-slate-600 hover:bg-slate-50"
                            : "text-slate-300"
                    }`}
                  >
                    {display || "\u00A0"}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        </div>

        {/* Live Output / Config Panel */}
        <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-slate-950 font-mono text-[11px] leading-relaxed text-slate-200">
          <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 text-[10px]">
            <div className="flex items-center gap-1" role="tablist" aria-label="Preview JSON mode">
              <button
                type="button"
                role="tab"
                aria-selected={outputTab === "extracted"}
                onClick={() => setOutputTab("extracted")}
                className={`rounded px-2 py-0.5 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                  outputTab === "extracted"
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Extracted JSON
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={outputTab === "config"}
                onClick={() => setOutputTab("config")}
                className={`rounded px-2 py-0.5 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                  outputTab === "config"
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                MappingConfig
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-emerald-400">Live</span>
              <button
                type="button"
                onClick={() => copy(activeJsonText)}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                aria-label="Copy JSON"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <pre className="max-h-48 overflow-auto p-3.5 text-[11px] leading-relaxed">
            <code>{activeJsonText}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
