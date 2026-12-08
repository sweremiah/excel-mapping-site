"use client";

import React, { useMemo } from "react";
import type { MappingConfig, ValidationIssue } from "excel-mapping";
import { AlertCircle, Check, CheckCircle2, Copy, Download, FileJson, X } from "lucide-react";
import { toast } from "sonner";
import { useClipboard } from "@/lib/useClipboard";
import { Modal } from "./Modal";

interface ConfigJsonModalProps {
  readonly isOpen: boolean;
  readonly config: MappingConfig;
  readonly isConfigValid: boolean;
  readonly validationIssues: readonly ValidationIssue[];
  readonly onExportJson: () => void;
  readonly onClose: () => void;
}

export function ConfigJsonModal({
  isOpen,
  config,
  isConfigValid,
  validationIssues,
  onExportJson,
  onClose,
}: ConfigJsonModalProps) {
  const { copied, copy } = useClipboard();

  const formattedConfig = useMemo(
    () => (isOpen ? JSON.stringify(config, null, 2) : ""),
    [isOpen, config],
  );

  const handleCopy = async () => {
    const ok = await copy(formattedConfig);
    if (ok) {
      toast.success("JSON copied to clipboard");
    } else {
      toast.error("Failed to copy JSON");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="config-json-modal-title"
      maxWidthClass="max-w-2xl"
    >
      <div className="flex max-h-[85vh] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileJson className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <div>
              <h3 id="config-json-modal-title" className="text-sm font-bold text-slate-900">
                Download JSON
              </h3>
              <p className="text-xs text-slate-500">
                Declarative <code className="font-mono">excel-mapping</code> configuration (spec v1)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Config JSON modal"
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Validation Status Banner */}
        <div
          className={`flex shrink-0 items-center justify-between border-b px-5 py-2.5 text-xs ${
            isConfigValid
              ? "border-emerald-200 bg-emerald-50/80 text-emerald-800"
              : "border-rose-200 bg-rose-50/80 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-1.5 font-medium">
            {isConfigValid ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Valid MappingConfig (specVersion: 1)</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                <span>{validationIssues.length} validation error(s)</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              )}
              <span>{copied ? "Copied" : "Copy JSON"}</span>
            </button>

            <button
              type="button"
              disabled={!isConfigValid}
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download JSON</span>
            </button>
          </div>
        </div>

        {!isConfigValid && validationIssues.length > 0 && (
          <div className="max-h-32 shrink-0 space-y-1 overflow-y-auto border-b border-rose-200 bg-rose-50/40 px-5 py-2.5 text-[11px] text-rose-700">
            {validationIssues.map((issue, idx) => (
              <div key={idx}>
                <strong className="font-mono">
                  {issue.mappingKey ?? (issue.path.length > 0 ? issue.path.join(".") : "config")}
                </strong>
                : {issue.message}
              </div>
            ))}
          </div>
        )}

        {/* JSON Code */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {formattedConfig}
          </pre>
        </div>
      </div>
    </Modal>
  );
}
