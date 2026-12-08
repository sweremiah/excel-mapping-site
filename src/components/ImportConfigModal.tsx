"use client";

import React, { useRef, useState } from "react";
import { validateConfig, type MappingConfig, type ValidationIssue } from "excel-mapping";
import { AlertCircle, Upload, X } from "lucide-react";
import { Modal } from "./Modal";

interface ImportConfigModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onImport: (config: MappingConfig) => void;
}

export function ImportConfigModal({ isOpen, onClose, onImport }: ImportConfigModalProps) {
  const [rawJson, setRawJson] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [issues, setIssues] = useState<readonly ValidationIssue[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleClose = () => {
    setRawJson("");
    setParseError(null);
    setIssues([]);
    onClose();
  };

  const handleValidateAndImport = () => {
    setParseError(null);
    setIssues([]);

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Invalid JSON syntax.");
      return;
    }

    const result = validateConfig(parsed);
    if (!result.ok) {
      setIssues(result.errors);
      return;
    }

    onImport(result.value);
    handleClose();
  };

  const handleFileChange = async (file: File) => {
    try {
      const text = await file.text();
      setRawJson(text);
      setParseError(null);
      setIssues([]);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Failed to read file.");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} labelledBy="import-config-title" maxWidthClass="max-w-xl">
      <div className="rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h3 id="import-config-title" className="text-sm font-bold text-slate-900">
              Import Mapping Config JSON
            </h3>
            <p className="text-xs text-slate-500">
              Validated against <code className="font-mono">excel-mapping</code> specVersion 1.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">Paste JSON or load a file</span>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleFileChange(file);
                  e.target.value = "";
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Upload className="h-3.5 w-3.5" />
              Load .json file
            </button>
          </div>

          <textarea
            rows={10}
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            placeholder='{"specVersion": 1, "sheet": null, "mappings": [...]}'
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />

          {parseError && (
            <div className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {issues.length > 0 && (
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-md border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
              {issues.map((issue, idx) => (
                <div key={idx}>
                  <strong className="font-mono">
                    {issue.mappingKey ?? (issue.path.length > 0 ? issue.path.join(".") : "config")}
                  </strong>:{" "}
                  {issue.message}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleValidateAndImport}
            disabled={!rawJson.trim()}
            className="rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Validate & Import
          </button>
        </div>
      </div>
    </Modal>
  );
}
