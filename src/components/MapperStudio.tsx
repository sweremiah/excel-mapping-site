"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  extractFromGrid,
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
  clearAutosaveConfig,
  deleteNamedDraft,
  listNamedDrafts,
  loadAutosaveConfig,
  saveAutosaveConfig,
  saveNamedDraft,
  type SavedDraft,
} from "@/lib/drafts";
import {
  applySelectionToRule,
  buildRuleFromSelection,
  makeUniqueKey,
  moveRuleHeader,
} from "@/lib/ruleHelpers";
import { createSampleWorkbooks } from "@/lib/samples";
import { DraftsModal } from "./DraftsModal";
import { ImportConfigModal } from "./ImportConfigModal";
import { InspectorPanel, type ExtractionSettings } from "./InspectorPanel";
import { RulesSidebar } from "./RulesSidebar";
import { SpreadsheetGrid, type RuleOverlay } from "./SpreadsheetGrid";
import { TopBar } from "./TopBar";

export function MapperStudio() {
  const samples = useMemo(() => createSampleWorkbooks(), []);
  const initialSample = samples[0]!;

  const [workbook, setWorkbook] = useState<ParsedWorkbook>(initialSample.workbook);
  const [fileName, setFileName] = useState<string>(initialSample.fileName);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(initialSample.id);
  const [activeSheet, setActiveSheet] = useState<string>(initialSample.workbook.sheets[0]!);
  const [sheetSelectorMode, setSheetSelectorMode] = useState<"name" | "index" | "default">(
    "name",
  );
  const [sheetOverride, setSheetOverride] = useState<string | number | null>(null);

  const [rules, setRules] = useState<MappingRule[]>([...initialSample.starterConfig.mappings]);
  const [selectedRuleIndex, setSelectedRuleIndex] = useState<number | null>(0);
  const [hoveredRuleIndex, setHoveredRuleIndex] = useState<number | null>(null);
  const [pendingSelection, setPendingSelection] = useState<{
    anchor: CellAddress;
    focus: CellAddress;
  } | null>(null);

  // Undo / Redo history stack for mapping rules
  const [undoStack, setUndoStack] = useState<
    Array<{ rules: MappingRule[]; selectedRuleIndex: number | null }>
  >([]);
  const [redoStack, setRedoStack] = useState<
    Array<{ rules: MappingRule[]; selectedRuleIndex: number | null }>
  >([]);

  const commitRulesChange = useCallback(
    (nextRules: MappingRule[], nextSelectedIndex: number | null) => {
      setUndoStack((prev) => [...prev.slice(-49), { rules, selectedRuleIndex }]);
      setRedoStack([]);
      setRules(nextRules);
      setSelectedRuleIndex(nextSelectedIndex);
    },
    [rules, selectedRuleIndex],
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1]!;
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, { rules, selectedRuleIndex }]);
    setRules(previous.rules);
    setSelectedRuleIndex(previous.selectedRuleIndex);
  }, [undoStack, rules, selectedRuleIndex]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1]!;
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, { rules, selectedRuleIndex }]);
    setRules(next.rules);
    setSelectedRuleIndex(next.selectedRuleIndex);
  }, [redoStack, rules, selectedRuleIndex]);

  const [settings, setSettings] = useState<ExtractionSettings>({
    valueMode: "formatted",
    trim: true,
    strict: false,
    skipHiddenRows: false,
  });

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [draftsModalOpen, setDraftsModalOpen] = useState(false);
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [hasHydratedDrafts, setHasHydratedDrafts] = useState(false);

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

  // Hydrate drafts & autosaved config on client mount
  useEffect(() => {
    setDrafts(listNamedDrafts());
    const saved = loadAutosaveConfig();
    if (saved) {
      setRules([...saved.mappings]);
      applySheetSelector(saved.sheet, initialSample.workbook.sheets);
      setSelectedRuleIndex(saved.mappings.length > 0 ? 0 : null);
    }
    setHasHydratedDrafts(true);
  }, [applySheetSelector, initialSample.workbook.sheets]);

  // Keyboard shortcuts: Escape deselects rule, Ctrl/Cmd+Z undoes, Ctrl+Y / Cmd+Shift+Z redoes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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
  }, [handleUndo, handleRedo]);

  // Active Grid from workbook
  const grid = useMemo(() => {
    const target = workbook.sheets.includes(activeSheet) ? activeSheet : workbook.sheets[0]!;
    return workbook.grid(target);
  }, [workbook, activeSheet]);

  // Build declarative MappingConfig
  const config: MappingConfig = useMemo(() => {
    const sheetIndex = workbook.sheets.indexOf(activeSheet);
    let sheet: string | number | null = activeSheet;
    if (sheetOverride !== null) {
      sheet = sheetOverride;
    } else if (sheetSelectorMode === "default") {
      sheet = null;
    } else if (sheetSelectorMode === "index") {
      sheet = sheetIndex >= 0 ? sheetIndex : 0;
    }
    return {
      specVersion: 1,
      sheet,
      mappings: rules,
    };
  }, [workbook.sheets, activeSheet, sheetSelectorMode, sheetOverride, rules]);

  // Validate config with excel-mapping
  const validation = useMemo(() => validateConfig(config), [config]);

  // Autosave valid configs after initial hydration
  useEffect(() => {
    if (!hasHydratedDrafts) return;
    if (validation.ok) {
      saveAutosaveConfig(validation.value);
    }
  }, [hasHydratedDrafts, validation]);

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

  // Active selected rule's header bounding range (for drag-to-move on the grid)
  const selectedRuleHeaderRange: CellRange | null = useMemo(() => {
    if (selectedRuleIndex === null || selectedRuleIndex >= rules.length) return null;
    const rule = rules[selectedRuleIndex];
    if (!rule) return null;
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
        setActiveSampleId(null);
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
      setActiveSampleId(found.id);
      setActiveSheet(found.workbook.sheets[0]!);
      setSheetSelectorMode("name");
      setSheetOverride(null);
      setPendingSelection(null);
      commitRulesChange(
        [...found.starterConfig.mappings],
        found.starterConfig.mappings.length > 0 ? 0 : null,
      );
    },
    [samples, commitRulesChange],
  );

  // Grid click/drag handler: updates selected rule when one is active; otherwise selects cells passively without creating a rule
  const handleSelectRange = useCallback(
    (anchor: CellAddress, focus: CellAddress) => {
      if (selectedRuleIndex !== null && selectedRuleIndex < rules.length) {
        const nextRules = rules.map((r, idx) =>
          idx === selectedRuleIndex ? applySelectionToRule(r, grid, anchor, focus) : r,
        );
        commitRulesChange(nextRules, selectedRuleIndex);
        setPendingSelection(null);
        return;
      }

      setPendingSelection({ anchor, focus });
    },
    [grid, selectedRuleIndex, rules, commitRulesChange],
  );

  const handleCreateRuleFromPending = useCallback(() => {
    if (!pendingSelection) return;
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
      if (selectedRuleIndex === null || selectedRuleIndex >= rules.length) return;
      const nextRules = rules.map((r, idx) =>
        idx === selectedRuleIndex ? moveRuleHeader(r, grid, deltaRow, deltaCol) : r,
      );
      commitRulesChange(nextRules, selectedRuleIndex);
    },
    [grid, selectedRuleIndex, rules, commitRulesChange],
  );

  // Rule CRUD actions
  const handleAddRule = useCallback(() => {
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
        header: { ...target.header },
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
      commitRulesChange(nextRules, selectedRuleIndex);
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
      applySheetSelector(imported.sheet, workbook.sheets);
      setPendingSelection(null);
      commitRulesChange([...imported.mappings], imported.mappings.length > 0 ? 0 : null);
    },
    [applySheetSelector, workbook.sheets, commitRulesChange],
  );

  const handleCopyConfig = useCallback(() => {
    navigator.clipboard.writeText(JSON.stringify(config, null, 2));
  }, [config]);

  const handleDownloadConfig = useCallback(() => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const baseName = fileName.replace(/\.[^.]+$/, "");
    a.href = url;
    a.download = `${baseName}.mapping.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [config, fileName]);

  const handleResetRules = useCallback(() => {
    setSheetOverride(null);
    setPendingSelection(null);
    commitRulesChange([], null);
    clearAutosaveConfig();
  }, [commitRulesChange]);

  const handleSaveDraft = useCallback(
    (name: string) => {
      if (!validation.ok) return;
      setDrafts(saveNamedDraft(name, validation.value));
    },
    [validation],
  );

  const handleDeleteDraft = useCallback((id: string) => {
    setDrafts(deleteNamedDraft(id));
  }, []);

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
      className="relative flex h-screen w-screen flex-col overflow-hidden bg-slate-100 text-slate-900"
      onDragOver={(e) => {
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
        sheets={workbook.sheets}
        activeSheet={activeSheet}
        sheetSelectorMode={sheetSelectorMode}
        samples={samples}
        activeSampleId={activeSampleId}
        isConfigValid={validation.ok}
        draftCount={drafts.length}
        onUploadFile={(f) => void handleUploadFile(f)}
        onSelectSample={handleSelectSample}
        onSelectSheet={(name) => {
          setActiveSheet(name);
          setSheetOverride(null);
        }}
        onChangeSheetSelectorMode={(mode) => {
          setSheetSelectorMode(mode);
          setSheetOverride(null);
        }}
        onOpenImportModal={() => setImportModalOpen(true)}
        onOpenDraftsModal={() => setDraftsModalOpen(true)}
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

      {sheetOverride !== null && (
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

      {/* 3-Pane Studio Workspace */}
      <main className="flex min-h-0 flex-1 overflow-hidden">
        <RulesSidebar
          rules={rules}
          grid={grid}
          selectedRuleIndex={selectedRuleIndex}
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

        <section className="min-w-0 flex-1">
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
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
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
        </section>

        <InspectorPanel
          config={config}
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

      <DraftsModal
        isOpen={draftsModalOpen}
        drafts={drafts}
        isCurrentConfigValid={validation.ok}
        onClose={() => setDraftsModalOpen(false)}
        onSaveDraft={handleSaveDraft}
        onLoadDraft={handleImportConfig}
        onDeleteDraft={handleDeleteDraft}
      />
    </div>
  );
}
