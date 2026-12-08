"use client";

import React, { useRef } from "react";
import { FileSpreadsheet, ShieldCheck, Sparkles, Upload } from "lucide-react";

interface EmptyWorkbookStateProps {
  readonly onUploadFile: (file: File) => void;
  readonly onTrySample: () => void;
}

export function EmptyWorkbookState({ onUploadFile, onTrySample }: EmptyWorkbookStateProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="flex h-full min-h-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center shadow-2xs">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv,.ods"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onUploadFile(file);
            e.target.value = "";
          }
        }}
      />

      <div className="flex max-w-md flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-8 py-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
          <FileSpreadsheet className="h-6 w-6" />
        </div>

        <h2 className="mt-4 text-base font-bold tracking-tight text-slate-900">
          No spreadsheet loaded yet
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
          Upload an Excel or CSV file—or drag and drop one anywhere on this window—to inspect the
          sheet and map cells visually.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload a Sheet</span>
          </button>

          <button
            type="button"
            onClick={onTrySample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Try Sample Sheet</span>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            100% local in browser
          </span>
          <span className="font-mono text-[10px] text-slate-500">.xlsx · .xls · .csv · .ods</span>
        </div>
      </div>
    </div>
  );
}
