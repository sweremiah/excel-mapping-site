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
    <div className="relative flex h-full min-h-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-300/80 bg-white p-8 text-center shadow-xs">
      {/* Subtle spreadsheet-grid texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          maskImage: "radial-gradient(ellipse 75% 70% at 50% 50%, black 25%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 70% at 50% 50%, black 25%, transparent 100%)",
        }}
      />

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

      <div className="relative flex max-w-md flex-col items-center rounded-2xl border border-slate-300/90 bg-white/95 px-9 py-10 shadow-[0_18px_40px_-22px_rgba(15,23,42,0.22)]">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-600 text-white shadow-sm">
          <FileSpreadsheet className="h-6 w-6" aria-hidden="true" />
        </div>

        <h2 className="mt-4 text-lg font-bold tracking-tight text-slate-950">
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upload a Sheet</span>
          </button>

          <button
            type="button"
            onClick={onTrySample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-accent-300 hover:bg-accent-50/60 hover:text-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
            <span>Try Sample Sheet</span>
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1 font-medium text-slate-600">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            100% local in browser
          </span>
          <span className="font-mono text-[10px] text-slate-500">.xlsx · .xls · .csv · .ods</span>
        </div>
      </div>
    </div>
  );
}
