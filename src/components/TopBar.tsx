"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileSpreadsheet,
  FolderOpen,
  RotateCcw,
  Upload,
} from "lucide-react";
import type { SampleWorkbook } from "@/lib/samples";

interface TopBarProps {
  readonly fileName: string;
  readonly sheets: readonly string[];
  readonly activeSheet: string;
  readonly sheetSelectorMode: "name" | "index" | "default";
  readonly samples: readonly SampleWorkbook[];
  readonly activeSampleId: string | null;
  readonly isConfigValid: boolean;
  readonly hasRules: boolean;
  readonly copiedConfig: boolean;
  readonly draftCount: number;
  readonly onUploadFile: (file: File) => void;
  readonly onSelectSample: (sampleId: string) => void;
  readonly onSelectSheet: (sheetName: string) => void;
  readonly onChangeSheetSelectorMode: (mode: "name" | "index" | "default") => void;
  readonly onOpenImportModal: () => void;
  readonly onOpenDraftsModal: () => void;
  readonly onCopyConfig: () => void;
  readonly onDownloadConfig: () => void;
  readonly onResetRules: () => void;
}

export function TopBar({
  fileName,
  sheets,
  activeSheet,
  sheetSelectorMode,
  samples,
  activeSampleId,
  isConfigValid,
  hasRules,
  copiedConfig,
  draftCount,
  onUploadFile,
  onSelectSample,
  onSelectSheet,
  onChangeSheetSelectorMode,
  onOpenImportModal,
  onOpenDraftsModal,
  onCopyConfig,
  onDownloadConfig,
  onResetRules,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [samplesOpen, setSamplesOpen] = useState(false);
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
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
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
            <p className="text-[11px] text-slate-500">
              Spec v1 • <span className="font-mono text-slate-700">{fileName}</span>
            </p>
          </div>
        </div>

        <div className="h-5 w-px bg-slate-200" />

        {/* Upload Button */}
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
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload Sheet</span>
        </button>

        {/* Sample Workbooks Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setSamplesOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <span>Samples</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {samplesOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setSamplesOpen(false)} />
              <div className="absolute top-full left-0 z-50 mt-1.5 w-72 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">
                <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Built-in Sample Workbooks
                </div>
                {samples.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onSelectSample(s.id);
                      setSamplesOpen(false);
                    }}
                    className={`mt-0.5 flex w-full flex-col rounded-md px-2.5 py-2 text-left transition ${
                      activeSampleId === s.id
                        ? "bg-indigo-50 text-indigo-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-xs font-semibold">{s.name}</span>
                    <span className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {s.description}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Sheet Selector */}
        {sheets.length > 0 && (
          <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1">
            <span className="text-[11px] font-medium text-slate-500">Sheet:</span>
            <select
              aria-label="Active Sheet"
              value={activeSheet}
              onChange={(e) => onSelectSheet(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
            >
              {sheets.map((name, idx) => (
                <option key={name} value={name}>
                  {name} (#{idx})
                </option>
              ))}
            </select>
            <select
              aria-label="Config Sheet Selector Mode"
              value={sheetSelectorMode}
              onChange={(e) =>
                onChangeSheetSelectorMode(e.target.value as "name" | "index" | "default")
              }
              title="How the sheet selector is stored in MappingConfig.sheet"
              className="ml-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 focus:outline-none"
            >
              <option value="name">by name</option>
              <option value="index">by index</option>
              <option value="default">first (null)</option>
            </select>
          </div>
        )}
      </div>

      {/* Right: Config Actions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenDraftsModal}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          title="Save or load local drafts"
        >
          <Bookmark className="h-3.5 w-3.5 text-slate-500" />
          <span>Drafts</span>
          {draftCount > 0 && (
            <span className="rounded-full bg-slate-100 px-1.5 text-[10px] font-semibold text-slate-600">
              {draftCount}
            </span>
          )}
        </button>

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
          onClick={onCopyConfig}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          {copiedConfig ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-slate-500" />
          )}
          <span>{copiedConfig ? "Copied" : "Copy Config"}</span>
        </button>

        <button
          type="button"
          onClick={onDownloadConfig}
          disabled={!isConfigValid}
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export JSON</span>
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
