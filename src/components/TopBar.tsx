"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FileSpreadsheet, FolderOpen, RotateCcw } from "lucide-react";

interface TopBarProps {
  readonly hasRules: boolean;
  readonly onOpenImportModal: () => void;
  readonly onResetRules: () => void;
}

export function TopBar({
  hasRules,
  onOpenImportModal,
  onResetRules,
}: TopBarProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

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
    <header className="sticky top-0 z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-xs">
      {/* Left: Brand + Workbook Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 pr-2">
          <Link
            href="/home"
            aria-label="Go to Home"
            title="Go to Home"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <FileSpreadsheet className="h-4.5 w-4.5" />
          </Link>
          <div className="leading-tight">
            <h1 className="text-sm font-bold tracking-tight text-slate-900">Excel Map Studio</h1>
            <a
              href="https://www.linkedin.com/in/jeremiah-manalang/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-slate-500 underline-offset-2 transition hover:text-indigo-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              by Jeremiah Manalang
            </a>
          </div>
        </div>
      </div>

      {/* Right: Config Actions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenImportModal}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <FolderOpen className="h-3.5 w-3.5 text-slate-500" />
          <span>Import JSON</span>
        </button>

        <button
          type="button"
          onClick={handleResetClick}
          disabled={!hasRules}
          className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
            confirmingReset
              ? "border-rose-300 bg-rose-600 text-white hover:bg-rose-700"
              : "border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
          }`}
          title={confirmingReset ? "Click again to clear all rules" : "Clear all mapping rules"}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {confirmingReset && <span>Clear all?</span>}
        </button>
      </div>
    </header>
  );
}
