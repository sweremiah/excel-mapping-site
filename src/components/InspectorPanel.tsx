"use client";

import React, { useMemo, useState } from "react";
import type {
  ExtractResult,
  MappingConfig,
  ValidationIssue,
  ValueMode,
} from "excel-mapping";
import { AlertCircle, ArrowUp, Check, CheckCircle2, Copy, FileJson, Play } from "lucide-react";
import { useClipboard } from "@/lib/useClipboard";
import { ExtractedView } from "./ExtractedView";

export interface ExtractionSettings {
  readonly valueMode: ValueMode;
  readonly trim: boolean;
  readonly strict: boolean;
  readonly skipHiddenRows: boolean;
}

interface InspectorPanelProps {
  readonly config: MappingConfig;
  readonly hasWorkbook: boolean;
  readonly isConfigValid: boolean;
  readonly validationIssues: readonly ValidationIssue[];
  readonly extractResult: ExtractResult | null;
  readonly extractError: string | null;
  readonly settings: ExtractionSettings;
  readonly onChangeSettings: (next: ExtractionSettings) => void;
  readonly onFocusRuleByKey: (key: string) => void;
}

export function InspectorPanel({
  config,
  hasWorkbook,
  isConfigValid,
  validationIssues,
  extractResult,
  extractError,
  settings,
  onChangeSettings,
  onFocusRuleByKey,
}: InspectorPanelProps) {
  const [activeTab, setActiveTab] = useState<"preview" | "config">("preview");
  const { copied: copiedJson, copy } = useClipboard();

  const formattedConfig = useMemo(
    () => (activeTab === "config" ? JSON.stringify(config, null, 2) : ""),
    [activeTab, config],
  );

  const handleCopyConfig = () => {
    void copy(formattedConfig || JSON.stringify(config, null, 2));
  };

  return (
    <section
      id="inspector-section"
      aria-label="Live Preview and Config JSON"
      className="flex min-h-[78vh] w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
    >
      {/* Tabs + Back to Workspace */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 pt-2">
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
              activeTab === "preview"
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Play className="h-3.5 w-3.5" />
            <span>Live Preview</span>
            {extractResult && extractResult.warnings.length > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-800">
                {extractResult.warnings.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("config")}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
              activeTab === "config"
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>Config JSON</span>
            {isConfigValid ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
            )}
          </button>
        </div>

        <a
          href="#workspace-top"
          className="mb-1.5 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <ArrowUp className="h-3 w-3" />
          <span>Back to Workspace</span>
        </a>
      </div>

      {activeTab === "preview" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Extraction Options Bar */}
          <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-slate-200 bg-slate-50/70 px-3.5 py-2 text-[11px]">
            <label className="flex items-center gap-1.5 font-medium text-slate-600">
              <span>Mode:</span>
              <select
                value={settings.valueMode}
                onChange={(e) =>
                  onChangeSettings({ ...settings, valueMode: e.target.value as ValueMode })
                }
                className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-800 focus:outline-none"
              >
                <option value="formatted">formatted</option>
                <option value="raw">raw</option>
              </select>
            </label>

            <label className="flex cursor-pointer items-center gap-1 text-slate-600">
              <input
                type="checkbox"
                checked={settings.trim}
                onChange={(e) => onChangeSettings({ ...settings, trim: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>trim</span>
            </label>

            <label className="flex cursor-pointer items-center gap-1 text-slate-600">
              <input
                type="checkbox"
                checked={settings.strict}
                onChange={(e) => onChangeSettings({ ...settings, strict: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>strict</span>
            </label>

            <label className="flex cursor-pointer items-center gap-1 text-slate-600">
              <input
                type="checkbox"
                checked={settings.skipHiddenRows}
                onChange={(e) =>
                  onChangeSettings({ ...settings, skipHiddenRows: e.target.checked })
                }
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>skipHidden</span>
            </label>
          </div>

          {!hasWorkbook ? (
            <div className="flex flex-1 items-center justify-center p-10 text-center">
              <div className="max-w-sm rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-8">
                <p className="text-xs font-semibold text-slate-700">No spreadsheet loaded</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Upload a sheet or click <strong>Try Sample Sheet</strong> in the workspace above
                  to see live extracted data here.
                </p>
              </div>
            </div>
          ) : (
            <ExtractedView
              result={extractResult}
              errorMessage={extractError}
              onFocusRuleByKey={onFocusRuleByKey}
            />
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Validation Status Banner */}
          <div
            className={`flex shrink-0 items-center justify-between border-b px-3.5 py-2 text-xs ${
              isConfigValid
                ? "border-emerald-200 bg-emerald-50/80 text-emerald-800"
                : "border-rose-200 bg-rose-50/80 text-rose-800"
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              {isConfigValid ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Valid MappingConfig (specVersion: 1)</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-rose-600" />
                  <span>{validationIssues.length} validation error(s)</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyConfig}
              className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 shadow-2xs ring-1 ring-slate-200 hover:bg-slate-50"
            >
              {copiedJson ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3 text-slate-400" />
              )}
              {copiedJson ? "Copied" : "Copy"}
            </button>
          </div>

          {!isConfigValid && validationIssues.length > 0 && (
            <div className="shrink-0 space-y-1 border-b border-rose-200 bg-rose-50/40 px-3.5 py-2 text-[11px] text-rose-700">
              {validationIssues.map((issue, idx) => (
                <div key={idx}>
                  <strong className="font-mono">
                    {issue.mappingKey ?? (issue.path.length > 0 ? issue.path.join(".") : "config")}
                  </strong>:{" "}
                  {issue.message}
                </div>
              ))}
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
              {formattedConfig}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
