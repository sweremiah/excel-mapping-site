"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  extractFromGrid,
  extractHeaderColumns,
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
import { AlertCircle, Download, Upload, X } from "lucide-react";
import { toast } from "sonner";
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
import { ConfigJsonModal } from "./ConfigJsonModal";
import { EmptyWorkbookState } from "./EmptyWorkbookState";
import { ImportConfigModal } from "./ImportConfigModal";
import { InspectorPanel, type ExtractionSettings } from "./InspectorPanel";
import { MappedValuesCard } from "./MappedValuesCard";
import { RulesSidebar } from "./RulesSidebar";
import { SpreadsheetGrid, type RuleOverlay } from "./SpreadsheetGrid";
import { SpreadsheetLoadingState } from "./SpreadsheetLoadingState";
import { STUDIO_TOUR_STEPS, StudioTour } from "./StudioTour";
import { TestEnvironmentPanel } from "./TestEnvironmentPanel";
import { TOUR_SEEN_STORAGE_KEY } from "./LandingTourPrompt";
import { TopBar, type StudioMode } from "./TopBar";

const STUDIO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const MIN_LOADING_MS = 550;

export function MapperStudio() {
  const samples = useMemo(() => createSampleWorkbooks(), []);

  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [activeSheet, setActiveSheet] = useState<string>("");
  const [sheetNameInput, setSheetNameInput] = useState<string>("");
  const [isLoadingWorkbook, setIsLoadingWorkbook] = useState<boolean>(false);
  const [loadingFileName, setLoadingFileName] = useState<string | null>(null);
  const loadSeqRef = useRef(0);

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
  const [inspectorOpen, setInspectorOpen] = useState(true);

  const [settings, setSettings] = useState<ExtractionSettings>({
    valueMode: "formatted",
    trim: true,
    strict: false,
    skipHiddenRows: false,
  });

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [studioMode, setStudioMode] = useState<StudioMode>("design");
  const [draftRule, setDraftRule] = useState<MappingRule | null>(null);
  const [editingRuleIndex, setEditingRuleIndex] = useState<number | null>(null);
  const [previewedRuleIndex, setPreviewedRuleIndex] = useState<number | null>(null);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);
  const [tourLoadedSample, setTourLoadedSample] = useState(false);
  const { copy } = useClipboard();

  const applySheetSelector = useCallback(
    (selector: string | number | null | undefined, availableSheets: readonly string[]) => {
      if (selector === null || selector === undefined) {
        setSheetNameInput("");
      } else if (typeof selector === "number") {
        const target = availableSheets[selector];
        if (target !== undefined) {
          setActiveSheet(target);
          setSheetNameInput(target);
        } else {
          setSheetNameInput(String(selector));
        }
      } else {
        setSheetNameInput(selector);
        if (availableSheets.includes(selector)) {
          setActiveSheet(selector);
        }
      }
    },
    [],
  );

  // Keyboard shortcuts: Escape deselects rule, Ctrl/Cmd+Z undoes, Ctrl+Y / Cmd+Shift+Z redoes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (importModalOpen || configModalOpen || isTourOpen || studioMode === "test") return;

      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT");

      if (e.key === "Escape" && !isEditingInput) {
        setSelectedRuleIndex(null);
        setDraftRule(null);
        setEditingRuleIndex(null);
        setPendingSelection(null);
        setPreviewedRuleIndex(null);
        return;
      }

      if (!isEditingInput && (e.ctrlKey || e.metaKey)) {
        const lower = e.key.toLowerCase();
        if (lower === "z" && !e.shiftKey) {
          e.preventDefault();
          setDraftRule(null);
          setEditingRuleIndex(null);
          handleUndo();
        } else if ((lower === "z" && e.shiftKey) || lower === "y") {
          e.preventDefault();
          setDraftRule(null);
          setEditingRuleIndex(null);
          handleRedo();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    handleUndo,
    handleRedo,
    setSelectedRuleIndex,
    importModalOpen,
    configModalOpen,
    isTourOpen,
    studioMode,
  ]);

  // Active Grid from workbook (null until a sheet is uploaded or a sample is selected)
  const grid = useMemo(() => {
    if (!workbook || workbook.sheets.length === 0) return null;
    const target = workbook.sheets.includes(activeSheet) ? activeSheet : workbook.sheets[0]!;
    return workbook.grid(target);
  }, [workbook, activeSheet]);

  // Build declarative MappingConfig
  const config: MappingConfig = useMemo(() => {
    const trimmedSheet = sheetNameInput.trim();
    return {
      specVersion: 1,
      sheet: trimmedSheet.length > 0 ? trimmedSheet : null,
      mappings: rules,
    };
  }, [sheetNameInput, rules]);

  // Validate config with excel-mapping
  const validation = useMemo(() => validateConfig(config), [config]);

  // Validate draft config (candidate list with draftRule inserted/replaced)
  const draftTargetIndex = draftRule !== null ? (editingRuleIndex ?? rules.length) : null;

  const candidateMappings = useMemo(() => {
    if (!draftRule) return rules;
    if (editingRuleIndex !== null && editingRuleIndex < rules.length) {
      return rules.map((r, idx) => (idx === editingRuleIndex ? draftRule : r));
    }
    return [...rules, draftRule];
  }, [rules, draftRule, editingRuleIndex]);

  const draftValidation = useMemo(() => {
    if (!draftRule) return null;
    return validateConfig({ ...config, mappings: candidateMappings });
  }, [config, candidateMappings, draftRule]);

  const draftIssues = useMemo<ValidationIssue[]>(() => {
    if (!draftValidation || draftValidation.ok || draftTargetIndex === null) return [];
    return draftValidation.errors.filter(
      (issue) => issue.path[0] === "mappings" && issue.path[1] === draftTargetIndex,
    );
  }, [draftValidation, draftTargetIndex]);

  const canCommitDraft = draftRule !== null && draftValidation !== null && draftValidation.ok;

  const isDraftDirty = useMemo(() => {
    if (!draftRule) return false;
    if (editingRuleIndex === null) return true;
    const original = rules[editingRuleIndex];
    if (!original) return true;
    return JSON.stringify(draftRule) !== JSON.stringify(original);
  }, [draftRule, editingRuleIndex, rules]);

  // Group validation issues by rule index (for committed rules)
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

  // Resolve visual overlays via excel-mapping's resolveRanges (includes live draft preview)
  const overlays: RuleOverlay[] = useMemo(() => {
    if (!grid) return [];
    const list: RuleOverlay[] = [];
    candidateMappings.forEach((rule, idx) => {
      if (draftTargetIndex === idx) {
        if (draftIssues.length > 0) return;
      } else if (issuesByRuleIndex.has(idx)) {
        return;
      }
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
  }, [
    grid,
    candidateMappings,
    draftTargetIndex,
    draftIssues.length,
    issuesByRuleIndex,
    settings.trim,
    settings.skipHiddenRows,
  ]);

  // Formatted A1 label for passive grid selection (surfaced in RulesSidebar)
  const pendingSelectionLabel = useMemo(() => {
    if (!pendingSelection) return null;
    const snapped = snapSelectionToHeader(pendingSelection.anchor, pendingSelection.focus);
    return snapped.axis === "single"
      ? formatA1Ref(snapped.start)
      : `${formatA1Ref(snapped.start)}:${formatA1Ref(snapped.end)}`;
  }, [pendingSelection]);

  // Active draft rule's header bounding range (for drag-to-move / edge resize on the grid)
  const selectedRuleHeaderRange: CellRange | null = useMemo(() => {
    if (!draftRule || draftRule.header === null) return null;
    const start = parseCellAddress(draftRule.header.start);
    const end = parseCellAddress(draftRule.header.end);
    if (!start || !end) return null;
    return normalizeRange({ start, end });
  }, [draftRule]);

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
      const seq = ++loadSeqRef.current;
      const startedAt = Date.now();
      setUploadError(null);
      setLoadingFileName(file.name);
      setIsLoadingWorkbook(true);

      try {
        // Yield briefly so the loading state paints before synchronous parsing
        await new Promise((resolve) => window.setTimeout(resolve, 40));
        const buffer = await file.arrayBuffer();
        const parsed = parseWorkbook(new Uint8Array(buffer));

        const elapsed = Date.now() - startedAt;
        if (elapsed < MIN_LOADING_MS) {
          await new Promise((resolve) => window.setTimeout(resolve, MIN_LOADING_MS - elapsed));
        }
        if (loadSeqRef.current !== seq) return;

        setWorkbook(parsed);
        setFileName(file.name);

        // Count successful local workbook loads (numeric increment only — file never leaves browser)
        fetch("/api/metrics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: "studio_upload", count: 1 }),
          keepalive: true,
        }).catch(() => {});
        const preferred = sheetNameInput.trim();
        if (preferred && parsed.sheets.includes(preferred)) {
          setActiveSheet(preferred);
        } else {
          const firstSheet = parsed.sheets[0]!;
          setActiveSheet(firstSheet);
          setSheetNameInput(firstSheet);
        }
      } catch (err) {
        if (loadSeqRef.current !== seq) return;
        if (err instanceof LimitExceededError) {
          setUploadError(
            `File exceeded ${err.limit} limit (${err.actual.toLocaleString()} > ${err.max.toLocaleString()}).`,
          );
        } else if (err instanceof UnsupportedFileError) {
          setUploadError(`Unsupported or corrupted spreadsheet: ${err.message}`);
        } else {
          setUploadError(err instanceof Error ? err.message : "Could not parse spreadsheet.");
        }
      } finally {
        if (loadSeqRef.current === seq) {
          setIsLoadingWorkbook(false);
          setLoadingFileName(null);
        }
      }
    },
    [sheetNameInput],
  );

  // Load a sample immediately (used when launching the interactive tour on an empty Studio)
  const loadSampleImmediately = useCallback(
    (sampleId: string) => {
      const found = samples.find((s) => s.id === sampleId);
      if (!found) return;
      loadSeqRef.current += 1;
      setUploadError(null);
      setIsLoadingWorkbook(false);
      setLoadingFileName(null);
      setWorkbook(found.workbook);
      setFileName(found.fileName);
      const firstSheet = found.workbook.sheets[0]!;
      setActiveSheet(firstSheet);
      setSheetNameInput(firstSheet);
      setPendingSelection(null);
      setDraftRule(null);
      setEditingRuleIndex(null);
      setPreviewedRuleIndex(null);
      replaceAllRules([...found.starterConfig.mappings], null);
    },
    [samples, replaceAllRules],
  );

  const handleStartTour = useCallback(() => {
    setStudioMode("design");
    setMappingSidebarOpen(true);
    setInspectorOpen(true);
    setImportModalOpen(false);
    setConfigModalOpen(false);
    if (!workbook) {
      loadSampleImmediately(samples[0]!.id);
      setTourLoadedSample(true);
    } else {
      setTourLoadedSample(false);
    }
    try {
      window.localStorage.setItem(TOUR_SEEN_STORAGE_KEY, "1");
    } catch {
      // Ignore storage access failures
    }
    setTourStepIndex(0);
    setIsTourOpen(true);
  }, [workbook, loadSampleImmediately, samples]);

  const handleCloseTour = useCallback(() => {
    setIsTourOpen(false);
    setTourStepIndex(0);
    setTourLoadedSample(false);
  }, []);

  const handleFinishTourAndReset = useCallback(() => {
    setIsTourOpen(false);
    setTourStepIndex(0);
    setTourLoadedSample(false);
    setWorkbook(null);
    setFileName(null);
    setActiveSheet("");
    setSheetNameInput("");
    setPendingSelection(null);
    setDraftRule(null);
    setEditingRuleIndex(null);
    setPreviewedRuleIndex(null);
    replaceAllRules([], null);
  }, [replaceAllRules]);

  // Launch tour automatically when navigated to /studio?tour=1 from the landing page
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tour") === "1") {
      params.delete("tour");
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
      window.history.replaceState(null, "", nextUrl);
      handleStartTour();
    }
    // Only check on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-open the first rule's live preview when the tour highlights "Mapped Values & Live Preview"
  useEffect(() => {
    if (!isTourOpen) return;
    const step = STUDIO_TOUR_STEPS[tourStepIndex];
    if (step?.id === "mapped-values" && rules.length > 0 && previewedRuleIndex === null) {
      setPreviewedRuleIndex(0);
    }
  }, [isTourOpen, tourStepIndex, rules.length, previewedRuleIndex]);

  // Load a built-in sample
  const handleSelectSample = useCallback(
    (sampleId: string) => {
      const found = samples.find((s) => s.id === sampleId);
      if (!found) return;
      const seq = ++loadSeqRef.current;
      setUploadError(null);
      setLoadingFileName(found.fileName);
      setIsLoadingWorkbook(true);

      window.setTimeout(() => {
        if (loadSeqRef.current !== seq) return;
        setWorkbook(found.workbook);
        setFileName(found.fileName);
        const firstSheet = found.workbook.sheets[0]!;
        setActiveSheet(firstSheet);
        setSheetNameInput(firstSheet);
        setPendingSelection(null);
        setDraftRule(null);
        setEditingRuleIndex(null);
        setPreviewedRuleIndex(null);
        replaceAllRules([...found.starterConfig.mappings], null);
        setIsLoadingWorkbook(false);
        setLoadingFileName(null);
      }, MIN_LOADING_MS);
    },
    [samples, replaceAllRules],
  );

  // Grid click/drag handler: updates active draft when one is open (unless Top/Bottom search); otherwise selects cells passively
  const handleSelectRange = useCallback(
    (anchor: CellAddress, focus: CellAddress) => {
      if (!grid) return;
      if (draftRule !== null) {
        const isSearchMode =
          draftRule.occurrence === "single" &&
          (draftRule.rangeType === "top" || draftRule.rangeType === "bottom");

        if (!isSearchMode) {
          setDraftRule(applySelectionToRule(draftRule, grid, anchor, focus));
          setPendingSelection(null);
          return;
        }
      }

      setPendingSelection({ anchor, focus });
    },
    [grid, draftRule],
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
    setDraftRule(newRule);
    setEditingRuleIndex(null);
    setSelectedRuleIndex(null);
    setPendingSelection(null);
  }, [grid, pendingSelection, rules, setSelectedRuleIndex]);

  const handleMoveSelectedHeader = useCallback(
    (deltaRow: number, deltaCol: number) => {
      if (!grid || !draftRule) return;
      setDraftRule(moveRuleHeader(draftRule, grid, deltaRow, deltaCol));
    },
    [grid, draftRule],
  );

  // Rule CRUD actions
  const handleStartNewDraft = useCallback(() => {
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
    setDraftRule(newRule);
    setEditingRuleIndex(null);
    setSelectedRuleIndex(null);
    setPendingSelection(null);
  }, [grid, pendingSelection, rules, setSelectedRuleIndex]);

  const handleOpenExistingRule = useCallback(
    (index: number) => {
      const target = rules[index];
      if (!target) return;
      setDraftRule({
        ...target,
        header: target.header ? { ...target.header } : null,
        columns: target.columns
          ? target.columns.map((c) => ({
              key: c.key,
              labels: [...c.labels],
              ...(c.position !== undefined ? { position: c.position } : {}),
            }))
          : target.columns,
        expectedHeaderText: target.expectedHeaderText ? [...target.expectedHeaderText] : null,
      });
      setEditingRuleIndex(index);
      setSelectedRuleIndex(index);
      setPendingSelection(null);
    },
    [rules, setSelectedRuleIndex],
  );

  const handleCommitDraft = useCallback(() => {
    if (!draftRule || !canCommitDraft) return;
    let finalRule: MappingRule = draftRule;
    if (
      finalRule.occurrence === "continuous" &&
      (!finalRule.columns || finalRule.columns.length === 0) &&
      grid &&
      finalRule.header &&
      finalRule.direction !== "above"
    ) {
      const autoCols = extractHeaderColumns(grid, finalRule.header, finalRule.direction, {
        hasHeader: finalRule.hasHeader ?? true,
      });
      if (autoCols.length > 0) {
        finalRule = { ...finalRule, columns: autoCols };
      }
    }

    if (editingRuleIndex !== null && editingRuleIndex < rules.length) {
      const previous = rules[editingRuleIndex];
      const nextRules = rules.map((r, idx) => {
        if (idx === editingRuleIndex) return finalRule;
        // Propagate inherited settings (and renamed key) from edited parent to connected children
        if (previous && r.parentKey === previous.key) {
          return {
            ...r,
            parentKey: finalRule.key,
            direction: finalRule.direction,
            rangeType: finalRule.rangeType,
            rangeValue: finalRule.rangeValue,
            skipBlank: finalRule.skipBlank,
          };
        }
        return r;
      });
      commitRulesChange(nextRules, null);
      toast.success(`Saved changes to "${finalRule.key}"`);
    } else {
      commitRulesChange([...rules, finalRule], null);
      toast.success(`Added "${finalRule.key}"`);
    }
    setDraftRule(null);
    setEditingRuleIndex(null);
  }, [draftRule, canCommitDraft, editingRuleIndex, rules, grid, commitRulesChange]);

  const handleCancelDraft = useCallback(() => {
    setDraftRule(null);
    setEditingRuleIndex(null);
    setSelectedRuleIndex(null);
    setPendingSelection(null);
  }, [setSelectedRuleIndex]);

  const handleDuplicateRule = useCallback(
    (index: number) => {
      const target = rules[index];
      if (!target) return;
      const copyRule: MappingRule = {
        ...target,
        key: makeUniqueKey(target.key, rules.map((r) => r.key)),
        primary: undefined,
        header: target.header ? { ...target.header } : null,
        columns: target.columns
          ? target.columns.map((c) => ({
              key: c.key,
              labels: [...c.labels],
              ...(c.position !== undefined ? { position: c.position } : {}),
            }))
          : target.columns,
        expectedHeaderText: target.expectedHeaderText ? [...target.expectedHeaderText] : null,
      };
      commitRulesChange([...rules, copyRule], null);
    },
    [rules, commitRulesChange],
  );

  const handleTogglePrimary = useCallback(
    (index: number) => {
      const target = rules[index];
      if (!target) return;
      const nextPrimary = !target.primary;
      const nextRules = rules.map((r, idx) =>
        idx === index
          ? { ...r, primary: nextPrimary ? true : undefined }
          : { ...r, primary: undefined },
      );
      commitRulesChange(nextRules, null);
      toast.success(
        nextPrimary
          ? `Set "${target.key}" as Primary Key validator`
          : `Cleared Primary Key validator`,
      );
    },
    [rules, commitRulesChange],
  );

  const handleCopyRowCode = useCallback(
    (index: number) => {
      const target = rules[index];
      if (!target) return;
      const snippet = `const result = await extract(fileBytes, config, { mappingKey: "${target.key}" });`;
      void copy(snippet).then((ok) => {
        if (ok) {
          toast.success(`Copied code snippet for "${target.key}"`);
        } else {
          toast.error("Failed to copy code snippet");
        }
      });
    },
    [rules, copy],
  );

  const handleDeleteRule = useCallback(
    (index: number) => {
      const target = rules[index];
      const nextRules = rules.filter(
        (r, idx) => idx !== index && (!target || r.parentKey !== target.key),
      );
      setDraftRule(null);
      setEditingRuleIndex(null);
      setPreviewedRuleIndex(null);
      commitRulesChange(nextRules, null);
    },
    [rules, commitRulesChange],
  );

  const handleFocusRuleByKey = useCallback(
    (key: string) => {
      const idx = rules.findIndex((r) => r.key === key);
      if (idx >= 0) {
        handleOpenExistingRule(idx);
        setPreviewedRuleIndex(idx);
      }
    },
    [rules, handleOpenExistingRule],
  );

  // Import / Export
  const handleImportConfig = useCallback(
    (imported: MappingConfig) => {
      applySheetSelector(imported.sheet, workbook?.sheets ?? []);
      setPendingSelection(null);
      setDraftRule(null);
      setEditingRuleIndex(null);
      setPreviewedRuleIndex(null);
      commitRulesChange([...imported.mappings], null);
    },
    [applySheetSelector, workbook, commitRulesChange],
  );

  const handleDownloadConfig = useCallback(() => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const baseName = (fileName ?? "excel-mapping").replace(/\.[^.]+$/, "");
    const downloadName = `${baseName}.mapping.json`;
    a.href = url;
    a.download = downloadName;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${downloadName}`);
  }, [config, fileName]);

  const handleResetRules = useCallback(() => {
    setPendingSelection(null);
    setDraftRule(null);
    setEditingRuleIndex(null);
    setPreviewedRuleIndex(null);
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

  // Clicking outside spreadsheet cells clears only passive cell selection (never discards an active form draft)
  const handleWorkspaceMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (importModalOpen || configModalOpen || studioMode === "test") return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest(
          '[data-grid-cell="true"], [data-keep-selection="true"], [role="dialog"], button, input, select, textarea, a, label',
        )
      ) {
        return;
      }
      if (pendingSelection !== null) {
        setPendingSelection(null);
      }
    },
    [importModalOpen, configModalOpen, studioMode, pendingSelection],
  );

  const showWorkspacePanels = workbook !== null && !isLoadingWorkbook;

  return (
    <MotionConfig reducedMotion="user">
    <div
      id="workspace-top"
      className="relative flex h-screen w-screen flex-col overflow-hidden bg-slate-200/70 text-slate-900"
      onMouseDown={handleWorkspaceMouseDown}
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
        hasRules={rules.length > 0}
        mode={studioMode}
        onChangeMode={setStudioMode}
        onUploadFile={(f) => void handleUploadFile(f)}
        onOpenImportModal={() => setImportModalOpen(true)}
        onResetRules={handleResetRules}
        onStartTour={handleStartTour}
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

      {/* Single-Viewport Studio Workspace: Design Mode OR Full-View Test Environment */}
      <main className="flex min-h-0 flex-1 gap-3 overflow-hidden p-3">
        {studioMode === "test" ? (
          <TestEnvironmentPanel
            studioWorkbook={workbook}
            studioFileName={fileName}
            studioActiveSheet={activeSheet}
            studioConfig={config}
            studioSettings={settings}
          />
        ) : (
          <>
        {/* Left Side: Mapping Section (hidden until a spreadsheet is loaded) */}
        <AnimatePresence initial={false}>
          {showWorkspacePanels && mappingSidebarOpen && (
            <motion.div
              key="mapping-sidebar"
              data-tour="mapping-sidebar"
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.36, ease: STUDIO_EASE }}
              className="flex h-full min-h-0 shrink-0"
            >
              <RulesSidebar
                grid={grid}
                allRules={rules}
                draftRule={draftRule}
                isEditingExisting={editingRuleIndex !== null}
                canCommitDraft={canCommitDraft}
                draftIssues={draftIssues}
                pendingSelectionLabel={pendingSelectionLabel}
                onStartNewDraft={handleStartNewDraft}
                onUpdateDraft={setDraftRule}
                onCommitDraft={handleCommitDraft}
                onCancelDraft={handleCancelDraft}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Center: Excel Section (loading state while parsing, empty state before upload) */}
        <section data-tour="studio-grid" className="min-w-0 flex-1">
          {isLoadingWorkbook ? (
            <SpreadsheetLoadingState fileName={loadingFileName} />
          ) : grid ? (
            <motion.div
              key={`grid-${fileName ?? "sheet"}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, ease: STUDIO_EASE }}
              className="h-full min-h-0"
            >
              <SpreadsheetGrid
                grid={grid}
                overlays={overlays}
                nextRuleColorIndex={rules.length}
                selectedRuleIndex={draftTargetIndex}
                selectedRuleOccurrence={draftRule?.occurrence ?? null}
                selectedRuleDirection={draftRule?.direction ?? null}
                selectedRuleHeaderRange={selectedRuleHeaderRange}
                pendingSelection={pendingSelection}
                hoveredRuleIndex={hoveredRuleIndex}
                canUndo={canUndo}
                canRedo={canRedo}
                mappingSidebarOpen={mappingSidebarOpen}
                inspectorOpen={inspectorOpen}
                onToggleMappingSidebar={() => setMappingSidebarOpen((open) => !open)}
                onToggleInspector={() => setInspectorOpen((open) => !open)}
                onUndo={() => {
                  setDraftRule(null);
                  setEditingRuleIndex(null);
                  handleUndo();
                }}
                onRedo={() => {
                  setDraftRule(null);
                  setEditingRuleIndex(null);
                  handleRedo();
                }}
                onCreateRuleFromPending={handleCreateRuleFromPending}
                onSelectRange={handleSelectRange}
                onMoveSelectedHeader={handleMoveSelectedHeader}
                onFocusRule={(idx) => {
                  if (idx < rules.length) {
                    handleOpenExistingRule(idx);
                    setPreviewedRuleIndex(idx);
                  }
                }}
              />
            </motion.div>
          ) : (
            <EmptyWorkbookState
              onUploadFile={(f) => void handleUploadFile(f)}
              onTrySample={() => handleSelectSample(samples[0]!.id)}
            />
          )}
        </section>

        {/* Right Side: Sheet Field + Mapped Values + Download JSON CTA + Conditional Live Preview */}
        <AnimatePresence initial={false}>
          {showWorkspacePanels && inspectorOpen && (
            <motion.aside
              key="inspector-sidebar"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.36, delay: 0.04, ease: STUDIO_EASE }}
              aria-label="Sheet, Mapped Values, and Live Preview"
              className="flex h-full min-h-0 w-[340px] shrink-0 flex-col gap-3 xl:w-[370px]"
            >
            {/* Editable Sheet Field */}
            <div
              data-keep-selection="true"
              className="shrink-0 rounded-xl border border-slate-300/80 bg-white px-3.5 py-2.5 shadow-xs"
            >
              <label
                htmlFor="sheet-name-input"
                className="mb-1.5 block text-[11px] font-semibold text-slate-600"
              >
                Sheet
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="sheet-name-input"
                  type="text"
                  value={sheetNameInput}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSheetNameInput(next);
                    if (workbook.sheets.includes(next)) {
                      setActiveSheet(next);
                    }
                  }}
                  placeholder="Sheet name"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                />
                {workbook.sheets.length > 1 && (
                  <select
                    aria-label="Switch workbook sheet"
                    value={activeSheet}
                    onChange={(e) => {
                      const nextSheet = e.target.value;
                      setActiveSheet(nextSheet);
                      setSheetNameInput(nextSheet);
                    }}
                    className="max-w-[130px] shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-700 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                  >
                    {workbook.sheets.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <MappedValuesCard
              rules={rules}
              previewedRuleIndex={previewedRuleIndex}
              issuesByRuleIndex={issuesByRuleIndex}
              onClickMappedValue={(idx) => {
                if (isDraftDirty && editingRuleIndex !== idx) {
                  toast.warning(
                    editingRuleIndex !== null
                      ? `Save or cancel your changes to "${rules[editingRuleIndex]?.key ?? "rule"}" first`
                      : "Add or cancel your current draft mapping first",
                  );
                  return;
                }
                if (previewedRuleIndex === idx && editingRuleIndex === idx) {
                  if (isDraftDirty) {
                    toast.warning(
                      `Save or cancel your changes to "${rules[idx]?.key ?? "rule"}" first`,
                    );
                    return;
                  }
                  setPreviewedRuleIndex(null);
                  setDraftRule(null);
                  setEditingRuleIndex(null);
                  setSelectedRuleIndex(null);
                } else {
                  setPreviewedRuleIndex(idx);
                  handleOpenExistingRule(idx);
                }
              }}
              onHoverRule={setHoveredRuleIndex}
              onTogglePrimary={handleTogglePrimary}
              onCopyRowCode={handleCopyRowCode}
              onDuplicateRule={handleDuplicateRule}
              onDeleteRule={handleDeleteRule}
            />

            {/* Primary Download JSON CTA (disabled until >= 1 mapped value exists) */}
            <button
              type="button"
              data-tour="download-json"
              disabled={rules.length === 0}
              onClick={() => setConfigModalOpen(true)}
              title={
                rules.length > 0
                  ? "Review, copy, or download JSON configuration"
                  : "Add at least one mapped value first"
              }
              className={`flex w-full shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                rules.length > 0
                  ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 active:bg-emerald-800"
                  : "cursor-not-allowed bg-slate-200 text-slate-500 shadow-none"
              }`}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download JSON</span>
            </button>

            {/* Live Preview Box — ONLY displayed when a Mapped Value is clicked */}
            {previewedRuleIndex !== null && rules[previewedRuleIndex] && (
              <InspectorPanel
                ruleIndex={previewedRuleIndex}
                ruleKey={
                  rules[previewedRuleIndex]!.parentKey ?? rules[previewedRuleIndex]!.key
                }
                extractResult={extractResult}
                extractError={extractError}
                settings={settings}
                onChangeSettings={setSettings}
                onFocusRuleByKey={handleFocusRuleByKey}
                onClose={() => setPreviewedRuleIndex(null)}
              />
            )}
            </motion.aside>
          )}
        </AnimatePresence>
          </>
        )}
      </main>

      {/* Drag-and-Drop Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-accent-950/35 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-accent-400 bg-white px-10 py-8 shadow-2xl">
            <Upload className="h-8 w-8 text-accent-600" />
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

      <ConfigJsonModal
        isOpen={configModalOpen}
        config={config}
        isConfigValid={validation.ok}
        validationIssues={validation.ok ? [] : validation.errors}
        onExportJson={handleDownloadConfig}
        onClose={() => setConfigModalOpen(false)}
      />

      <StudioTour
        isOpen={isTourOpen}
        isLoading={isLoadingWorkbook}
        stepIndex={tourStepIndex}
        canResetSample={tourLoadedSample}
        onChangeStep={setTourStepIndex}
        onClose={handleCloseTour}
        onFinishAndReset={handleFinishTourAndReset}
      />
    </div>
    </MotionConfig>
  );
}
