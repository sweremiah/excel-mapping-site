"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Compass,
  FileSpreadsheet,
  FlaskConical,
  FolderOpen,
  Home,
  PencilRuler,
  RotateCcw,
  Upload,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";

export type StudioMode = "design" | "test";

interface TopBarProps {
  readonly fileName: string | null;
  readonly hasRules: boolean;
  readonly mode: StudioMode;
  readonly onChangeMode: (mode: StudioMode) => void;
  readonly onUploadFile: (file: File) => void;
  readonly onOpenImportModal: () => void;
  readonly onResetRules: () => void;
  readonly onStartTour: () => void;
}

export function TopBar({
  fileName,
  hasRules,
  mode,
  onChangeMode,
  onUploadFile,
  onOpenImportModal,
  onResetRules,
  onStartTour,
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
    <header className="sticky top-0 z-30 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t-2 border-b border-t-accent-600 border-b-slate-200 bg-white/90 px-4 py-2.5 text-slate-900 backdrop-blur-md">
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
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            aria-label="Go to Home"
            title="Go to Home"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2"
          >
            <BrandLogo className="h-8 w-8 drop-shadow-xs" />
          </Link>
          <h1 className="text-sm font-bold tracking-tight text-slate-950">Excel Map Studio</h1>
        </div>

        {fileName && (
          <div
            data-tour="upload-workbook"
            className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 py-1 pr-1.5 pl-2.5 sm:flex"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-accent-600" aria-hidden="true" />
            <span
              className="max-w-[220px] truncate font-mono text-xs font-medium text-slate-800"
              title={fileName}
            >
              {fileName}
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-accent-300 hover:bg-accent-50 hover:text-accent-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
              title="Load a different spreadsheet"
            >
              <Upload className="h-3 w-3 text-accent-600" aria-hidden="true" />
              <span>Replace</span>
            </button>
          </div>
        )}
      </div>

      {/* Center: Clear Segmented Mode Switcher (Design | Test) */}
      <div
        role="tablist"
        aria-label="Studio workspace mode"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/90 p-1 shadow-2xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "design"}
          onClick={() => onChangeMode("design")}
          title="Design and configure mapping rules on your spreadsheet"
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
            mode === "design"
              ? "bg-accent-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
          }`}
        >
          <PencilRuler className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Design</span>
        </button>
        <button
          type="button"
          role="tab"
          data-tour="mode-test"
          aria-selected={mode === "test"}
          onClick={() => onChangeMode("test")}
          title="Test any Excel/CSV file against your mapping config"
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
            mode === "test"
              ? "bg-accent-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
          }`}
        >
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Test</span>
        </button>
      </div>

      {/* Right: Navigation & Config Actions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <Home className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span className="hidden sm:inline">Home</span>
        </Link>

        <Link
          href="/docs"
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <BookOpen className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span className="hidden sm:inline">Docs</span>
        </Link>

        <button
          type="button"
          onClick={onStartTour}
          title="Take a short interactive tour of Excel Map Studio"
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <Compass className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
          <span className="hidden sm:inline">Tour</span>
        </button>

        <button
          type="button"
          onClick={onOpenImportModal}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <FolderOpen className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
          <span>Import JSON</span>
        </button>

        <button
          type="button"
          onClick={handleResetClick}
          disabled={!hasRules}
          className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-300 ${
            confirmingReset
              ? "border-rose-600 bg-rose-600 text-white hover:bg-rose-700"
              : "border-slate-200 bg-white text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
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
