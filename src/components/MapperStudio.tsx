"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  extractFromGrid,
  formatA1Ref,
  LimitExceededError,
  normalizeRange,
  parseCellAddress,
  parseWorkbook,
  resolveRanges,
  StrictModeError,
  UnsupportedFileError,
  validateConfig,
  type CellAddress,
  type CellRange,
  type ExtractResult,
  type MappingConfig,
  type MappingRule,
  type ParsedWorkbook,
  type ValidationIssue,
} from "excel-mapping";
import { AlertCircle, Upload, X } from "lucide-react";
import { getRuleColor } from "@/lib/colors";
import {
  applySelectionToRule,
  buildRuleFromSelection,
  makeUniqueKey,
  moveRuleHeader,
  snapSelectionToHeader,
} from "@/lib/ruleHelpers";
import { createSampleWorkbooks } from "@/lib/samples";
import { useClipboard } from "@/lib/useClipboard";
import { useRulesHistory } from "@/lib/useRulesHistory";
import { EmptyWorkbookState } from "./EmptyWorkbookState";
import { ImportConfigModal } from "./ImportConfigModal";
import { InspectorPanel, type ExtractionSettings } from "./InspectorPanel";
import { RulesSidebar } from "./RulesSidebar";
import { SpreadsheetGrid, type RuleOverlay } from "./SpreadsheetGrid";
import { TopBar } from "./TopBar";

export function MapperStudio() {
  const samples = useMemo(() => createSampleWorkbooks(), []);

  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [activeSheet, setActiveSheet] = useState<string>("");
  const [sheetSelectorMode, setSheetSelectorMode] = useState<"name" | "index" | "default">(
    "name",
  );
  const [sheetOverride, setSheetOverride] = useState<string | number | null>(null);

  const {
    rules,
    selectedRuleIndex,
    canUndo,
    canRedo,
    commit: commitRulesChange,
    replaceAll: replaceAllRules,
    selectRule: setSelectedRuleIndex,
    undo: handleUndo,
    redo: handleRedo,
  } = useRulesHistory([], null);

  const [hoveredRuleIndex, setHoveredRuleIndex] = useState<number | null>(null);
  const [pendingSelection, setPendingSelection] = useState<{
    anchor: CellAddress;
    focus: CellAddress;
  } | null>(null);
  const [mappingSidebarOpen, setMappingSidebarOpen] = useState(true);
  const { copied: copiedConfig, copy: copyToClipboard } = useClipboard();

  const [settings, setSettings] = useState<ExtractionSettings>({
    valueMode: "formatted",
    trim: true,
    strict: false,
    skipHiddenRows: false,
  });

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const applySheetSelector = useCallback(
    (selector: string | number | null | undefined, availableSheets: readonly string[]) => {
      if (selector === null || selector === undefined) {
        setSheetSelectorMode("default");
        setSheetOverride(null);
      } else if (typeof selector === "number") {
        setSheetSelectorMode("index");
        const target = availableSheets[selector];
        if (target !== undefined) {
          setActiveSheet(target);
          setSheetOverride(null);
        } else {
          setSheetOverride(selector);
        }
      } else {
        setSheetSelectorMode("name");
        if (availableSheets.includes(selector)) {
          setActiveSheet(selector);
          setSheetOverride(null);
        } else {
          setSheetOverride(selector);
        }
      }
    },
    [],
  );

  // Keyboard shortcuts: Escape deselects rule, Ctrl/Cmd+Z undoes, Ctrl+Y / Cmd+Shift+Z redoes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (importModalOpen) return;

      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT");

      if (e.key === "Escape" && !isEditingInput) {
        setSelectedRuleIndex(null);
        setPendingSelection(null);
        return;
      }

      if (!isEditingInput && (e.ctrlKey || e.metaKey)) {
        const lower = e.key.toLowerCase();
        if (lower === "z" && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
        } else if ((lower === "z" && e.shiftKey) || lower === "y") {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleUndo, handleRedo, setSelectedRuleIndex, importModalOpen]);

  // Active Grid from workbook (null until a sheet is uploaded or a sample is selected)
  const grid = useMemo(() => {
    if (!workbook || workbook.sheets.length === 0) return null;
    const target = workbook.sheets.includes(activeSheet) ? activeSheet : workbook.sheets[0]!;
    return workbook.grid(target);
  }, [workbook, activeSheet]);

  // Build declarative MappingConfig
  const config: MappingConfig = useMemo(() => {
    const sheets = workbook?.sheets ?? [];
    const sheetIndex = sheets.indexOf(activeSheet);
    let sheet: string | number | null = activeSheet || null;
    if (sheetOverride !== null) {
      sheet = sheetOverride;
    } else if (!workbook || sheetSelectorMode === "default") {
      sheet = null;
    } else if (sheetSelectorMode === "index") {
      sheet = sheetIndex >= 0 ? sheetIndex : 0;
    }
    return {
      specVersion: 1,
      sheet,
      mappings: rules,
    };
  }, [workbook, activeSheet, sheetSelectorMode, sheetOverride, rules]);

  // Validate config with excel-mapping
  const validation = useMemo(() => validateConfig(config), [config]);

  // Group validation issues by rule index
  const issuesByRuleIndex = useMemo(() => {
    const map = new Map<number, ValidationIssue[]>();
    if (validation.ok) return map;
    for (const issue of validation.errors) {
      if (issue.path[0] === "mappings" && typeof issue.path[1] === "number") {
        const idx = issue.path[1];
        const list = map.get(idx) ?? [];
        list.push(issue);
        map.set(idx, list);
      }
    }
    return map;
  }, [validation]);

  // Resolve visual overlays via excel-mapping's resolveRanges
  const overlays: RuleOverlay[] = useMemo(() => {
    if (!grid) return [];
    const list: RuleOverlay[] = [];
    rules.forEach((rule, idx) => {
      if (issuesByRuleIndex.has(idx)) return;
      try {
        const resolved = resolveRanges(grid, rule, {
          trim: settings.trim,
          skipHiddenRows: settings.skipHiddenRows,
        });
        list.push({
          ruleIndex: idx,
          key: rule.key,
          color: getRuleColor(idx),
          resolved,
        });
      } catch {
        // Skip mid-edit rules that cannot resolve yet
      }
    });
    return list;
  }, [grid, rules, issuesByRuleIndex, settings.trim, settings.skipHiddenRows]);

  // Formatted A1 label for passive grid selection (surfaced in RulesSidebar sticky footer)
  const pendingSelectionLabel = useMemo(() => {
    if (!pendingSelection) return null;
    const snapped = snapSelectionToHeader(pendingSelection.anchor, pendingSelection.focus);
    return snapped.axis === "single"
      ? formatA1Ref(snapped.start)
      : `${formatA1Ref(snapped.start)}:${formatA1Ref(snapped.end)}`;
  }, [pendingSelection]);

  // Active selected rule's header bounding range (for drag-to-move on the grid)
  const selectedRuleHeaderRange: CellRange | null = useMemo(() => {
    if (selectedRuleIndex === null || selectedRuleIndex >= rules.length) return null;
    const rule = rules[selectedRuleIndex];
    if (!rule || rule.header === null) return null;
    const start = parseCellAddress(rule.header.start);
    const end = parseCellAddress(rule.header.end);
    if (!start || !end) return null;
    return normalizeRange({ start, end });
  }, [rules, selectedRuleIndex]);

  // Run live extraction via excel-mapping's extractFromGrid
  const { extractResult, extractError } = useMemo<{
    extractResult: ExtractResult | null;
    extractError: string | null;
  }>(() => {
    if (!grid) {
      return { extractResult: null, extractError: null };
    }
    if (!validation.ok) {
      return {
        extractResult: null,
        extractError: `Config has ${validation.errors.length} validation error(s). Fix them in the Rules sidebar to preview output.`,
      };
    }
    try {
      const res = extractFromGrid(grid, validation.value, {
        sheetName: activeSheet,
        valueMode: settings.valueMode,
        trim: settings.trim,
        strict: settings.strict,
        skipHiddenRows: settings.skipHiddenRows,
      });
      return { extractResult: res, extractError: null };
    } catch (err) {
      if (err instanceof StrictModeError) {
        return {
          extractResult: null,
          extractError: `Strict mode failed with ${err.warnings.length} warning(s): ${err.warnings
            .map((w) => `[${w.code}] ${w.message}`)
            .join("; ")}`,
        };
      }
      return {
        extractResult: null,
        extractError: err instanceof Error ? err.message : "Extraction failed.",
      };
    }
  }, [grid, validation, activeSheet, settings]);

  // File upload handler
  const handleUploadFile = useCallback(
    async (file: File) => {
      setUploadError(null);
      try {
        const buffer = await file.arrayBuffer();
        const parsed = parseWorkbook(new Uint8Array(buffer));
        setWorkbook(parsed);
        setFileName(file.name);
        if (typeof sheetOverride === "string" && parsed.sheets.includes(sheetOverride)) {
          setActiveSheet(sheetOverride);
          setSheetOverride(null);
        } else if (typeof sheetOverride === "number" && parsed.sheets[sheetOverride] !== undefined) {
          setActiveSheet(parsed.sheets[sheetOverride]!);
          setSheetOverride(null);
        } else {
          setActiveSheet(parsed.sheets[0]!);
        }
      } catch (err) {
        if (err instanceof LimitExceededError) {
          setUploadError(
            `File exceeded ${err.limit} limit (${err.actual.toLocaleString()} > ${err.max.toLocaleString()}).`,
          );
        } else if (err instanceof UnsupportedFileError) {
          setUploadError(`Unsupported or corrupted spreadsheet: ${err.message}`);
        } else {
          setUploadError(err instanceof Error ? err.message : "Could not parse spreadsheet.");
        }
      }
    },
    [sheetOverride],
  );

  // Load a built-in sample
  const handleSelectSample = useCallback(
    (sampleId: string) => {
      const found = samples.find((s) => s.id === sampleId);
      if (!found) return;
      setUploadError(null);
      setWorkbook(found.workbook);
      setFileName(found.fileName);
      setActiveSheet(found.workbook.sheets[0]!);
      setSheetSelectorMode("name");
      setSheetOverride(null);
      setPendingSelection(null);
      replaceAllRules(
        [...found.starterConfig.mappings],
        found.starterConfig.mappings.length > 0 ? 0 : null,
      );
    },
    [samples, replaceAllRules],
  );

  // Grid click/drag handler: updates selected rule when one is active (unless it uses Top/Bottom search); otherwise selects cells passively
  const handleSelectRange = useCallback(
    (anchor: CellAddress, focus: CellAddress) => {
      if (!grid) return;
      if (selectedRuleIndex !== null && selectedRuleIndex < rules.length) {
        const activeRule = rules[selectedRuleIndex];
        const isSearchMode =
          activeRule !== undefined &&
          activeRule.occurrence === "single" &&
          (activeRule.rangeType === "top" || activeRule.rangeType === "bottom");

        if (!isSearchMode) {
          const nextRules = rules.map((r, idx) =>
            idx === selectedRuleIndex ? applySelectionToRule(r, grid, anchor, focus) : r,
          );
          commitRulesChange(nextRules, selectedRuleIndex);
          setPendingSelection(null);
          return;
        }
      }

      setPendingSelection({ anchor, focus });
    },
    [grid, selectedRuleIndex, rules, commitRulesChange],
  );

  const handleCreateRuleFromPending = useCallback(() => {
    if (!grid || !pendingSelection) return;
    const existingKeys = rules.map((r) => r.key);
    const newRule = buildRuleFromSelection(
      grid,
      pendingSelection.anchor,
      pendingSelection.focus,
      existingKeys,
    );
    commitRulesChange([...rules, newRule], rules.length);
    setPendingSelection(null);
  }, [grid, pendingSelection, rules, commitRulesChange]);

  const handleMoveSelectedHeader = useCallback(
    (deltaRow: number, deltaCol: number) => {
      if (!grid || selectedRuleIndex === null || selectedRuleIndex >= rules.length) return;
      const nextRules = rules.map((r, idx) =>
        idx === selectedRuleIndex ? moveRuleHeader(r, grid, deltaRow, deltaCol) : r,
      );
      commitRulesChange(nextRules, selectedRuleIndex);
    },
    [grid, selectedRuleIndex, rules, commitRulesChange],
  );

  // Rule CRUD actions
  const handleAddRule = useCallback(() => {
    if (!grid) return;
    const existingKeys = rules.map((r) => r.key);
    const newRule = pendingSelection
      ? buildRuleFromSelection(grid, pendingSelection.anchor, pendingSelection.focus, existingKeys)
      : {
          key: makeUniqueKey("new_field", existingKeys),
          direction: "right" as const,
          occurrence: "single" as const,
          header: { start: "A1", end: "A1" },
          rangeType: null,
          rangeValue: null,
          expectedHeaderText: null,
        };
    commitRulesChange([...rules, newRule], rules.length);
    setPendingSelection(null);
  }, [grid, pendingSelection, rules, commitRulesChange]);

  const handleDuplicateRule = useCallback(
    (index: number) => {
      const target = rules[index];
      if (!target) return;
      const copy: MappingRule = {
        ...target,
        key: makeUniqueKey(target.key, rules.map((r) => r.key)),
        header: target.header ? { ...target.header } : null,
        columns: target.columns
          ? target.columns.map((c) => ({ key: c.key, labels: [...c.labels] }))
          : target.columns,
        expectedHeaderText: target.expectedHeaderText ? [...target.expectedHeaderText] : null,
      };
      commitRulesChange([...rules, copy], rules.length);
    },
    [rules, commitRulesChange],
  );

  const handleDeleteRule = useCallback(
    (index: number) => {
      const nextRules = rules.filter((_, idx) => idx !== index);
      let nextSelected = selectedRuleIndex;
      if (selectedRuleIndex !== null) {
        if (selectedRuleIndex === index) {
          nextSelected = rules.length > 1 ? Math.max(0, index - 1) : null;
        } else if (selectedRuleIndex > index) {
          nextSelected = selectedRuleIndex - 1;
        }
      }
      commitRulesChange(nextRules, nextSelected);
    },
    [rules, selectedRuleIndex, commitRulesChange],
  );

  const handleUpdateRule = useCallback(
    (index: number, next: MappingRule) => {
      const nextRules = rules.map((r, idx) => (idx === index ? next : r));
      commitRulesChange(nextRules, selectedRuleIndex, `rule-edit-${index}`);
    },
    [rules, selectedRuleIndex, commitRulesChange],
  );

  const handleFocusRuleByKey = useCallback(
    (key: string) => {
      const idx = rules.findIndex((r) => r.key === key);
      if (idx >= 0) {
        setSelectedRuleIndex(idx);
      }
    },
    [rules],
  );

  // Import / Export / Drafts
  const handleImportConfig = useCallback(
    (imported: MappingConfig) => {
      applySheetSelector(imported.sheet, workbook?.sheets ?? []);
      setPendingSelection(null);
      commitRulesChange([...imported.mappings], imported.mappings.length > 0 ? 0 : null);
    },
    [applySheetSelector, workbook, commitRulesChange],
  );

  const handleCopyConfig = useCallback(() => {
    void copyToClipboard(JSON.stringify(config, null, 2));
  }, [config, copyToClipboard]);

  const handleDownloadConfig = useCallback(() => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const baseName = (fileName ?? "excel-mapping").replace(/\.[^.]+$/, "");
    a.href = url;
    a.download = `${baseName}.mapping.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [config, fileName]);

  const handleResetRules = useCallback(() => {
    setSheetOverride(null);
    setPendingSelection(null);
    commitRulesChange([], null);
  }, [commitRulesChange]);

  // Drag-and-drop workbook upload across the viewport
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDraggingFile(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        void handleUploadFile(file);
      }
    },
    [handleUploadFile],
  );

  return (
    <div
      id="workspace-top"
      className="relative flex min-h-screen w-full flex-col bg-slate-100 text-slate-900"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        if (!isDraggingFile) setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDraggingFile(false);
      }}
      onDrop={handleDrop}
    >
      <TopBar
        fileName={fileName}
        sheets={workbook?.sheets ?? []}
        activeSheet={activeSheet}
        sheetSelectorMode={sheetSelectorMode}
        isConfigValid={validation.ok}
        hasRules={rules.length > 0}
        copiedConfig={copiedConfig}
        onUploadFile={(f) => void handleUploadFile(f)}
        onSelectSheet={(name) => {
          setActiveSheet(name);
          setSheetOverride(null);
        }}
        onChangeSheetSelectorMode={(mode) => {
          setSheetSelectorMode(mode);
          setSheetOverride(null);
        }}
        onOpenImportModal={() => setImportModalOpen(true)}
        onCopyConfig={handleCopyConfig}
        onDownloadConfig={handleDownloadConfig}
        onResetRules={handleResetRules}
      />

      {uploadError && (
        <div className="flex shrink-0 items-center justify-between border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="rounded p-0.5 text-rose-500 hover:bg-rose-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {workbook !== null && sheetOverride !== null && (
        <div className="flex shrink-0 items-center justify-between border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              Config targets sheet{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono font-semibold">
                {typeof sheetOverride === "number" ? `#${sheetOverride}` : sheetOverride}
              </code>
              , which is not in <span className="font-mono">{fileName}</span>. Previewing{" "}
              <strong className="font-mono">{activeSheet}</strong> while preserving the target in
              exported JSON.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSheetOverride(null)}
            className="shrink-0 rounded border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-medium text-amber-900 hover:bg-amber-100"
          >
            Bind to &ldquo;{activeSheet}&rdquo;
          </button>
        </div>
      )}

      {/* Page 1: Separated Left (Mapping) & Right (Excel) Workspace */}
      <main className="flex flex-col gap-6 p-4">
        <div className="flex h-[calc(100vh-84px)] min-h-[560px] gap-4">
          {/* Left Side: Mapping Section */}
          {mappingSidebarOpen && (
            <RulesSidebar
              rules={rules}
              grid={grid}
              selectedRuleIndex={selectedRuleIndex}
              pendingSelectionLabel={pendingSelectionLabel}
              issuesByRuleIndex={issuesByRuleIndex}
              onSelectRule={(idx) => {
                setSelectedRuleIndex(idx);
                if (idx !== null) setPendingSelection(null);
              }}
              onHoverRule={setHoveredRuleIndex}
              onAddRule={handleAddRule}
              onDuplicateRule={handleDuplicateRule}
              onDeleteRule={handleDeleteRule}
              onUpdateRule={handleUpdateRule}
            />
          )}

          {/* Right Side: Excel Section (hidden until a sheet is uploaded or sample chosen) */}
          <section className="min-w-0 flex-1">
            {grid ? (
              <SpreadsheetGrid
                grid={grid}
                overlays={overlays}
                selectedRuleIndex={selectedRuleIndex}
                selectedRuleKey={
                  selectedRuleIndex !== null ? rules[selectedRuleIndex]?.key ?? null : null
                }
                selectedRuleHeaderRange={selectedRuleHeaderRange}
                pendingSelection={pendingSelection}
                hoveredRuleIndex={hoveredRuleIndex}
                canUndo={canUndo}
                canRedo={canRedo}
                mappingSidebarOpen={mappingSidebarOpen}
                onToggleMappingSidebar={() => setMappingSidebarOpen((open) => !open)}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onDeselectRule={() => {
                  setSelectedRuleIndex(null);
                  setPendingSelection(null);
                }}
                onCreateRuleFromPending={handleCreateRuleFromPending}
                onSelectRange={handleSelectRange}
                onMoveSelectedHeader={handleMoveSelectedHeader}
                onFocusRule={(idx) => {
                  setSelectedRuleIndex(idx);
                  setPendingSelection(null);
                }}
              />
            ) : (
              <EmptyWorkbookState
                onUploadFile={(f) => void handleUploadFile(f)}
                onTrySample={() => handleSelectSample(samples[0]!.id)}
              />
            )}
          </section>
        </div>

        {/* Next Page (Bottom Section): Full-Width Live Preview & Config JSON */}
        <InspectorPanel
          config={config}
          hasWorkbook={workbook !== null}
          isConfigValid={validation.ok}
          validationIssues={validation.ok ? [] : validation.errors}
          extractResult={extractResult}
          extractError={extractError}
          settings={settings}
          onChangeSettings={setSettings}
          onFocusRuleByKey={handleFocusRuleByKey}
        />
      </main>

      {/* Drag-and-Drop Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/35 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-indigo-400 bg-white px-10 py-8 shadow-2xl">
            <Upload className="h-8 w-8 text-indigo-600" />
            <p className="text-sm font-bold text-slate-900">Drop your Excel or CSV file here</p>
            <p className="text-xs text-slate-500">Parsed locally in your browser — never uploaded</p>
          </div>
        </div>
      )}

      <ImportConfigModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImportConfig}
      />
    </div>
  );
}
