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
  readonly grid: Grid | null;
  readonly onChange: (next: MappingRule) => void;
}

export function RuleForm({ rule, grid, onChange }: RuleFormProps) {
  const [columnsModalOpen, setColumnsModalOpen] = useState(false);

  const isSingleSearchMode =
    rule.occurrence === "single" && (rule.rangeType === "top" || rule.rangeType === "bottom");
  const isSingleExactMode = rule.occurrence === "single" && rule.rangeType === "exact";

  const searchResolution = useMemo(() => {
    if (!isSingleSearchMode || !grid) return null;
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
    if (!grid) return;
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
          aria-invalid={!keyValid}
          onChange={(e) => onChange({ ...rule, key: e.target.value })}
          placeholder="e.g. invoice_no"
          className={`w-full rounded-md border px-2.5 py-1.5 font-mono text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 ${
            keyValid
              ? "border-slate-200 bg-white text-slate-900 focus:border-indigo-500 focus-visible:ring-indigo-500/30"
              : "border-rose-300 bg-rose-50/40 text-rose-900 focus:border-rose-500 focus-visible:ring-rose-500/30"
          }`}
        />
      </div>

      {/* Occurrence & Direction */}
      <div className="space-y-2.5">
        <fieldset>
          <legend className="mb-1 block font-semibold text-slate-700">Occurrence</legend>
          <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
            {(["single", "continuous"] as Occurrence[]).map((occ) => {
              const active = rule.occurrence === occ;
              return (
                <button
                  key={occ}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ occurrence: occ })}
                  className={`rounded py-1.5 text-[11px] capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    active
                      ? "bg-white font-semibold text-indigo-700 shadow-xs ring-1 ring-indigo-200"
                      : "font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                  }`}
                >
                  {occ}
                </button>
              );
            })}
          </div>
        </fieldset>

        {!isSingleExactMode && (
          <fieldset>
            <legend className="mb-1 block font-semibold text-slate-700">Direction</legend>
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
                    className={`inline-flex items-center justify-center gap-1 rounded py-1.5 text-[11px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      active
                        ? "bg-white font-semibold text-indigo-700 shadow-xs ring-1 ring-indigo-200"
                        : "font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
      </div>

      {/* Single Occurrence: Start From (Fixed Cell / Exact Cell / Top / Bottom) */}
      {rule.occurrence === "single" && (
        <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
          <fieldset>
            <legend className="mb-1 block font-semibold text-slate-700">Start From</legend>
            <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100/80 p-1">
              {(
                [
                  { value: null, label: "Fixed Cell" },
                  { value: "exact", label: "Exact Cell" },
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
                    className={`rounded py-1.5 text-[11px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      active
                        ? "bg-white font-semibold text-indigo-700 shadow-xs ring-1 ring-indigo-200"
                        : "font-medium text-slate-600 hover:bg-slate-200/60 hover:text-slate-900"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {isSingleSearchMode && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="font-semibold text-slate-700" htmlFor="single-search-value">
                  Search Value
                </label>
                <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                  <Search className="h-2.5 w-2.5" aria-hidden="true" />
                  {rule.rangeType === "top" ? "Top → Bottom" : "Bottom → Top"}
                </span>
              </div>
              <input
                id="single-search-value"
                type="text"
                value={typeof rule.rangeValue === "string" ? rule.rangeValue : ""}
                onChange={(e) => onChange({ ...rule, rangeValue: e.target.value })}
                placeholder="e.g. Grand Total:"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
              />
              {searchResolution?.status === "found" && (
                <p
                  role="status"
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700"
                >
                  <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                  Matched cell <code className="font-mono font-bold">{searchResolution.cellRef}</code>
                </p>
              )}
              {searchResolution?.status === "not_found" && (
                <p
                  role="status"
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700"
                >
                  <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                  Not found in active sheet (will emit <code>HEADER_NOT_FOUND</code>).
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Header / Target Cell Range (hidden when Single is in Top/Bottom search mode) */}
      {!isSingleSearchMode && (
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="rule-header-start"
              className="font-semibold text-slate-700"
            >
              {isSingleExactMode
                ? "Target Cell (A1)"
                : rule.occurrence === "single"
                  ? "Header Cell (A1)"
                  : "Header Range (A1)"}
            </label>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 ring-1 ring-indigo-200">
              <Link2 className="h-2.5 w-2.5" aria-hidden="true" />
              Linked to Grid
            </span>
          </div>
          {isSingleExactMode && (
            <p className="mb-1.5 text-[11px] text-slate-500">
              Retrieves the value directly from this exact cell.
            </p>
          )}

          {rule.occurrence === "single" ? (
            <input
              id="rule-header-start"
              type="text"
              value={rule.header?.start ?? ""}
              onChange={(e) => {
                const start = e.target.value.toUpperCase().trim();
                onChange({ ...rule, header: { start, end: start } });
              }}
              placeholder="A1"
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
            />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="rule-header-start" className="mb-0.5 block text-[10px] text-slate-600">
                  Start
                </label>
                <input
                  id="rule-header-start"
                  type="text"
                  value={rule.header?.start ?? ""}
                  onChange={(e) => {
                    const start = e.target.value.toUpperCase().trim();
                    const end = rule.header?.end ?? start;
                    onChange({ ...rule, header: { start, end } });
                  }}
                  placeholder="A1"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
                />
              </div>
              <div>
                <label htmlFor="rule-header-end" className="mb-0.5 block text-[10px] text-slate-600">
                  End
                </label>
                <input
                  id="rule-header-end"
                  type="text"
                  value={rule.header?.end ?? ""}
                  onChange={(e) => {
                    const end = e.target.value.toUpperCase().trim();
                    onChange({ ...rule, header: { start: rule.header?.start ?? end, end } });
                  }}
                  placeholder="D1"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Continuous Stopping Strategy */}
      {rule.occurrence === "continuous" && (
        <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
          <div>
            <label className="mb-1 block font-semibold text-slate-700" htmlFor="range-type-select">
              Stopping Rule
            </label>
            <select
              id="range-type-select"
              value={rule.rangeType ?? "untilBlank"}
              onChange={(e) => update({ rangeType: e.target.value as RangeType })}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
            >
              <option value="untilBlank">Stop at first blank row/col (untilBlank)</option>
              <option value="untilValue">Stop before matching text (untilValue)</option>
              <option value="limiter">Fixed number of records (limiter)</option>
              <option value="cellRange">Explicit end row or column (cellRange)</option>
            </select>
          </div>

          {rule.rangeType === "limiter" && (
            <div>
              <label htmlFor="rule-max-records" className="mb-1 block font-semibold text-slate-700">
                Max Records
              </label>
              <input
                id="rule-max-records"
                type="number"
                min={1}
                step={1}
                value={typeof rule.rangeValue === "number" ? rule.rangeValue : ""}
                onChange={(e) => {
                  const num = Number.parseInt(e.target.value, 10);
                  onChange({ ...rule, rangeValue: Number.isNaN(num) ? null : num });
                }}
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
              />
            </div>
          )}

          {rule.rangeType === "untilValue" && (
            <div>
              <label htmlFor="rule-stop-sentinel" className="mb-1 block font-semibold text-slate-700">
                Stop Sentinel Text
              </label>
              <input
                id="rule-stop-sentinel"
                type="text"
                value={typeof rule.rangeValue === "string" ? rule.rangeValue : ""}
                onChange={(e) => onChange({ ...rule, rangeValue: e.target.value })}
                placeholder="e.g. Subtotal or YTD Total"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
              />
            </div>
          )}

          {rule.rangeType === "cellRange" && (
            <div>
              <label htmlFor="rule-cell-range-end" className="mb-1 block font-semibold text-slate-700">
                {rule.direction === "below" ? "End Row Number (1-based)" : "End Column Letters"}
              </label>
              {rule.direction === "below" ? (
                <input
                  id="rule-cell-range-end"
                  type="number"
                  min={2}
                  step={1}
                  value={typeof rule.rangeValue === "number" ? rule.rangeValue : ""}
                  onChange={(e) => {
                    const num = Number.parseInt(e.target.value, 10);
                    onChange({ ...rule, rangeValue: Number.isNaN(num) ? null : num });
                  }}
                  placeholder="e.g. 20"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
                />
              ) : (
                <input
                  id="rule-cell-range-end"
                  type="text"
                  value={typeof rule.rangeValue === "string" ? rule.rangeValue : ""}
                  onChange={(e) =>
                    onChange({ ...rule, rangeValue: e.target.value.toUpperCase().trim() })
                  }
                  placeholder="e.g. F"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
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
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
              <Columns3 className="h-3 w-3 text-slate-500" aria-hidden="true" />
              Column Fields
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!grid || rule.header === null || rule.direction === "above"}
                onClick={() => {
                  if (grid && rule.header !== null && rule.direction !== "above") {
                    const cols = extractHeaderColumns(grid, rule.header, rule.direction);
                    onChange({ ...rule, columns: cols });
                  }
                }}
                className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-45"
                title={
                  grid
                    ? "Auto-fill snake_case column keys from header cells"
                    : "Upload a sheet first to auto-fill from cells"
                }
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Auto-fill
              </button>
              <button
                type="button"
                onClick={() => setColumnsModalOpen(true)}
                className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                title="Edit column keys and label aliases"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                Edit
              </button>
              {rule.columns && rule.columns.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange({ ...rule, columns: null })}
                  aria-label="Clear custom column definitions"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  title="Clear custom column definitions"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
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
            <p className="rounded border border-dashed border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-500">
              Optional. Click <strong>Auto-fill</strong> or <strong>Edit</strong> to map headers to{" "}
              <code>snake_case</code> keys &amp; aliases.
            </p>
          )}
        </div>
      )}

      {/* Expected Header Text (Drift Detection) */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="font-semibold text-slate-700">Expected Header Text</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!grid}
              onClick={handleCaptureHeaders}
              className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-45"
              title={
                grid
                  ? "Read current header text from the sheet"
                  : "Upload a sheet first to capture header text"
              }
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Capture
            </button>
            {rule.expectedHeaderText && rule.expectedHeaderText.length > 0 && (
              <button
                type="button"
                onClick={() => onChange({ ...rule, expectedHeaderText: null })}
                aria-label="Disable drift check for this rule"
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                title="Disable drift check for this rule"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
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
                aria-label={`Expected header #${idx + 1}`}
                value={text}
                onChange={(e) => {
                  const nextArr = [...(rule.expectedHeaderText ?? [])];
                  nextArr[idx] = e.target.value;
                  onChange({ ...rule, expectedHeaderText: nextArr });
                }}
                placeholder={`Header #${idx + 1}`}
                className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-800 focus:border-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
              />
            ))}
          </div>
        ) : (
          <p className="rounded border border-dashed border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-500">
            Optional. Click <strong>Capture</strong> to guard against layout drift (
            <code>HEADER_MISMATCH</code>).
          </p>
        )}
      </div>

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
