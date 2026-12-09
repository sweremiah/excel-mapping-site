"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FileSpreadsheet, FolderOpen, Home, RotateCcw, Upload } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { HeaderCellsBackdrop } from "./HeaderCellsBackdrop";

interface TopBarProps {
  readonly fileName: string | null;
  readonly hasRules: boolean;
  readonly onUploadFile: (file: File) => void;
  readonly onOpenImportModal: () => void;
  readonly onResetRules: () => void;
}

export function TopBar({
  fileName,
  hasRules,
  onUploadFile,
  onOpenImportModal,
  onResetRules,
}: TopBarProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!confirmingReset) return;
    const id = window.setTimeout(() => setConfirmingReset(false), 3000);
    return () => window.clearTimeout(id);
  }, [confirmingReset]);

  const handleResetClick = () => {
    if (!hasRules) return;
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    setConfirmingReset(false);
    onResetRules();
  };

  return (
    <header className="sticky top-0 z-30 flex shrink-0 flex-wrap items-center justify-between gap-3 overflow-hidden border-t-2 border-b border-t-accent-600 border-b-slate-800 bg-slate-950 px-4 py-2.5 text-white shadow-sm">
      <HeaderCellsBackdrop />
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

      {/* Left: Brand + Active Workbook Pill */}
      <div className="relative z-10 flex min-w-0 flex-wrap items-center gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/home"
            aria-label="Go to Home"
            title="Go to Home"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            <BrandLogo className="h-8 w-8 drop-shadow-xs" />
          </Link>
          <div className="leading-tight">
            <h1 className="text-sm font-bold tracking-tight text-white">Excel Map Studio</h1>
            <span className="block font-mono text-[11px] text-slate-400">v1.0</span>
          </div>
        </div>

        {fileName && (
          <div className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/90 py-1 pr-1.5 pl-2.5 sm:flex">
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
            <span
              className="max-w-[220px] truncate font-mono text-[11px] font-medium text-slate-200"
              title={fileName}
            >
              {fileName}
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700/90 bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-200 transition hover:border-accent-500/70 hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
              title="Load a different spreadsheet"
            >
              <Upload className="h-3 w-3 text-accent-400" aria-hidden="true" />
              <span>Replace</span>
            </button>
          </div>
        )}
      </div>

      {/* Right: Navigation & Config Actions */}
      <div className="relative z-10 flex flex-wrap items-center gap-1.5">
        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <Home className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span className="hidden sm:inline">Home</span>
        </Link>

        <button
          type="button"
          onClick={onOpenImportModal}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 transition hover:border-slate-500 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <FolderOpen className="h-3.5 w-3.5 text-accent-400" aria-hidden="true" />
          <span>Import JSON</span>
        </button>

        <button
          type="button"
          onClick={handleResetClick}
          disabled={!hasRules}
          className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900/50 disabled:text-slate-600 ${
            confirmingReset
              ? "border-rose-500 bg-rose-600 text-white hover:bg-rose-700"
              : "border-slate-700 bg-slate-900 text-slate-300 hover:border-rose-500/60 hover:bg-rose-950/70 hover:text-rose-200"
          }`}
          title={confirmingReset ? "Click again to clear all rules" : "Clear all mapping rules"}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {confirmingReset && <span>Clear all?</span>}
        </button>
      </div>
    </header>
  );
}
