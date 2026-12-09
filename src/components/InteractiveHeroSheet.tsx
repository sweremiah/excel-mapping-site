"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createGridFromArray,
  extractFromGrid,
  resolveRanges,
  type CellRange,
  type MappingConfig,
  type MappingRule,
} from "excel-mapping";
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Copy, FileSpreadsheet, Sparkles } from "lucide-react";
import { getRuleColor } from "@/lib/colors";
import { useClipboard } from "@/lib/useClipboard";

type PreviewMode = "raw" | "mapped";
type MappedTab = "extracted" | "config";

const COL_LETTERS = ["A", "B", "C", "D"] as const;

/**
 * A genuinely messy real-world vendor invoice:
 * - Row 1: Merged title banner (breaks naive row-1 headers)
 * - Row 2 & 4: Blank spacer rows
 * - Row 3: Scattered key-value metadata
 * - Row 5: Offset table headers
 * - Row 6-7: Line items
 * - Row 8: Footer subtotal row colliding with the table
 */
const MESSY_ROWS: readonly (readonly (string | number | null)[])[] = [
  ["NORTHWIND CORP — Q1 VENDOR INVOICE", null, null, null],
  [null, null, null, null],
  ["Client:", "Northwind Co.", "Invoice No:", "INV-2048"],
  [null, null, null, null],
  ["Item", "Qty", "Unit Price", "Total"],
  ["Sensor Pack", 12, "$45.00", "$540.00"],
  ["Mount Kit", 4, "$18.50", "$74.00"],
  [null, null, "Subtotal:", "$614.00"],
];

const MAPPING_RULES: readonly MappingRule[] = [
  {
    key: "client",
    direction: "right",
    occurrence: "single",
    header: { start: "A3", end: "A3" },
    rangeType: null,
    rangeValue: null,
    expectedHeaderText: ["Client:"],
  },
  {
    key: "invoice_no",
    direction: "right",
    occurrence: "single",
    header: { start: "C3", end: "C3" },
    rangeType: null,
    rangeValue: null,
    expectedHeaderText: ["Invoice No:"],
  },
  {
    key: "line_items",
    direction: "below",
    occurrence: "continuous",
    header: { start: "A5", end: "D5" },
    rangeType: "untilValue",
    rangeValue: "Subtotal:",
    expectedHeaderText: ["Item", "Qty", "Unit Price", "Total"],
  },
];

/** Representative output produced by standard XLSX.utils.sheet_to_json() on MESSY_ROWS. */
const RAW_SHEET_TO_JSON = JSON.stringify(
  [
    {
      "NORTHWIND CORP — Q1 VENDOR INVOICE": "Client:",
      __EMPTY: "Northwind Co.",
      __EMPTY_1: "Invoice No:",
      __EMPTY_2: "INV-2048",
    },
    {
      "NORTHWIND CORP — Q1 VENDOR INVOICE": "Item",
      __EMPTY: "Qty",
      __EMPTY_1: "Unit Price",
      __EMPTY_2: "Total",
    },
    {
      __EMPTY_1: "Subtotal:",
      __EMPTY_2: "$614.00",
    },
  ],
  null,
  2,
);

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

function renderRawBrokenJson(text: string): React.ReactNode {
  return text.split("\n").map((line, i, arr) => {
    const isBrokenKey =
      line.includes('"__EMPTY') || line.includes('"NORTHWIND CORP — Q1 VENDOR INVOICE"');
    return (
      <React.Fragment key={i}>
        <span className={isBrokenKey ? "text-rose-400" : "text-slate-300"}>{line}</span>
        {i < arr.length - 1 ? "\n" : null}
      </React.Fragment>
    );
  });
}

export function InteractiveHeroSheet() {
  const [mode, setMode] = useState<PreviewMode>("raw");
  const [mappedTab, setMappedTab] = useState<MappedTab>("extracted");
  const [focusedRuleKey, setFocusedRuleKey] = useState<string | null>(null);
  const { copied, copy } = useClipboard();

  // Debounced click batcher (800ms) so rapid clicks never lag or spam the API
  const pendingClicksRef = useRef(0);
  const flushTimerRef = useRef<number | null>(null);

  const flushClicks = useCallback(() => {
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    const delta = pendingClicksRef.current;
    if (delta <= 0) return;
    pendingClicksRef.current = 0;

    fetch("/api/metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "apply_click", count: delta }),
      keepalive: true,
    }).catch(() => {
      // Non-blocking analytics — never interrupt UI
    });
  }, []);

  const handleApplyMapped = useCallback(() => {
    setMode("mapped");
    pendingClicksRef.current += 1;
    if (flushTimerRef.current !== null) {
      window.clearTimeout(flushTimerRef.current);
    }
    flushTimerRef.current = window.setTimeout(flushClicks, 800);
  }, [flushClicks]);

  useEffect(() => {
    const handlePageHide = () => flushClicks();
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      flushClicks();
    };
  }, [flushClicks]);

  const grid = useMemo(() => createGridFromArray(MESSY_ROWS.map((r) => [...r])), []);

  const config: MappingConfig = useMemo(
    () => ({
      specVersion: 1,
      sheet: "Invoice",
      mappings: [...MAPPING_RULES],
    }),
    [],
  );

  const overlays = useMemo(
    () =>
      MAPPING_RULES.map((rule, idx) => {
        const resolved = resolveRanges(grid, rule, { trim: true, skipHiddenRows: true });
        return {
          rule,
          color: getRuleColor(idx),
          header: resolved.header,
          data: resolved.data,
        };
      }),
    [grid],
  );

  const extractedJson = useMemo(() => {
    const res = extractFromGrid(grid, config, {
      sheetName: "Invoice",
      valueMode: "formatted",
      trim: true,
    });
    return JSON.stringify(res.fields, null, 2);
  }, [grid, config]);

  const configJson = useMemo(() => JSON.stringify(config, null, 2), [config]);

  const activeJsonText =
    mode === "raw"
      ? RAW_SHEET_TO_JSON
      : mappedTab === "extracted"
        ? extractedJson
        : configJson;

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_45px_-20px_rgba(15,23,42,0.18)]">
      {/* Top Bar: Workbook Name + Pain vs. Relief Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
          <span className="font-mono text-xs font-medium text-slate-700">
            vendor_invoice_q1.xlsx
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Comparison mode"
          className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs"
        >
          <button
            id="hero-mode-raw"
            type="button"
            role="tab"
            aria-selected={mode === "raw"}
            aria-controls="hero-output-panel"
            onClick={() => {
              setMode("raw");
              setFocusedRuleKey(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 ${
              mode === "raw"
                ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Raw sheet_to_json()</span>
          </button>

          <button
            id="hero-mode-mapped"
            type="button"
            role="tab"
            aria-selected={mode === "mapped"}
            aria-controls="hero-output-panel"
            onClick={handleApplyMapped}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 ${
              mode === "mapped"
                ? "bg-accent-600 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>With excel-mapping</span>
          </button>
        </div>
      </div>

      {/* Messy Spreadsheet Grid (Flush inside card) */}
      <div className="overflow-x-auto border-b border-slate-200 bg-white">
        <div
          className="min-w-[340px] font-mono text-[11px] tabular-nums select-none"
          role="table"
          aria-label="Sample messy vendor invoice spreadsheet"
        >
          {/* Column Letters */}
          <div
            role="row"
            className="grid grid-cols-[26px_1.25fr_0.8fr_0.95fr_0.85fr] border-b border-slate-200 bg-slate-100/80 text-center text-[11px] font-semibold text-slate-600"
          >
            <div role="columnheader" aria-label="Row" className="border-r border-slate-200 py-1" />
            {COL_LETTERS.map((letter, idx) => (
              <div
                key={letter}
                role="columnheader"
                className={`py-1 ${idx < COL_LETTERS.length - 1 ? "border-r border-slate-200" : ""}`}
              >
                {letter}
              </div>
            ))}
          </div>

          {MESSY_ROWS.map((rowValues, rowIdx) => {
            // Row 1 is a merged title banner spanning A1:D1
            if (rowIdx === 0) {
              const isRaw = mode === "raw";
              return (
                <div
                  key={rowIdx}
                  role="row"
                  className="grid grid-cols-[26px_1fr] border-b border-slate-100"
                >
                  <div
                    role="rowheader"
                    className="border-r border-slate-200 bg-slate-50 py-1.5 text-center text-[11px] text-slate-600"
                  >
                    1
                  </div>
                  <div
                    role="cell"
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-left transition-colors ${
                      isRaw
                        ? "bg-rose-50/70 font-semibold text-rose-900"
                        : "bg-slate-50/50 text-slate-400"
                    }`}
                  >
                    <span className="truncate">{String(rowValues[0])}</span>
                    {isRaw && (
                      <span className="shrink-0 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                        Merged banner
                      </span>
                    )}
                  </div>
                </div>
              );
            }

            const isBlankSpacer = rowValues.every((v) => v === null);
            const isSubtotalRow = rowIdx === 7;

            return (
              <div
                key={rowIdx}
                role="row"
                className="grid grid-cols-[26px_1.25fr_0.8fr_0.95fr_0.85fr] border-b border-slate-100 last:border-b-0"
              >
                <div
                  role="rowheader"
                  className="border-r border-slate-200 bg-slate-50 py-1.5 text-center text-[11px] text-slate-600"
                >
                  {rowIdx + 1}
                </div>

                {rowValues.map((val, colIdx) => {
                  const display = val === null ? "" : String(val);

                  const matchedHeader =
                    mode === "mapped"
                      ? overlays.find((o) => cellInRanges(rowIdx, colIdx, o.header))
                      : undefined;
                  const matchedData =
                    mode === "mapped"
                      ? overlays.find((o) => cellInRanges(rowIdx, colIdx, o.data))
                      : undefined;

                  const activeOverlay = matchedHeader ?? matchedData;
                  const isDimmed =
                    mode === "mapped" &&
                    focusedRuleKey !== null &&
                    activeOverlay?.rule.key !== focusedRuleKey;

                  let style: React.CSSProperties | undefined;
                  if (matchedHeader) {
                    style = {
                      backgroundColor: matchedHeader.color.headerBg,
                      boxShadow: `inset 0 0 0 1px ${matchedHeader.color.headerBorder}`,
                      opacity: isDimmed ? 0.35 : 1,
                    };
                  } else if (matchedData) {
                    style = {
                      backgroundColor: matchedData.color.dataBg,
                      opacity: isDimmed ? 0.35 : 1,
                    };
                  }

                  const rawIssueBg =
                    mode === "raw" && (isBlankSpacer || (isSubtotalRow && colIdx >= 2))
                      ? "bg-rose-50/50"
                      : "";

                  return (
                    <div
                      key={colIdx}
                      role="cell"
                      onMouseEnter={() => {
                        if (mode === "mapped" && activeOverlay) {
                          setFocusedRuleKey(activeOverlay.rule.key);
                        }
                      }}
                      onMouseLeave={() => {
                        if (mode === "mapped") {
                          setFocusedRuleKey(null);
                        }
                      }}
                      style={style}
                      className={`truncate px-2 py-1.5 text-left transition-all ${
                        colIdx < COL_LETTERS.length - 1 ? "border-r border-slate-100" : ""
                      } ${rawIssueBg} ${
                        matchedHeader
                          ? "font-semibold text-slate-950"
                          : matchedData
                            ? "font-medium text-slate-800"
                            : mode === "mapped" && isSubtotalRow
                              ? "text-slate-400 line-through decoration-slate-300"
                              : display
                                ? "text-slate-700"
                                : "text-slate-300"
                      }`}
                    >
                      {display || "\u00A0"}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact Contextual Strip (1 line: Problem diagnosis OR Hoverable Mapped Field Pills) */}
      <div
        className={`flex min-h-[38px] flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs transition-colors ${
          mode === "raw"
            ? "border-rose-200/80 bg-rose-50/60"
            : "border-slate-200 bg-slate-50/70"
        }`}
      >
        {mode === "raw" ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-rose-800">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" aria-hidden="true" />
            <span>Merged banner, blank rows &amp; subtotal corrupt standard keys</span>
          </span>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {overlays.map((item) => {
                const isFocused = focusedRuleKey === item.rule.key;
                return (
                  <button
                    key={item.rule.key}
                    type="button"
                    onMouseEnter={() => setFocusedRuleKey(item.rule.key)}
                    onMouseLeave={() => setFocusedRuleKey(null)}
                    onFocus={() => setFocusedRuleKey(item.rule.key)}
                    onBlur={() => setFocusedRuleKey(null)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 ${
                      isFocused
                        ? "border-slate-400 bg-white text-slate-950 shadow-2xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      aria-hidden="true"
                      style={{ backgroundColor: item.color.hex }}
                    />
                    <span>{item.rule.key}</span>
                  </button>
                );
              })}
            </div>
            <span className="inline-flex items-center gap-1 font-medium text-accent-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>0 warnings · Clean JSON</span>
            </span>
          </>
        )}
      </div>

      {/* Dark JSON Output Panel */}
      <div
        id="hero-output-panel"
        role="tabpanel"
        aria-labelledby={mode === "raw" ? "hero-mode-raw" : "hero-mode-mapped"}
        className="bg-slate-950 font-mono text-xs leading-relaxed text-slate-200"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-[11px]">
          {mode === "raw" ? (
            <span className="font-medium text-rose-400">
              XLSX.utils.sheet_to_json(sheet) — unusable keys
            </span>
          ) : (
            <div className="flex items-center gap-1" role="tablist" aria-label="Mapped output view">
              <button
                type="button"
                role="tab"
                aria-selected={mappedTab === "extracted"}
                onClick={() => setMappedTab("extracted")}
                className={`rounded px-2 py-0.5 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                  mappedTab === "extracted"
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Extracted JSON
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mappedTab === "config"}
                onClick={() => setMappedTab("config")}
                className={`rounded px-2 py-0.5 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                  mappedTab === "config"
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                MappingConfig
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => copy(activeJsonText)}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
            aria-label="Copy JSON output"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <div className="relative">
          <pre
            className={`h-64 w-full overflow-auto p-4 text-[11px] leading-relaxed ${
              mode === "raw" ? "pb-14" : ""
            }`}
          >
            <code>
              {mode === "raw" ? renderRawBrokenJson(RAW_SHEET_TO_JSON) : activeJsonText}
            </code>
          </pre>

          {mode === "raw" && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-end bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent px-3.5 pt-8 pb-3">
              <button
                type="button"
                onClick={handleApplyMapped}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-2 font-sans text-xs font-semibold text-white shadow-lg ring-1 ring-emerald-400/35 transition hover:bg-accent-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Apply excel-mapping</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
