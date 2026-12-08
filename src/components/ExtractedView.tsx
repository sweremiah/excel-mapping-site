"use client";

import React, { useState } from "react";
import type { ExtractResult, Warning } from "excel-mapping";
import { AlertTriangle, Check, Code2, Copy, Table2 } from "lucide-react";
import { useClipboard } from "@/lib/useClipboard";

interface ExtractedViewProps {
  readonly result: ExtractResult | null;
  readonly errorMessage: string | null;
  readonly onFocusRuleByKey: (key: string) => void;
}

export function ExtractedView({
  result,
  errorMessage,
  onFocusRuleByKey,
}: ExtractedViewProps) {
  const [viewMode, setViewMode] = useState<"structured" | "json">("structured");
  const { copied, copy } = useClipboard();

  const handleCopyData = () => {
    if (!result) return;
    void copy(JSON.stringify(result.fields, null, 2));
  };

  if (errorMessage) {
    return (
      <div className="p-3.5">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <div className="flex items-center gap-1.5 font-semibold text-rose-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>Extraction Blocked</span>
          </div>
          <p className="mt-1 leading-relaxed">{errorMessage}</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="p-6 text-center text-xs text-slate-400">
        Add a valid mapping rule to see live extracted data.
      </div>
    );
  }

  const entries = Object.entries(result.fields);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Sub-toolbar */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-3.5 py-2">
        <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setViewMode("structured")}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
              viewMode === "structured"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Table2 className="h-3 w-3" />
            Structured
          </button>
          <button
            type="button"
            onClick={() => setViewMode("json")}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
              viewMode === "json"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Code2 className="h-3 w-3" />
            JSON
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopyData}
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100"
        >
          {copied ? (
            <Check className="h-3 w-3 text-emerald-600" />
          ) : (
            <Copy className="h-3 w-3 text-slate-400" />
          )}
          {copied ? "Copied" : "Copy Data"}
        </button>
      </div>

      {/* Warnings Banner */}
      {result.warnings.length > 0 && (
        <div className="shrink-0 space-y-1.5 border-b border-amber-200 bg-amber-50/80 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-900">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            <span>
              {result.warnings.length}{" "}
              {result.warnings.length === 1 ? "Warning" : "Warnings"}
            </span>
          </div>
          {result.warnings.map((w: Warning, idx: number) => (
            <button
              key={idx}
              type="button"
              onClick={() => onFocusRuleByKey(w.mappingKey)}
              className="block w-full rounded border border-amber-200/80 bg-white/80 px-2 py-1.5 text-left text-[11px] text-amber-900 transition hover:bg-white"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold text-amber-700">{w.code}</span>
                <span className="font-mono text-[10px] text-slate-500">{w.mappingKey}</span>
              </div>
              <p className="mt-0.5 leading-snug text-slate-700">{w.message}</p>
            </button>
          ))}
        </div>
      )}

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
        {entries.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
            No fields extracted yet.
          </div>
        ) : viewMode === "json" ? (
          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
            {JSON.stringify(result.fields, null, 2)}
          </pre>
        ) : (
          <div className="space-y-3">
            {entries.map(([key, value]) => {
              const isArray = Array.isArray(value);
              return (
                <div
                  key={key}
                  className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                >
                  <div
                    onClick={() => onFocusRuleByKey(key)}
                    className="flex cursor-pointer items-center justify-between border-b border-slate-100 bg-slate-50 px-2.5 py-1.5 hover:bg-slate-100/80"
                  >
                    <span className="font-mono text-[11px] font-bold text-slate-800">{key}</span>
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500 ring-1 ring-slate-200">
                      {isArray ? `${value.length} records` : "scalar"}
                    </span>
                  </div>

                  {isArray ? (
                    value.length === 0 ? (
                      <div className="px-2.5 py-2 text-[11px] italic text-slate-400">
                        Empty array []
                      </div>
                    ) : (
                      (() => {
                        const records = value as Record<string, unknown>[];
                        const columns: string[] = [];
                        const seen = new Set<string>();
                        for (const rec of records) {
                          if (rec && typeof rec === "object") {
                            for (const col of Object.keys(rec)) {
                              if (!seen.has(col)) {
                                seen.add(col);
                                columns.push(col);
                              }
                            }
                          }
                        }

                        return (
                          <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-[11px]">
                              <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-600">
                                  {columns.map((col) => (
                                    <th
                                      key={col}
                                      className="px-2 py-1.5 font-semibold whitespace-nowrap"
                                    >
                                      {col}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {records.map((row, rIdx) => (
                                  <tr key={rIdx} className="hover:bg-slate-50/70">
                                    {columns.map((col) => {
                                      const cellVal =
                                        row && typeof row === "object" ? row[col] : undefined;
                                      return (
                                        <td
                                          key={col}
                                          className="max-w-[160px] truncate px-2 py-1 font-mono text-slate-700"
                                          title={String(cellVal ?? "")}
                                        >
                                          {cellVal === null || cellVal === undefined ? (
                                            <span className="italic text-slate-300">null</span>
                                          ) : (
                                            String(cellVal)
                                          )}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      })()
                    )
                  ) : (
                    <div className="px-2.5 py-2 font-mono text-xs text-slate-900">
                      {value === null || value === undefined ? (
                        <span className="italic text-slate-400">null</span>
                      ) : (
                        String(value)
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Meta Footer */}
      <div className="flex shrink-0 items-center justify-between border-t border-slate-200 bg-slate-50 px-3.5 py-1.5 text-[10px] text-slate-500">
        <span>
          Sheet: <strong className="font-mono text-slate-700">{result.meta.sheet}</strong>
        </span>
        <span>{result.meta.rowsRead} rows read</span>
      </div>
    </div>
  );
}
