"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ExcelMappingError,
  extractFromGrid,
  InvalidConfigError,
  LimitExceededError,
  parseWorkbook,
  PrimaryKeyValidationError,
  StrictModeError,
  UnsupportedFileError,
  validateConfig,
  type ExtractResult,
  type MappingConfig,
  type ParsedWorkbook,
  type ValidationIssue,
  type ValueMode,
} from "excel-mapping";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  FlaskConical,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useClipboard } from "@/lib/useClipboard";
import type { ExtractionSettings } from "./InspectorPanel";

export interface TestEnvironmentPanelProps {
  readonly studioWorkbook: ParsedWorkbook | null;
  readonly studioFileName: string | null;
  readonly studioActiveSheet: string;
  readonly studioConfig: MappingConfig;
  readonly studioSettings: ExtractionSettings;
}

type FileSourceMode = "studio" | "custom";
type ConfigSourceMode = "studio" | "custom";

interface TestRunOutcome {
  readonly status: "success" | "warnings" | "primary_error" | "strict_error" | "error";
  readonly result: ExtractResult | null;
  readonly errorTitle: string | null;
  readonly errorMessage: string | null;
  readonly missingPrimaryColumns?: readonly {
    readonly key: string;
    readonly labels: readonly string[];
  }[];
  readonly strictWarnings?: readonly {
    readonly code: string;
    readonly mappingKey: string;
    readonly message: string;
  }[];
  readonly durationMs: number;
  readonly sheetName: string;
}

export function TestEnvironmentPanel({
  studioWorkbook,
  studioFileName,
  studioActiveSheet,
  studioConfig,
  studioSettings,
}: TestEnvironmentPanelProps) {
  const hasStudioWorkbook = studioWorkbook !== null;
  const hasStudioRules = studioConfig.mappings.length > 0;

  // File state
  const [fileSource, setFileSource] = useState<FileSourceMode>(
    hasStudioWorkbook ? "studio" : "custom",
  );
  const [customWorkbook, setCustomWorkbook] = useState<ParsedWorkbook | null>(null);
  const [customFileName, setCustomFileName] = useState<string | null>(null);
  const [fileParseError, setFileParseError] = useState<string | null>(null);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const sheetInputRef = useRef<HTMLInputElement | null>(null);

  // Config state
  const [configSource, setConfigSource] = useState<ConfigSourceMode>(
    hasStudioRules ? "studio" : "custom",
  );
  const [customConfigText, setCustomConfigText] = useState<string>(() =>
    hasStudioRules ? JSON.stringify(studioConfig, null, 2) : "",
  );
  const [debouncedConfigText, setDebouncedConfigText] = useState<string>(customConfigText);
  const configFileInputRef = useRef<HTMLInputElement | null>(null);

  // Options state (collapsible drawer, closed by default to keep UI clean)
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [selectedSheet, setSelectedSheet] = useState<string>(studioActiveSheet);
  const [selectedMappingKey, setSelectedMappingKey] = useState<string>("*");
  const [columnsFilterText, setColumnsFilterText] = useState<string>("");
  const [valueMode, setValueMode] = useState<ValueMode>(studioSettings.valueMode);
  const [trim, setTrim] = useState<boolean>(studioSettings.trim);
  const [skipHiddenRows, setSkipHiddenRows] = useState<boolean>(studioSettings.skipHiddenRows);
  const [strict, setStrict] = useState<boolean>(studioSettings.strict);

  // Output view state
  const [viewMode, setViewMode] = useState<"structured" | "json">("structured");
  const [includeMetaInJson, setIncludeMetaInJson] = useState(false);
  const [runOutcome, setRunOutcome] = useState<TestRunOutcome | null>(null);
  const { copied, copy } = useClipboard();

  // Debounce raw JSON text edits (250ms) for smooth auto-run
  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedConfigText(customConfigText);
    }, 250);
    return () => window.clearTimeout(id);
  }, [customConfigText]);

  // Active workbook & filename
  const activeWorkbook = fileSource === "studio" ? studioWorkbook : customWorkbook;
  const activeFileName = fileSource === "studio" ? studioFileName : customFileName;

  // Keep selectedSheet in sync when activeWorkbook changes
  useEffect(() => {
    if (!activeWorkbook || activeWorkbook.sheets.length === 0) {
      setSelectedSheet("");
      return;
    }
    if (!activeWorkbook.sheets.includes(selectedSheet)) {
      if (fileSource === "studio" && activeWorkbook.sheets.includes(studioActiveSheet)) {
        setSelectedSheet(studioActiveSheet);
      } else {
        setSelectedSheet(activeWorkbook.sheets[0]!);
      }
    }
  }, [activeWorkbook, fileSource, selectedSheet, studioActiveSheet]);

  // Parse & validate active MappingConfig
  const configValidation = useMemo<{
    readonly validConfig: MappingConfig | null;
    readonly parseError: string | null;
    readonly issues: readonly ValidationIssue[];
  }>(() => {
    if (configSource === "studio") {
      if (studioConfig.mappings.length === 0) {
        return {
          validConfig: null,
          parseError: "Current Studio config has no mappings yet.",
          issues: [],
        };
      }
      const res = validateConfig(studioConfig);
      return res.ok
        ? { validConfig: res.value, parseError: null, issues: [] }
        : { validConfig: null, parseError: null, issues: res.errors };
    }

    const trimmed = debouncedConfigText.trim();
    if (!trimmed) {
      return { validConfig: null, parseError: null, issues: [] };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      return {
        validConfig: null,
        parseError: `Invalid JSON syntax: ${err instanceof Error ? err.message : String(err)}`,
        issues: [],
      };
    }

    const res = validateConfig(parsed);
    return res.ok
      ? { validConfig: res.value, parseError: null, issues: [] }
      : { validConfig: null, parseError: null, issues: res.errors };
  }, [configSource, studioConfig, debouncedConfigText]);

  // Top-level mapping keys available for mappingKey filter (excludes connected children)
  const topLevelMappings = useMemo(() => {
    if (!configValidation.validConfig) return [];
    return configValidation.validConfig.mappings.filter(
      (m) => m.parentKey === undefined || m.parentKey === null,
    );
  }, [configValidation.validConfig]);

  // Reset selectedMappingKey if it no longer exists in validated config
  useEffect(() => {
    if (
      selectedMappingKey !== "*" &&
      !topLevelMappings.some((m) => m.key === selectedMappingKey)
    ) {
      setSelectedMappingKey("*");
      setColumnsFilterText("");
    }
  }, [selectedMappingKey, topLevelMappings]);

  const selectedRuleObj = useMemo(
    () =>
      selectedMappingKey === "*"
        ? null
        : topLevelMappings.find((m) => m.key === selectedMappingKey) ?? null,
    [selectedMappingKey, topLevelMappings],
  );

  const isColumnsFilterAllowed =
    selectedRuleObj !== null
      ? selectedRuleObj.occurrence === "continuous"
      : topLevelMappings.length > 0 && topLevelMappings.every((m) => m.occurrence === "continuous");

  const isReadyToRun = activeWorkbook !== null && configValidation.validConfig !== null;

  // Execute extraction
  const executeTest = useCallback(() => {
    if (!activeWorkbook || !configValidation.validConfig) {
      setRunOutcome(null);
      return;
    }

    const validConfig = configValidation.validConfig;
    const sheetToUse =
      selectedSheet && activeWorkbook.sheets.includes(selectedSheet)
        ? selectedSheet
        : typeof validConfig.sheet === "string" && activeWorkbook.sheets.includes(validConfig.sheet)
          ? validConfig.sheet
          : typeof validConfig.sheet === "number" && activeWorkbook.sheets[validConfig.sheet]
            ? activeWorkbook.sheets[validConfig.sheet]!
            : activeWorkbook.sheets[0]!;

    const parsedColumns = isColumnsFilterAllowed
      ? columnsFilterText
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c.length > 0)
      : [];

    const started = performance.now();
    try {
      const grid = activeWorkbook.grid(sheetToUse);
      const res = extractFromGrid(grid, validConfig, {
        sheetName: sheetToUse,
        valueMode,
        trim,
        skipHiddenRows,
        strict,
        mappingKey: selectedMappingKey === "*" ? undefined : selectedMappingKey,
        columns: parsedColumns.length > 0 ? parsedColumns : undefined,
      });
      const durationMs = Math.max(0.1, performance.now() - started);
      setRunOutcome({
        status: res.warnings.length > 0 ? "warnings" : "success",
        result: res,
        errorTitle: null,
        errorMessage: null,
        durationMs,
        sheetName: sheetToUse,
      });
    } catch (err) {
      const durationMs = Math.max(0.1, performance.now() - started);
      if (err instanceof PrimaryKeyValidationError) {
        setRunOutcome({
          status: "primary_error",
          result: null,
          errorTitle: `Primary Key Validation Failed (${err.mappingKey})`,
          errorMessage: err.message,
          missingPrimaryColumns: err.missingColumns,
          durationMs,
          sheetName: sheetToUse,
        });
      } else if (err instanceof StrictModeError) {
        setRunOutcome({
          status: "strict_error",
          result: null,
          errorTitle: `Strict Mode Failed (${err.warnings.length} warning${err.warnings.length === 1 ? "" : "s"})`,
          errorMessage: err.message,
          strictWarnings: err.warnings,
          durationMs,
          sheetName: sheetToUse,
        });
      } else if (
        err instanceof InvalidConfigError ||
        err instanceof LimitExceededError ||
        err instanceof ExcelMappingError
      ) {
        setRunOutcome({
          status: "error",
          result: null,
          errorTitle: err.name,
          errorMessage: err.message,
          durationMs,
          sheetName: sheetToUse,
        });
      } else {
        setRunOutcome({
          status: "error",
          result: null,
          errorTitle: "Extraction Error",
          errorMessage: err instanceof Error ? err.message : String(err),
          durationMs,
          sheetName: sheetToUse,
        });
      }
    }
  }, [
    activeWorkbook,
    configValidation.validConfig,
    selectedSheet,
    isColumnsFilterAllowed,
    columnsFilterText,
    valueMode,
    trim,
    skipHiddenRows,
    strict,
    selectedMappingKey,
  ]);

  // Auto-run whenever both required inputs (workbook + valid config) and options are ready
  useEffect(() => {
    if (isReadyToRun) {
      executeTest();
    } else {
      setRunOutcome(null);
    }
  }, [isReadyToRun, executeTest]);

  // Handle uploading a test Excel/CSV file
  const handleUploadTestSheet = useCallback(async (file: File) => {
    setFileParseError(null);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseWorkbook(new Uint8Array(buffer));
      setCustomWorkbook(parsed);
      setCustomFileName(file.name);
      setFileSource("custom");
      setSelectedSheet(parsed.sheets[0] ?? "");
      toast.success(`Loaded test file "${file.name}"`);
    } catch (err) {
      if (err instanceof LimitExceededError) {
        setFileParseError(
          `File exceeded ${err.limit} limit (${err.actual.toLocaleString()} > ${err.max.toLocaleString()}).`,
        );
      } else if (err instanceof UnsupportedFileError) {
        setFileParseError(`Unsupported or corrupted file: ${err.message}`);
      } else {
        setFileParseError(err instanceof Error ? err.message : "Failed to parse spreadsheet.");
      }
    }
  }, []);

  // Handle uploading a custom .mapping.json file
  const handleUploadConfigFile = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      setCustomConfigText(text);
      setDebouncedConfigText(text);
      setConfigSource("custom");
      toast.success(`Loaded config "${file.name}"`);
    } catch {
      toast.error("Could not read config JSON file");
    }
  }, []);

  const outputJsonText = useMemo(() => {
    if (!runOutcome?.result) return "";
    return JSON.stringify(
      includeMetaInJson ? runOutcome.result : runOutcome.result.fields,
      null,
      2,
    );
  }, [runOutcome, includeMetaInJson]);

  const handleCopyOutput = async () => {
    if (!outputJsonText) return;
    const ok = await copy(outputJsonText);
    if (ok) {
      toast.success("Extracted JSON copied to clipboard");
    } else {
      toast.error("Failed to copy JSON");
    }
  };

  const handleDownloadOutput = () => {
    if (!outputJsonText) return;
    const blob = new Blob([outputJsonText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const baseName = (activeFileName ?? "test-result").replace(/\.[^.]+$/, "");
    a.href = url;
    a.download = `${baseName}.extracted.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${baseName}.extracted.json`);
  };

  const missingInputs: string[] = [];
  if (!activeWorkbook) missingInputs.push("an Excel/CSV file");
  if (!configValidation.validConfig) missingInputs.push("a valid MappingConfig JSON");

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-300/80 bg-white shadow-xs">
      {/* Hidden file inputs */}
      <input
        ref={sheetInputRef}
        type="file"
        accept=".xlsx,.xls,.csv,.ods"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void handleUploadTestSheet(f);
            e.target.value = "";
          }
        }}
      />
      <input
        ref={configFileInputRef}
        type="file"
        accept=".json,.mapping.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void handleUploadConfigFile(f);
            e.target.value = "";
          }
        }}
      />

      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-600 ring-1 ring-accent-200">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
          </div>
          <h2 className="truncate text-sm font-bold text-slate-900">Test Environment</h2>
        </div>
      </div>

      {/* 2-Column Body */}
      <div className="grid min-h-0 flex-1 grid-cols-1 divide-y divide-slate-200 lg:grid-cols-[360px_1fr] lg:divide-x lg:divide-y-0">
        {/* LEFT PANE: File + Mapping Config + Options + Run */}
        <div className="flex min-h-0 flex-col bg-slate-50/40">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            {/* 1. Excel / CSV File Input */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-800 uppercase">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
                  <span>1. Excel / CSV File</span>
                </h3>
                {hasStudioWorkbook && fileSource === "custom" && (
                  <button
                    type="button"
                    onClick={() => {
                      setFileSource("studio");
                      setFileParseError(null);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-600 hover:text-accent-700"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Use Studio file
                  </button>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  if (!e.dataTransfer.types.includes("Files")) return;
                  e.preventDefault();
                  setIsDraggingSheet(true);
                }}
                onDragLeave={() => setIsDraggingSheet(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingSheet(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) void handleUploadTestSheet(f);
                }}
                className={`rounded-lg border-2 border-dashed p-3 transition ${
                  isDraggingSheet
                    ? "border-accent-500 bg-accent-50/70"
                    : activeWorkbook
                      ? "border-emerald-300/80 bg-emerald-50/30"
                      : "border-slate-300 bg-white hover:border-accent-400"
                }`}
              >
                {activeWorkbook && activeFileName ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                        <span
                          className="truncate font-mono text-xs font-semibold text-slate-900"
                          title={activeFileName}
                        >
                          {activeFileName}
                        </span>
                      </div>
                      <p className="mt-0.5 pl-5 text-[11px] text-slate-500">
                        {fileSource === "studio" ? "Using Studio workbook" : "Custom test file"} ·{" "}
                        {activeWorkbook.sheets.length}{" "}
                        {activeWorkbook.sheets.length === 1 ? "sheet" : "sheets"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => sheetInputRef.current?.click()}
                      className="shrink-0 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs transition hover:border-accent-300 hover:bg-accent-50 hover:text-accent-800"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => sheetInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-1.5 py-2 text-center"
                  >
                    <Upload className="h-5 w-5 text-slate-400" aria-hidden="true" />
                    <span className="text-xs font-semibold text-slate-700">
                      Drop Excel / CSV or click to browse
                    </span>
                    <span className="text-[11px] text-slate-500">.xlsx, .xls, .ods, .csv</span>
                  </button>
                )}
              </div>

              {fileParseError && (
                <div className="flex items-start gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] text-rose-800">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                  <span>{fileParseError}</span>
                </div>
              )}
            </section>

            {/* 2. Mapping Config Input */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-800 uppercase">
                  <FileJson className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
                  <span>2. Mapping Config</span>
                </h3>
                {configValidation.validConfig ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Valid ({configValidation.validConfig.mappings.length})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
                    Required
                  </span>
                )}
              </div>

              {/* Source switcher */}
              <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setConfigSource("studio")}
                  className={`rounded py-1 text-[11px] transition ${
                    configSource === "studio"
                      ? "bg-white font-semibold text-accent-700 shadow-2xs ring-1 ring-accent-200"
                      : "font-medium text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Studio Config ({studioConfig.mappings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfigSource("custom")}
                  className={`rounded py-1 text-[11px] transition ${
                    configSource === "custom"
                      ? "bg-white font-semibold text-accent-700 shadow-2xs ring-1 ring-accent-200"
                      : "font-medium text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Custom JSON
                </button>
              </div>

              {configSource === "studio" ? (
                <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                  {studioConfig.mappings.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-slate-600">
                        Live-synced with your Studio mappings:
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {studioConfig.mappings.map((m) => (
                          <span
                            key={m.key}
                            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700"
                          >
                            {m.key}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomConfigText(JSON.stringify(studioConfig, null, 2));
                          setDebouncedConfigText(JSON.stringify(studioConfig, null, 2));
                          setConfigSource("custom");
                        }}
                        className="mt-1 text-[11px] font-medium text-accent-600 hover:underline"
                      >
                        Copy into Custom JSON to edit →
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      No rules in Studio yet. Switch to <strong>Custom JSON</strong> to paste or
                      upload your own <code className="font-mono">.mapping.json</code>.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">
                      Paste JSON or upload a file
                    </span>
                    <button
                      type="button"
                      onClick={() => configFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Upload className="h-3 w-3 text-accent-600" aria-hidden="true" />
                      Upload .json
                    </button>
                  </div>
                  <textarea
                    value={customConfigText}
                    onChange={(e) => setCustomConfigText(e.target.value)}
                    rows={10}
                    spellCheck={false}
                    placeholder={'{\n  "specVersion": 1,\n  "mappings": [...]\n}'}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                  />
                </div>
              )}

              {/* Config validation errors */}
              {(configValidation.parseError || configValidation.issues.length > 0) && (
                <div className="max-h-28 space-y-1 overflow-y-auto rounded-md border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] text-rose-800">
                  {configValidation.parseError && <p>{configValidation.parseError}</p>}
                  {configValidation.issues.map((issue, idx) => (
                    <p key={idx}>
                      <strong className="font-mono">
                        {issue.mappingKey ?? (issue.path.join(".") || "config")}
                      </strong>
                      : {issue.message}
                    </p>
                  ))}
                </div>
              )}
            </section>

            {/* 3. Collapsible Runtime Options */}
            <section className="rounded-lg border border-slate-200 bg-white">
              <button
                type="button"
                onClick={() => setOptionsOpen((open) => !open)}
                className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  <span>Runtime Options</span>
                </span>
                {optionsOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>

              {optionsOpen && (
                <div className="space-y-2.5 border-t border-slate-100 p-3 text-xs">
                  {activeWorkbook && activeWorkbook.sheets.length > 0 && (
                    <div>
                      <label
                        htmlFor="test-sheet-select"
                        className="mb-1 block text-[11px] font-semibold text-slate-600"
                      >
                        Sheet
                      </label>
                      <select
                        id="test-sheet-select"
                        value={selectedSheet}
                        onChange={(e) => setSelectedSheet(e.target.value)}
                        className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:border-accent-500 focus:outline-none"
                      >
                        {activeWorkbook.sheets.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {topLevelMappings.length > 0 && (
                    <div>
                      <label
                        htmlFor="test-mapping-key-select"
                        className="mb-1 block text-[11px] font-semibold text-slate-600"
                      >
                        Mapping Filter (<code>mappingKey</code>)
                      </label>
                      <select
                        id="test-mapping-key-select"
                        value={selectedMappingKey}
                        onChange={(e) => setSelectedMappingKey(e.target.value)}
                        className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-800 focus:border-accent-500 focus:outline-none"
                      >
                        <option value="*">All mappings (*)</option>
                        {topLevelMappings.map((m) => (
                          <option key={m.key} value={m.key}>
                            {m.key} ({m.occurrence})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="test-columns-filter"
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Columns Filter (comma-separated)
                    </label>
                    <input
                      id="test-columns-filter"
                      type="text"
                      disabled={!isColumnsFilterAllowed}
                      value={columnsFilterText}
                      onChange={(e) => setColumnsFilterText(e.target.value)}
                      placeholder={
                        isColumnsFilterAllowed
                          ? "e.g. item_code, amount"
                          : "Only available for continuous mappings"
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-800 focus:border-accent-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="test-value-mode"
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Value Mode
                    </label>
                    <select
                      id="test-value-mode"
                      value={valueMode}
                      onChange={(e) => setValueMode(e.target.value as ValueMode)}
                      className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:border-accent-500 focus:outline-none"
                    >
                      <option value="formatted">Formatted</option>
                      <option value="raw">Raw</option>
                    </select>
                  </div>

                  <div className="space-y-1.5 border-t border-slate-100 pt-2">
                    <label className="flex cursor-pointer items-center justify-between text-slate-700">
                      <span>Trim &amp; collapse whitespace</span>
                      <input
                        type="checkbox"
                        checked={trim}
                        onChange={(e) => setTrim(e.target.checked)}
                        className="rounded border-slate-300 text-accent-600 accent-accent-600"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between text-slate-700">
                      <span>Skip hidden rows</span>
                      <input
                        type="checkbox"
                        checked={skipHiddenRows}
                        onChange={(e) => setSkipHiddenRows(e.target.checked)}
                        className="rounded border-slate-300 text-accent-600 accent-accent-600"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between text-slate-700">
                      <span>Strict mode</span>
                      <input
                        type="checkbox"
                        checked={strict}
                        onChange={(e) => setStrict(e.target.checked)}
                        className="rounded border-slate-300 text-accent-600 accent-accent-600"
                      />
                    </label>
                  </div>
                </div>
              )}
            </section>

            {/* Run Test Action */}
            <div>
              <button
                type="button"
                disabled={!isReadyToRun}
                onClick={executeTest}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isReadyToRun ? "Re-run Test" : "Run Test"}</span>
              </button>
              {!isReadyToRun && (
                <p className="mt-1.5 text-center text-[11px] text-slate-500">
                  Provide {missingInputs.join(" and ")} to auto-run.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Extracted Result & Diagnostics */}
        <div className="flex min-h-0 flex-col bg-white">
          {/* Result Header Bar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-wide text-slate-800 uppercase">
                Result
              </span>
              {runOutcome && (
                <>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${
                      runOutcome.status === "success"
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : runOutcome.status === "warnings"
                          ? "bg-amber-50 text-amber-800 ring-amber-200"
                          : "bg-rose-50 text-rose-700 ring-rose-200"
                    }`}
                  >
                    {runOutcome.status === "success"
                      ? "Passed"
                      : runOutcome.status === "warnings"
                        ? `Passed (${runOutcome.result?.warnings.length ?? 0} warnings)`
                        : runOutcome.status === "primary_error"
                          ? "Primary Key Failed"
                          : runOutcome.status === "strict_error"
                            ? "Strict Mode Failed"
                            : "Error"}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {runOutcome.durationMs.toFixed(1)}ms · Sheet: {runOutcome.sheetName}
                    {runOutcome.result ? ` · ${runOutcome.result.meta.rowsRead} rows read` : ""}
                  </span>
                </>
              )}
            </div>

            {runOutcome?.result && (
              <div className="flex items-center gap-1.5">
                <div className="flex rounded-md border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("structured")}
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition ${
                      viewMode === "structured"
                        ? "bg-accent-50 text-accent-700"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Table2 className="h-3 w-3" aria-hidden="true" />
                    Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("json")}
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition ${
                      viewMode === "json"
                        ? "bg-accent-50 text-accent-700"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Code2 className="h-3 w-3" aria-hidden="true" />
                    JSON
                  </button>
                </div>

                {viewMode === "json" && (
                  <label className="hidden cursor-pointer items-center gap-1 text-[11px] text-slate-600 sm:inline-flex">
                    <input
                      type="checkbox"
                      checked={includeMetaInJson}
                      onChange={(e) => setIncludeMetaInJson(e.target.checked)}
                      className="rounded border-slate-300 text-accent-600 accent-accent-600"
                    />
                    Meta
                  </label>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyOutput()}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  )}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadOutput}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  <span>Export</span>
                </button>
              </div>
            )}
          </div>

          {/* Result Body */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {!runOutcome ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-8 text-center">
                <FlaskConical className="mb-2.5 h-8 w-8 text-slate-300" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-700">Ready to test your extraction</p>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Add {missingInputs.join(" and ")} on the left. Extraction will run automatically
                  as soon as both are ready.
                </p>
              </div>
            ) : runOutcome.errorMessage ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-xs text-rose-900">
                  <div className="flex items-center gap-2 font-bold text-rose-950">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                    <span>{runOutcome.errorTitle ?? "Extraction Failed"}</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-rose-800">{runOutcome.errorMessage}</p>

                  {runOutcome.missingPrimaryColumns &&
                    runOutcome.missingPrimaryColumns.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-t border-rose-200/80 pt-3">
                        <p className="text-[11px] font-semibold text-rose-900">
                          Missing required primary headers:
                        </p>
                        <ul className="space-y-1">
                          {runOutcome.missingPrimaryColumns.map((col) => (
                            <li
                              key={col.key}
                              className="flex flex-wrap items-center gap-1.5 rounded bg-white/80 px-2.5 py-1 font-mono text-[11px] text-rose-900 ring-1 ring-rose-200"
                            >
                              <span className="font-bold">{col.key}</span>
                              <span className="text-rose-500">expected:</span>
                              <span>{col.labels.join(" | ")}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {runOutcome.strictWarnings && runOutcome.strictWarnings.length > 0 && (
                    <ul className="mt-3 space-y-1 border-t border-rose-200/80 pt-3">
                      {runOutcome.strictWarnings.map((w, i) => (
                        <li key={i} className="font-mono text-[11px] text-rose-800">
                          [{w.code}] {w.mappingKey}: {w.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : runOutcome.result ? (
              <div className="space-y-4">
                {/* Warnings Strip */}
                {runOutcome.result.warnings.length > 0 && (
                  <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
                    <p className="font-semibold text-amber-950">
                      Warnings ({runOutcome.result.warnings.length})
                    </p>
                    {runOutcome.result.warnings.map((w, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-[11px]">
                        <span className="shrink-0 rounded bg-amber-200/70 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-amber-950">
                          {w.code}
                        </span>
                        <span>{w.message}</span>
                      </div>
                    ))}
                  </div>
                )}

                {viewMode === "json" ? (
                  <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                    {outputJsonText}
                  </pre>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(runOutcome.result.fields).map(([key, value]) => {
                      if (!Array.isArray(value)) {
                        return (
                          <div
                            key={key}
                            className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5"
                          >
                            <span className="font-mono text-xs font-semibold text-slate-700">
                              {key}
                            </span>
                            <span className="font-mono text-xs text-slate-900 select-text">
                              {value === null || value === undefined || value === "" ? (
                                <span className="italic text-slate-400">empty</span>
                              ) : (
                                String(value)
                              )}
                            </span>
                          </div>
                        );
                      }

                      const records = value as Record<string, unknown>[];
                      const cols: string[] = [];
                      const seen = new Set<string>();
                      for (const rec of records) {
                        if (rec && typeof rec === "object") {
                          for (const c of Object.keys(rec)) {
                            if (!seen.has(c)) {
                              seen.add(c);
                              cols.push(c);
                            }
                          }
                        }
                      }

                      return (
                        <div
                          key={key}
                          className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                        >
                          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2">
                            <span className="font-mono text-xs font-bold text-slate-900">
                              {key}
                            </span>
                            <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200 tabular-nums">
                              {records.length} {records.length === 1 ? "row" : "rows"}
                            </span>
                          </div>
                          {records.length === 0 ? (
                            <p className="p-4 text-center text-xs italic text-slate-400">
                              No rows matched.
                            </p>
                          ) : (
                            <div className="max-h-72 overflow-auto">
                              <table className="w-full border-collapse text-left text-[11px]">
                                <thead className="sticky top-0 z-10 bg-slate-50">
                                  <tr className="border-b border-slate-200 text-slate-600">
                                    <th className="w-9 px-2.5 py-2 text-right font-mono text-[10px] font-semibold text-slate-400">
                                      #
                                    </th>
                                    {cols.map((col) => (
                                      <th
                                        key={col}
                                        className="px-3 py-2 font-mono text-[10px] font-semibold whitespace-nowrap text-slate-700"
                                      >
                                        {col}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {records.map((row, rIdx) => (
                                    <tr key={rIdx} className="hover:bg-slate-50/80">
                                      <td className="px-2.5 py-1.5 text-right font-mono text-[10px] text-slate-400 tabular-nums">
                                        {rIdx + 1}
                                      </td>
                                      {cols.map((col) => {
                                        const cellVal =
                                          row && typeof row === "object" ? row[col] : undefined;
                                        return (
                                          <td
                                            key={col}
                                            className="max-w-[220px] truncate px-3 py-1.5 font-mono text-slate-800 tabular-nums"
                                            title={String(cellVal ?? "")}
                                          >
                                            {cellVal === null ||
                                            cellVal === undefined ||
                                            cellVal === "" ? (
                                              <span className="italic text-slate-300">—</span>
                                            ) : (
                                              String(cellVal)
                                            )}
                                          </td>
                                        );
                                      })}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
