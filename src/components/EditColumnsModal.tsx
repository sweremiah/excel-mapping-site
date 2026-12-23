"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  colLettersToIndex,
  extractHeaderColumns,
  isValidKey,
  MAX_EXCEL_ROW,
  suggestKey,
  type ColumnField,
  type Grid,
  type MappingRule,
} from "excel-mapping";
import { AlertCircle, Plus, Sparkles, Trash2, Wand2, X } from "lucide-react";
import { Modal } from "./Modal";

interface EditableColumnRow {
  readonly id: number;
  readonly key: string;
  readonly labelsText: string;
  readonly position: string;
}

interface EditColumnsModalProps {
  readonly isOpen: boolean;
  readonly rule: MappingRule;
  readonly grid: Grid | null;
  readonly onClose: () => void;
  readonly onSave: (columns: ColumnField[]) => void;
}

function toEditableRows(columns: readonly ColumnField[]): EditableColumnRow[] {
  return columns.map((col, idx) => ({
    id: idx + 1,
    key: col.key,
    labelsText: col.labels.join(";"),
    position: col.position ?? "",
  }));
}

function isValidPosition(pos: string, direction: MappingRule["direction"]): boolean {
  const trimmed = pos.trim();
  if (!trimmed) return false;
  if (direction === "below") {
    return colLettersToIndex(trimmed) !== null;
  }
  const num = /^[1-9]\d*$/.test(trimmed) ? Number.parseInt(trimmed, 10) : NaN;
  return Number.isInteger(num) && num >= 1 && num <= MAX_EXCEL_ROW;
}

function parseLabelsText(text: string): string[] {
  return text
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function EditColumnsModal({
  isOpen,
  rule,
  grid,
  onClose,
  onSave,
}: EditColumnsModalProps) {
  const [rows, setRows] = useState<EditableColumnRow[]>([]);
  const [nextId, setNextId] = useState(1);
  const isHeaderless = rule.occurrence === "continuous" && rule.hasHeader === false;

  useEffect(() => {
    if (!isOpen) return;
    const initial =
      rule.columns && rule.columns.length > 0
        ? rule.columns
        : grid && rule.header !== null && rule.direction !== "above"
          ? extractHeaderColumns(grid, rule.header, rule.direction, {
              hasHeader: !isHeaderless,
            })
          : [];
    const mapped = toEditableRows(initial);
    setRows(mapped);
    setNextId(mapped.length + 1);
  }, [isOpen, rule, grid, isHeaderless]);

  const duplicateKeys = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) {
      const k = row.key.trim();
      if (!k) continue;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const dups = new Set<string>();
    for (const [k, count] of counts) {
      if (count > 1) dups.add(k);
    }
    return dups;
  }, [rows]);

  const duplicatePositions = useMemo(() => {
    if (!isHeaderless) return new Set<string>();
    const counts = new Map<string, number>();
    for (const row of rows) {
      const p = row.position.trim().toUpperCase();
      if (!p) continue;
      counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    const dups = new Set<string>();
    for (const [p, count] of counts) {
      if (count > 1) dups.add(p);
    }
    return dups;
  }, [rows, isHeaderless]);

  const canSave = useMemo(() => {
    if (rows.length === 0) return false;
    for (const row of rows) {
      if (!isValidKey(row.key)) return false;
      if (duplicateKeys.has(row.key.trim())) return false;
      if (isHeaderless) {
        const pos = row.position.trim().toUpperCase();
        if (!isValidPosition(pos, rule.direction)) return false;
        if (duplicatePositions.has(pos)) return false;
      }
    }
    return true;
  }, [rows, duplicateKeys, duplicatePositions, isHeaderless, rule.direction]);

  const handleAutoFill = () => {
    if (!grid || rule.header === null || rule.direction === "above") return;
    const extracted = extractHeaderColumns(grid, rule.header, rule.direction, {
      hasHeader: !isHeaderless,
    });
    const mapped = toEditableRows(extracted);
    setRows(mapped);
    setNextId(mapped.length + 1);
  };

  const handleAddRow = (afterIndex?: number) => {
    const newRow: EditableColumnRow = { id: nextId, key: "", labelsText: "", position: "" };
    setNextId((prev) => prev + 1);
    setRows((prev) => {
      if (afterIndex === undefined) {
        return [...prev, newRow];
      }
      const copy = [...prev];
      copy.splice(afterIndex + 1, 0, newRow);
      return copy;
    });
  };

  const handleRemoveRow = (index: number) => {
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdateRow = (index: number, patch: Partial<Omit<EditableColumnRow, "id">>) => {
    setRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  };

  const handleSave = () => {
    if (!canSave) return;
    const columns: ColumnField[] = rows.map((row) =>
      isHeaderless
        ? {
            key: row.key.trim(),
            position: row.position.trim().toUpperCase(),
            labels: [],
          }
        : {
            key: row.key.trim(),
            labels: parseLabelsText(row.labelsText),
          },
    );
    onSave(columns);
    onClose();
  };

  const headerDisplay =
    rule.header === null
      ? "-"
      : rule.header.start === rule.header.end
        ? rule.header.start
        : `${rule.header.start}:${rule.header.end}`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} labelledBy="edit-columns-title" maxWidthClass="max-w-3xl">
      <div className="flex max-h-[85vh] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 id="edit-columns-title" className="text-sm font-bold text-slate-900">
              Edit Column Fields
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {isHeaderless ? (
                <>
                  Headerless mode: rename positional <code className="font-mono">snake_case</code>{" "}
                  keys and remove unwanted blank spacer {rule.direction === "below" ? "columns" : "rows"}{" "}
                  while keeping exact sheet positions.
                </>
              ) : (
                <>
                  Map sheet headers to stable <code className="font-mono">snake_case</code> output keys
                  with semicolon-separated aliases and <code className="font-mono">%</code> wildcards.
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Rule Summary */}
        <div className="grid shrink-0 grid-cols-4 gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-2.5 text-[11px]">
          <div>
            <span className="block text-[10px] text-slate-400 uppercase">Rule Key</span>
            <span className="font-mono font-semibold text-slate-800">{rule.key}</span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-400 uppercase">Direction</span>
            <span className="font-medium text-slate-700 capitalize">{rule.direction}</span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-400 uppercase">Header Range</span>
            <span className="font-mono font-medium text-slate-700">{headerDisplay}</span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-400 uppercase">Stopping Rule</span>
            <span className="font-mono font-medium text-slate-700">
              {rule.rangeType ?? "-"}
              {rule.rangeValue !== null ? ` (${String(rule.rangeValue)})` : ""}
            </span>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-2.5">
          <span className="text-xs font-semibold text-slate-700">
            Columns ({rows.length})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!grid}
              onClick={handleAutoFill}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              title={grid ? "Auto-fill from header cells" : "Upload a sheet first"}
            >
              <Sparkles className="h-3.5 w-3.5 text-accent-500" />
              Auto-fill from Sheet
            </button>
            <button
              type="button"
              onClick={() => handleAddRow()}
              className="inline-flex items-center gap-1 rounded-md bg-accent-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Column
            </button>
          </div>
        </div>

        {/* Rows */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
          {rows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-400">
              No columns defined. Click <strong>Auto-fill from Sheet</strong> or{" "}
              <strong>Add Column</strong>.
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-[64px_200px_1fr] items-center gap-2 px-1 text-[10px] font-semibold text-slate-500 uppercase">
                <span>Actions</span>
                <span>Output Key (snake_case)</span>
                <span>
                  {isHeaderless
                    ? rule.direction === "below"
                      ? "Position (Column Letter, e.g. A, B, AA)"
                      : "Position (1-Based Row Number, e.g. 1, 2)"
                    : "Header Labels (semicolon-separated, % wildcards, e.g. MODEL;ITEM%)"}
                </span>
              </div>
              {rows.map((row, idx) => {
                const keyValid = isValidKey(row.key);
                const isDup = duplicateKeys.has(row.key.trim());
                const hasError = !keyValid || isDup;
                return (
                  <div
                    key={row.id}
                    className="grid grid-cols-[64px_200px_1fr] items-start gap-2 rounded-md border border-slate-100 bg-slate-50/50 p-1.5"
                  >
                    <div className="flex items-center gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        className="rounded border border-slate-200 bg-white p-1 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        title="Remove column"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddRow(idx)}
                        className="rounded border border-slate-200 bg-white p-1 text-slate-400 hover:border-accent-200 hover:bg-accent-50 hover:text-accent-600"
                        title="Add column below"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div>
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={row.key}
                          onChange={(e) => handleUpdateRow(idx, { key: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Tab" && row.key.trim().length > 0) {
                              const normalized = suggestKey(row.key) || "col";
                              if (normalized !== row.key) {
                                handleUpdateRow(idx, { key: normalized });
                              }
                            }
                          }}
                          placeholder="e.g. item_code"
                          className={`w-full rounded-md border px-2 py-1.5 font-mono text-xs focus:outline-none ${
                            hasError
                              ? "border-rose-300 bg-rose-50/50 text-rose-900 focus:border-rose-500"
                              : "border-slate-200 bg-white text-slate-900 focus:border-accent-500"
                          }`}
                        />
                        {!keyValid && row.key.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateRow(idx, { key: suggestKey(row.key) || "col" })
                            }
                            className="absolute right-1.5 rounded p-0.5 text-accent-600 hover:bg-accent-50"
                            title="Fix to snake_case"
                          >
                            <Wand2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      {isDup && (
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-rose-600">
                          <AlertCircle className="h-2.5 w-2.5 shrink-0" />
                          Duplicate key
                        </p>
                      )}
                    </div>

                    {isHeaderless ? (
                      <div>
                        <input
                          type="text"
                          value={row.position}
                          onChange={(e) =>
                            handleUpdateRow(idx, {
                              position:
                                rule.direction === "below"
                                  ? e.target.value.toUpperCase().trim()
                                  : e.target.value.trim(),
                            })
                          }
                          placeholder={rule.direction === "below" ? "A" : "1"}
                          className={`w-full rounded-md border px-2.5 py-1.5 font-mono text-xs focus:outline-none ${
                            !isValidPosition(row.position, rule.direction) ||
                            duplicatePositions.has(row.position.trim().toUpperCase())
                              ? "border-rose-300 bg-rose-50/50 text-rose-900 focus:border-rose-500"
                              : "border-slate-200 bg-white text-slate-900 focus:border-accent-500"
                          }`}
                        />
                        {duplicatePositions.has(row.position.trim().toUpperCase()) && (
                          <p className="mt-0.5 flex items-center gap-1 text-[10px] text-rose-600">
                            <AlertCircle className="h-2.5 w-2.5 shrink-0" />
                            Duplicate position
                          </p>
                        )}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={row.labelsText}
                        onChange={(e) => handleUpdateRow(idx, { labelsText: e.target.value })}
                        placeholder="MODEL;ITEM%"
                        className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-accent-500 focus:outline-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className="rounded-md bg-accent-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save Columns
          </button>
        </div>
      </div>
    </Modal>
  );
}
