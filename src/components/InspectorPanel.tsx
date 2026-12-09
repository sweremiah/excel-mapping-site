"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ExtractResult, ValueMode } from "excel-mapping";
import { Check, Code2, Copy, SlidersHorizontal, Table2, X } from "lucide-react";
import { toast } from "sonner";
import { getRuleColor } from "@/lib/colors";
import { useClipboard } from "@/lib/useClipboard";
import { ExtractedView } from "./ExtractedView";

export interface ExtractionSettings {
  readonly valueMode: ValueMode;
  readonly trim: boolean;
  readonly strict: boolean;
  readonly skipHiddenRows: boolean;
}

interface InspectorPanelProps {
  readonly ruleIndex: number;
  readonly ruleKey: string;
  readonly extractResult: ExtractResult | null;
  readonly extractError: string | null;
  readonly settings: ExtractionSettings;
  readonly onChangeSettings: (next: ExtractionSettings) => void;
  readonly onFocusRuleByKey: (key: string) => void;
  readonly onClose: () => void;
}

export function InspectorPanel({
  ruleIndex,
  ruleKey,
  extractResult,
  extractError,
  settings,
  onChangeSettings,
  onFocusRuleByKey,
  onClose,
}: InspectorPanelProps) {
  const color = getRuleColor(ruleIndex);
  const [viewMode, setViewMode] = useState<"structured" | "json">("structured");
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsRef = useRef<HTMLDivElement | null>(null);
  const { copied, copy } = useClipboard();

  useEffect(() => {
    if (!optionsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (optionsRef.current && !optionsRef.current.contains(e.target as Node)) {
        setOptionsOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [optionsOpen]);

  // Filter live preview output to only the clicked Mapped Value
  const filteredResult = useMemo<ExtractResult | null>(() => {
    if (!extractResult) return null;
    const fields: Record<string, unknown> = {};
    if (Object.prototype.hasOwnProperty.call(extractResult.fields, ruleKey)) {
      fields[ruleKey] = extractResult.fields[ruleKey];
    }
    const warnings = extractResult.warnings.filter((w) => w.mappingKey === ruleKey);
    return {
      fields,
      warnings,
      meta: extractResult.meta,
    };
  }, [extractResult, ruleKey]);

  const extractedValue = filteredResult ? filteredResult.fields[ruleKey] : undefined;
  const summaryLabel = useMemo(() => {
    if (!filteredResult || !Object.prototype.hasOwnProperty.call(filteredResult.fields, ruleKey)) {
      return null;
    }
    if (Array.isArray(extractedValue)) {
      return `${extractedValue.length} ${extractedValue.length === 1 ? "row" : "rows"}`;
    }
    return "value";
  }, [filteredResult, ruleKey, extractedValue]);

  const hasNonDefaultSettings =
    settings.valueMode !== "formatted" ||
    !settings.trim ||
    settings.strict ||
    settings.skipHiddenRows;

  const handleCopyData = async () => {
    if (!filteredResult) return;
    const ok = await copy(JSON.stringify(filteredResult.fields, null, 2));
    if (ok) {
      toast.success(`Copied "${ruleKey}" preview JSON`);
    } else {
      toast.error("Failed to copy preview JSON");
    }
  };

  return (
    <section
      id="inspector-section"
      data-keep-selection="true"
      aria-label={`Live Preview for ${ruleKey}`}
      className="animate-tip-fade flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
    >
      {/* Single-Focus Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dotClass}`}
            aria-hidden="true"
          />
          <h2 className="truncate font-mono text-xs font-bold text-slate-900" title={ruleKey}>
            {ruleKey}
          </h2>
          {summaryLabel && (
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              {summaryLabel}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === "structured" ? "json" : "structured"))}
            aria-label={viewMode === "structured" ? "Switch to JSON view" : "Switch to table view"}
            title={viewMode === "structured" ? "View JSON" : "View Table"}
            className={`rounded-md p-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
              viewMode === "json"
                ? "bg-accent-50 text-accent-700"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            }`}
          >
            {viewMode === "structured" ? (
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            disabled={!filteredResult}
            onClick={() => void handleCopyData()}
            aria-label="Copy preview JSON"
            title={copied ? "Copied" : "Copy preview JSON"}
            className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {/* Compact Extraction Options Popover */}
          <div ref={optionsRef} className="relative">
            <button
              type="button"
              onClick={() => setOptionsOpen((open) => !open)}
              aria-expanded={optionsOpen}
              aria-label="Extraction options"
              title="Extraction options"
              className={`relative rounded-md p-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                optionsOpen || hasNonDefaultSettings
                  ? "bg-accent-50 text-accent-700"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              {hasNonDefaultSettings && (
                <span
                  className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-accent-600"
                  aria-hidden="true"
                />
              )}
            </button>

            {optionsOpen && (
              <div
                role="dialog"
                aria-label="Extraction options"
                className="absolute top-full right-0 z-30 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg"
              >
                <div className="space-y-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Value Mode
                    </span>
                    <select
                      value={settings.valueMode}
                      onChange={(e) =>
                        onChangeSettings({
                          ...settings,
                          valueMode: e.target.value as ValueMode,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-accent-500 focus:outline-none"
                    >
                      <option value="formatted">Formatted</option>
                      <option value="raw">Raw</option>
                    </select>
                  </label>

                  <div className="space-y-1.5 border-t border-slate-100 pt-2">
                    <label className="flex cursor-pointer items-center justify-between text-slate-700">
                      <span>Trim whitespace</span>
                      <input
                        type="checkbox"
                        checked={settings.trim}
                        onChange={(e) =>
                          onChangeSettings({ ...settings, trim: e.target.checked })
                        }
                        className="rounded border-slate-300 text-accent-600 accent-accent-600 focus:ring-accent-500"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between text-slate-700">
                      <span>Strict mode</span>
                      <input
                        type="checkbox"
                        checked={settings.strict}
                        onChange={(e) =>
                          onChangeSettings({ ...settings, strict: e.target.checked })
                        }
                        className="rounded border-slate-300 text-accent-600 accent-accent-600 focus:ring-accent-500"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between text-slate-700">
                      <span>Skip hidden rows</span>
                      <input
                        type="checkbox"
                        checked={settings.skipHiddenRows}
                        onChange={(e) =>
                          onChangeSettings({
                            ...settings,
                            skipHiddenRows: e.target.checked,
                          })
                        }
                        className="rounded border-slate-300 text-accent-600 accent-accent-600 focus:ring-accent-500"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Live Preview"
            title="Close"
            className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <ExtractedView
        result={filteredResult}
        errorMessage={extractError}
        viewMode={viewMode}
        onFocusRuleByKey={onFocusRuleByKey}
      />
    </section>
  );
}
