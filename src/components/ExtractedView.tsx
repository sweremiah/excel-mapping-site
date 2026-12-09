"use client";

import React from "react";
import type { ExtractResult, Warning } from "excel-mapping";
import { AlertTriangle } from "lucide-react";

interface ExtractedViewProps {
  readonly result: ExtractResult | null;
  readonly errorMessage: string | null;
  readonly viewMode: "structured" | "json";
  readonly onFocusRuleByKey: (key: string) => void;
}

export function ExtractedView({
  result,
  errorMessage,
  viewMode,
  onFocusRuleByKey,
}: ExtractedViewProps) {
  if (errorMessage) {
    return (
      <div className="p-3.5">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <div className="flex items-center gap-1.5 font-semibold text-rose-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>Preview unavailable</span>
          </div>
          <p className="mt-1 leading-relaxed">{errorMessage}</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="p-5 text-center text-xs text-slate-500">
        No preview data available for this rule yet.
      </div>
    );
  }

  const entries = Object.entries(result.fields);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Compact Warnings Strip */}
      {result.warnings.length > 0 && (
        <div className="shrink-0 space-y-1 border-b border-amber-200 bg-amber-50/80 px-3.5 py-2">
          {result.warnings.map((w: Warning, idx: number) => (
            <button
              key={idx}
              type="button"
              onClick={() => onFocusRuleByKey(w.mappingKey)}
              className="flex w-full items-start gap-1.5 text-left text-[11px] leading-snug text-amber-900 hover:underline"
            >
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <span>{w.message}</span>
            </button>
          ))}
        </div>
      )}

      {/* Direct Data Body */}
      {entries.length === 0 ? (
        <div className="p-5 text-center text-xs text-slate-500">No value extracted.</div>
      ) : viewMode === "json" ? (
        <div className="min-h-0 flex-1 overflow-auto p-3">
          <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
            {JSON.stringify(result.fields, null, 2)}
          </pre>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto">
          {entries.map(([key, value]) => {
            if (!Array.isArray(value)) {
              return (
                <div key={key} className="p-3.5">
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 font-mono text-xs leading-relaxed break-words text-slate-900 select-text">
                    {value === null || value === undefined || value === "" ? (
                      <span className="italic text-slate-400">empty</span>
                    ) : (
                      String(value)
                    )}
                  </div>
                </div>
              );
            }

            if (value.length === 0) {
              return (
                <div key={key} className="p-5 text-center text-xs italic text-slate-400">
                  No rows matched.
                </div>
              );
            }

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
              <table key={key} className="w-full border-collapse text-left text-[11px]">
                <thead className="sticky top-0 z-10 bg-slate-50">
                  <tr className="border-b border-slate-200 text-slate-600">
                    {columns.map((col) => (
                      <th
                        key={col}
                        className="px-3 py-2 text-[10px] font-semibold tracking-wide whitespace-nowrap uppercase"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/80">
                      {columns.map((col) => {
                        const cellVal =
                          row && typeof row === "object" ? row[col] : undefined;
                        return (
                          <td
                            key={col}
                            className="max-w-[180px] truncate px-3 py-1.5 font-mono text-slate-800 tabular-nums"
                            title={String(cellVal ?? "")}
                          >
                            {cellVal === null || cellVal === undefined || cellVal === "" ? (
                              <span className="italic text-slate-300">—</span>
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
            );
          })}
        </div>
      )}
    </div>
  );
}
