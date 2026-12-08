"use client";

import React, { useMemo, useState } from "react";
import {
  extractHeaderColumns,
  formatA1Ref,
  isValidKey,
  resolveHeaderRange,
  suggestKey,
  type Grid,
  type MappingRule,
  type Occurrence,
  type RangeType,
  type ValidationIssue,
} from "excel-mapping";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Columns3,
  Link2,
  Pencil,
  Search,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { captureExpectedHeaders, normalizeRule } from "@/lib/ruleHelpers";
import { EditColumnsModal } from "./EditColumnsModal";

interface RuleFormProps {
  readonly rule: MappingRule;
  readonly grid: Grid;
  readonly issues: readonly ValidationIssue[];
  readonly onChange: (next: MappingRule) => void;
}

export function RuleForm({ rule, grid, issues, onChange }: RuleFormProps) {
  const [columnsModalOpen, setColumnsModalOpen] = useState(false);

  const isSingleSearchMode =
    rule.occurrence === "single" && (rule.rangeType === "top" || rule.rangeType === "bottom");

  const searchResolution = useMemo(() => {
    if (!isSingleSearchMode) return null;
    const text = typeof rule.rangeValue === "string" ? rule.rangeValue.trim() : "";
    if (!text) return { status: "empty" as const, cellRef: null };
    const resolved = resolveHeaderRange(grid, rule);
    if (resolved.range === null) {
      return { status: "not_found" as const, cellRef: null };
    }
    return { status: "found" as const, cellRef: formatA1Ref(resolved.range.start) };
  }, [grid, isSingleSearchMode, rule]);

  const update = (patch: Partial<MappingRule>, shouldNormalize = true) => {
    const merged: MappingRule = { ...rule, ...patch };
    onChange(shouldNormalize ? normalizeRule(merged) : merged);
  };

  const handleCaptureHeaders = () => {
    if (rule.header !== null) {
      const captured = captureExpectedHeaders(grid, rule.header);
      onChange({
        ...rule,
        expectedHeaderText: captured,
      });
      return;
    }
    const resolved = resolveHeaderRange(grid, rule);
    if (resolved.range !== null) {
      const text = grid.getText(resolved.range.start.row, resolved.range.start.col);
      onChange({
        ...rule,
        expectedHeaderText: [text],
      });
    }
  };

  const handleNormalizeKey = () => {
    const normalized = suggestKey(rule.key) || "field";
    onChange({ ...rule, key: normalized });
  };

  const keyValid = isValidKey(rule.key);

  return (
    <div className="space-y-3.5 p-3.5 text-xs">
      {/* Key Field */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="font-semibold text-slate-700" htmlFor="rule-key-input">
            Output Key
          </label>
          {!keyValid && (
            <button
              type="button"
              onClick={handleNormalizeKey}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700"
            >
              <Wand2 className="h-3 w-3" />
              Fix to snake_case
            </button>
          )}
        </div>
        <input
          id="rule-key-input"
          type="text"
          value={rule.key}
          onChange={(e) => onChange({ ...rule, key: e.target.value })}
          placeholder="e.g. invoice_no"
          className={`w-full rounded-md border px-2.5 py-1.5 font-mono text-xs focus:outline-none ${
            keyValid
              ? "border-slate-200 bg-white text-slate-900 focus:border-indigo-500"
              : "border-rose-300 bg-rose-50/40 text-rose-900 focus:border-rose-500"
          }`}
        />
      </div>

      {/* Occurrence & Direction */}
      <div className="space-y-2.5">
        <div>
          <label className="mb-1 block font-semibold text-slate-700">Occurrence</label>
          <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
            {(["single", "continuous"] as Occurrence[]).map((occ) => {
              const active = rule.occurrence === occ;
              return (
                <button
                  key={occ}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ occurrence: occ })}
                  className={`rounded py-1.5 text-[11px] capitalize transition ${
                    active
                      ? "bg-indigo-600 font-semibold text-white shadow-xs"
                      : "font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                  }`}
                >
                  {occ}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1 block font-semibold text-slate-700">Direction</label>
          <div
            className={`grid gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 ${
              rule.occurrence === "single" ? "grid-cols-2" : "grid-cols-3"
            }`}
          >
            {(rule.occurrence === "single"
              ? ([
                  { value: "above", label: "Above", Icon: ArrowUp },
                  { value: "below", label: "Below", Icon: ArrowDown },
                  { value: "right", label: "Right", Icon: ArrowRight },
                  { value: "left", label: "Left", Icon: ArrowLeft },
                ] as const)
              : ([
                  { value: "below", label: "Below", Icon: ArrowDown },
                  { value: "right", label: "Right", Icon: ArrowRight },
                  { value: "left", label: "Left", Icon: ArrowLeft },
                ] as const)
            ).map(({ value, label, Icon }) => {
              const active = rule.direction === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ direction: value })}
                  className={`inline-flex items-center justify-center gap-1 rounded py-1.5 text-[11px] transition ${
                    active
                      ? "bg-indigo-600 font-semibold text-white shadow-xs"
                      : "font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Single Occurrence: Start From (Fixed Cell / Top / Bottom) */}
      {rule.occurrence === "single" && (
        <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Start From</label>
            <div className="grid grid-cols-3 gap-1 rounded-md border border-slate-200 bg-white p-1">
              {(
                [
                  { value: null, label: "Fixed Cell" },
                  { value: "top", label: "Top" },
                  { value: "bottom", label: "Bottom" },
                ] as const
              ).map(({ value, label }) => {
                const active = rule.rangeType === value;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update({ rangeType: value })}
                    className={`rounded py-1 text-[11px] transition ${
                      active
                        ? "bg-indigo-600 font-semibold text-white shadow-xs"
                        : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {isSingleSearchMode && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="font-semibold text-slate-700" htmlFor="single-search-value">
                  Search Value
                </label>
                <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                  <Search className="h-2.5 w-2.5" />
                  {rule.rangeType === "top" ? "Top → Bottom" : "Bottom → Top"}
                </span>
              </div>
              <input
                id="single-search-value"
                type="text"
                value={typeof rule.rangeValue === "string" ? rule.rangeValue : ""}
                onChange={(e) => onChange({ ...rule, rangeValue: e.target.value })}
                placeholder="e.g. Grand Total:"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              {searchResolution?.status === "found" && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  Matched cell <code className="font-mono font-bold">{searchResolution.cellRef}</code>
                </p>
              )}
              {searchResolution?.status === "not_found" && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  Not found in active sheet (will emit <code>HEADER_NOT_FOUND</code>).
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Header Range (hidden when Single is in Top/Bottom search mode) */}
      {!isSingleSearchMode && (
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="font-semibold text-slate-700">Header Range (A1)</label>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 ring-1 ring-indigo-200">
              <Link2 className="h-2.5 w-2.5" />
              Linked to Grid
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="mb-0.5 block text-[10px] text-slate-500">Start</span>
              <input
                type="text"
                value={rule.header?.start ?? ""}
                onChange={(e) => {
                  const start = e.target.value.toUpperCase().trim();
                  const end = rule.occurrence === "single" ? start : (rule.header?.end ?? start);
                  onChange({ ...rule, header: { start, end } });
                }}
                placeholder="A1"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <span className="mb-0.5 block text-[10px] text-slate-500">End</span>
              <input
                type="text"
                value={rule.header?.end ?? ""}
                disabled={rule.occurrence === "single"}
                onChange={(e) => {
                  const end = e.target.value.toUpperCase().trim();
                  onChange({ ...rule, header: { start: rule.header?.start ?? end, end } });
                }}
                placeholder="D1"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* Continuous Stopping Strategy */}
      {rule.occurrence === "continuous" && (
        <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
          <div>
            <label className="mb-1 block font-semibold text-slate-700" htmlFor="range-type-select">
              Stopping Rule (`rangeType`)
            </label>
            <select
              id="range-type-select"
              value={rule.rangeType ?? "untilBlank"}
              onChange={(e) => update({ rangeType: e.target.value as RangeType })}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              <option value="untilBlank">untilBlank — stop at first blank row/col</option>
              <option value="untilValue">untilValue — stop before matching text</option>
              <option value="limiter">limiter — fixed count of records</option>
              <option value="cellRange">cellRange — explicit end row or column</option>
            </select>
          </div>

          {rule.rangeType === "limiter" && (
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Max Records</label>
              <input
                type="number"
                min={1}
                step={1}
                value={typeof rule.rangeValue === "number" ? rule.rangeValue : ""}
                onChange={(e) => {
                  const num = Number.parseInt(e.target.value, 10);
                  onChange({ ...rule, rangeValue: Number.isNaN(num) ? null : num });
                }}
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          {rule.rangeType === "untilValue" && (
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Stop Sentinel Text</label>
              <input
                type="text"
                value={typeof rule.rangeValue === "string" ? rule.rangeValue : ""}
                onChange={(e) => onChange({ ...rule, rangeValue: e.target.value })}
                placeholder="e.g. Subtotal or YTD Total"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          {rule.rangeType === "cellRange" && (
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                {rule.direction === "below" ? "End Row Number (1-based)" : "End Column Letters"}
              </label>
              {rule.direction === "below" ? (
                <input
                  type="number"
                  min={2}
                  step={1}
                  value={typeof rule.rangeValue === "number" ? rule.rangeValue : ""}
                  onChange={(e) => {
                    const num = Number.parseInt(e.target.value, 10);
                    onChange({ ...rule, rangeValue: Number.isNaN(num) ? null : num });
                  }}
                  placeholder="e.g. 20"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              ) : (
                <input
                  type="text"
                  value={typeof rule.rangeValue === "string" ? rule.rangeValue : ""}
                  onChange={(e) =>
                    onChange({ ...rule, rangeValue: e.target.value.toUpperCase().trim() })
                  }
                  placeholder="e.g. F"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Continuous Column Fields (Optional Alias Mapping) */}
      {rule.occurrence === "continuous" && (
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="inline-flex items-center gap-1 font-semibold text-slate-700">
              <Columns3 className="h-3 w-3 text-slate-500" />
              Column Fields
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (rule.header !== null && rule.direction !== "above") {
                    const cols = extractHeaderColumns(grid, rule.header, rule.direction);
                    onChange({ ...rule, columns: cols });
                  }
                }}
                className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-200"
                title="Auto-fill snake_case column keys from header cells"
              >
                <Sparkles className="h-2.5 w-2.5" />
                Auto-fill
              </button>
              <button
                type="button"
                onClick={() => setColumnsModalOpen(true)}
                className="inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 hover:bg-indigo-100"
                title="Edit column keys and label aliases"
              >
                <Pencil className="h-2.5 w-2.5" />
                Edit
              </button>
              {rule.columns && rule.columns.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange({ ...rule, columns: null })}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  title="Clear custom column definitions"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {rule.columns && rule.columns.length > 0 ? (
            <div className="flex flex-wrap gap-1 rounded-md border border-slate-200 bg-slate-50/70 p-2">
              {rule.columns.map((col, idx) => (
                <span
                  key={`${col.key}-${idx}`}
                  title={col.labels.length > 0 ? `Labels: ${col.labels.join("; ")}` : "Positional"}
                  className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700 ring-1 ring-slate-200"
                >
                  {col.key}
                  {col.labels.length > 1 && (
                    <span className="text-[9px] text-indigo-600">+{col.labels.length - 1}</span>
                  )}
                </span>
              ))}
            </div>
          ) : (
            <p className="rounded border border-dashed border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-400">
              Optional. Click <strong>Auto-fill</strong> or <strong>Edit</strong> to map headers to{" "}
              <code>snake_case</code> keys &amp; aliases.
            </p>
          )}
        </div>
      )}

      {/* Expected Header Text (Drift Detection) */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="font-semibold text-slate-700">Expected Header Text</label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCaptureHeaders}
              className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-slate-200"
              title="Read current header text from the sheet"
            >
              <Sparkles className="h-2.5 w-2.5" />
              Capture
            </button>
            {rule.expectedHeaderText && rule.expectedHeaderText.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...rule, expectedHeaderText: null })}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                title="Disable drift check for this rule"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {rule.expectedHeaderText && rule.expectedHeaderText.length > 0 ? (
          <div className="space-y-1">
            {rule.expectedHeaderText.map((text, idx) => (
              <input
                key={idx}
                type="text"
                value={text}
                onChange={(e) => {
                  const nextArr = [...(rule.expectedHeaderText ?? [])];
                  nextArr[idx] = e.target.value;
                  onChange({ ...rule, expectedHeaderText: nextArr });
                }}
                placeholder={`Header #${idx + 1}`}
                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            ))}
          </div>
        ) : (
          <p className="rounded border border-dashed border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-400">
            Optional. Click <strong>Capture</strong> to guard against layout drift (
            <code>HEADER_MISMATCH</code>).
          </p>
        )}
      </div>

      {/* Inline Validation Issues */}
      {issues.length > 0 && (
        <div className="space-y-1 rounded-md border border-rose-200 bg-rose-50 p-2.5">
          {issues.map((issue, idx) => (
            <div key={idx} className="flex items-start gap-1.5 text-[11px] text-rose-700">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                <strong className="font-mono">
                  {issue.path.length > 0 ? issue.path.join(".") : "rule"}
                </strong>
                : {issue.message}
              </span>
            </div>
          ))}
        </div>
      )}

      <EditColumnsModal
        isOpen={columnsModalOpen}
        rule={rule}
        grid={grid}
        onClose={() => setColumnsModalOpen(false)}
        onSave={(columns) => onChange({ ...rule, columns })}
      />
    </div>
  );
}
