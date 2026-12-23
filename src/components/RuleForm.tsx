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
import { normalizeRule } from "@/lib/ruleHelpers";
import { EditColumnsModal } from "./EditColumnsModal";

interface RuleFormProps {
  readonly rule: MappingRule;
  readonly allRules: readonly MappingRule[];
  readonly grid: Grid | null;
  readonly onChange: (next: MappingRule) => void;
}

export function RuleForm({ rule, allRules, grid, onChange }: RuleFormProps) {
  const [columnsModalOpen, setColumnsModalOpen] = useState(false);

  const isSingleSearchMode =
    rule.occurrence === "single" && (rule.rangeType === "top" || rule.rangeType === "bottom");
  const isSingleExactMode = rule.occurrence === "single" && rule.rangeType === "exact";
  const isContinuous = rule.occurrence === "continuous";
  const hasHeader = rule.hasHeader ?? true;
  const isConnected = isContinuous && !hasHeader && Boolean(rule.parentKey);

  const availableParents = useMemo(
    () =>
      allRules.filter(
        (r) =>
          r.key !== rule.key &&
          r.occurrence === "continuous" &&
          (r.hasHeader ?? true) &&
          !r.parentKey,
      ),
    [allRules, rule.key],
  );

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
    onChange(shouldNormalize ? normalizeRule(merged, allRules) : merged);
  };

  const handleNormalizeKey = () => {
    const normalized = suggestKey(rule.key) || "field";
    onChange({ ...rule, key: normalized });
  };

  const keyValid = isValidKey(rule.key);

  return (
    <div data-keep-selection="true" className="space-y-3.5 p-3.5 text-xs">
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
              className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-600 hover:text-accent-700"
            >
              <Wand2 className="h-3 w-3" />
              Fix to snake_case
            </button>
          )}
        </div>
        <div className="relative">
          <input
            id="rule-key-input"
            type="text"
            value={rule.key}
            aria-invalid={!keyValid}
            onChange={(e) => onChange({ ...rule, key: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Tab" && rule.key.trim().length > 0) {
                const normalized = suggestKey(rule.key) || "field";
                if (normalized !== rule.key) {
                  onChange({ ...rule, key: normalized });
                }
              }
            }}
            placeholder="e.g. invoice_no"
            className={`w-full rounded-md border py-1.5 pl-2.5 font-mono text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 ${
              !keyValid && rule.key.trim().length > 0 ? "pr-16" : "pr-2.5"
            } ${
              keyValid
                ? "border-slate-200 bg-white text-slate-900 focus:border-accent-500 focus-visible:ring-accent-500/30"
                : "border-rose-300 bg-rose-50/40 text-rose-900 focus:border-rose-500 focus-visible:ring-rose-500/30"
            }`}
          />
          {!keyValid && rule.key.trim().length > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[10px] font-medium text-slate-400 select-none"
            >
              Hit Tab →
            </span>
          )}
        </div>
      </div>

      {/* Occurrence, Start From (Single), & Direction */}
      <div className="space-y-2.5">
        <fieldset>
          <legend className="mb-1 block font-semibold text-slate-700">Occurrence</legend>
          <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
            {(
              [
                {
                  value: "single",
                  label: "Single",
                  desc: "Extract one value from a single header, exact cell, or text search.",
                },
                {
                  value: "continuous",
                  label: "Continuous",
                  desc: "Extract a repeating table or series of records from a header range.",
                },
              ] as const
            ).map(({ value, label, desc }) => {
              const active = rule.occurrence === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  title={desc}
                  onClick={() =>
                    update(
                      value === "continuous" && rule.occurrence !== "continuous"
                        ? { occurrence: "continuous", direction: "below" }
                        : { occurrence: value },
                    )
                  }
                  className={`rounded py-1.5 text-[11px] transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                    active
                      ? "bg-white font-semibold text-accent-700 shadow-xs ring-1 ring-accent-200"
                      : "font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Single Occurrence: Start From (above Direction) */}
        {rule.occurrence === "single" && (
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <fieldset>
              <legend className="mb-1 block font-semibold text-slate-700">Start From</legend>
              <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100/80 p-1">
                {(
                  [
                    {
                      value: null,
                      label: "Fixed Cell",
                      desc: "Use a fixed A1 header cell and read the adjacent cell in the chosen direction.",
                    },
                    {
                      value: "exact",
                      label: "Exact Cell",
                      desc: "Retrieve the value directly from this exact A1 cell (no direction offset).",
                    },
                    {
                      value: "top",
                      label: "Top",
                      desc: "Scan top-to-bottom for matching text, then read in the chosen direction.",
                    },
                    {
                      value: "bottom",
                      label: "Bottom",
                      desc: "Scan bottom-to-top for matching text, then read in the chosen direction.",
                    },
                  ] as const
                ).map(({ value, label, desc }) => {
                  const active = rule.rangeType === value;
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={active}
                      title={desc}
                      onClick={() => update({ rangeType: value })}
                      className={`rounded py-1.5 text-[11px] transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                        active
                          ? "bg-white font-semibold text-accent-700 shadow-xs ring-1 ring-accent-200"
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
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30"
                />
                {searchResolution?.status === "found" && (
                  <p
                    role="status"
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700"
                  >
                    <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    Matched cell{" "}
                    <code className="font-mono font-bold">{searchResolution.cellRef}</code>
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

        {/* Continuous Sub-Mode: Has Header & Optional Connect To Parent */}
        {isContinuous && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-slate-700">
              <span>Has Header Row / Column</span>
              <input
                type="checkbox"
                checked={hasHeader}
                onChange={(e) => {
                  const nextHasHeader = e.target.checked;
                  const nextCols =
                    grid && rule.header && rule.direction !== "above"
                      ? extractHeaderColumns(grid, rule.header, rule.direction, {
                          hasHeader: nextHasHeader,
                        })
                      : null;
                  update({
                    hasHeader: nextHasHeader ? undefined : false,
                    parentKey: nextHasHeader ? undefined : rule.parentKey,
                    primary: nextHasHeader ? rule.primary : undefined,
                    columns: nextCols && nextCols.length > 0 ? nextCols : null,
                  });
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-accent-600 accent-accent-600 focus:ring-accent-500"
              />
            </label>

            {!hasHeader && (
              <div className="space-y-1.5 border-t border-slate-200/70 pt-2">
                <label
                  htmlFor="rule-parent-select"
                  className="block text-[11px] font-semibold text-slate-700"
                >
                  Connect To Parent Mapping (optional)
                </label>
                <select
                  id="rule-parent-select"
                  value={rule.parentKey ?? ""}
                  onChange={(e) => {
                    const nextParentKey = e.target.value || null;
                    const parent = nextParentKey
                      ? availableParents.find((p) => p.key === nextParentKey)
                      : null;
                    const nextDir =
                      parent && parent.direction !== "above" ? parent.direction : rule.direction;
                    const nextCols =
                      grid && rule.header && nextDir !== "above"
                        ? extractHeaderColumns(grid, rule.header, nextDir, { hasHeader: false })
                        : rule.columns;
                    update({
                      parentKey: nextParentKey ?? undefined,
                      columns: nextCols,
                    });
                  }}
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30"
                >
                  <option value="">None (Standalone Headerless)</option>
                  {availableParents.map((parent) => (
                    <option key={parent.key} value={parent.key}>
                      {parent.key}
                    </option>
                  ))}
                </select>
                {isConnected && (
                  <p className="text-[10px] leading-snug text-sky-700">
                    Inherits Direction, Stopping Rule &amp; Skip Blank from{" "}
                    <code className="font-mono font-semibold">{rule.parentKey}</code>.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {!isSingleExactMode && (
          <fieldset disabled={isConnected} className={isConnected ? "opacity-60" : ""}>
            <legend className="mb-1 block font-semibold text-slate-700">Direction</legend>
            <div
              className={`grid gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 ${
                rule.occurrence === "single" ? "grid-cols-2" : "grid-cols-3"
              }`}
            >
              {(rule.occurrence === "single"
                ? ([
                    {
                      value: "above",
                      label: "Above",
                      Icon: ArrowUp,
                      desc: "Read the cell directly above the header cell.",
                    },
                    {
                      value: "below",
                      label: "Below",
                      Icon: ArrowDown,
                      desc: "Read the cell directly below the header cell.",
                    },
                    {
                      value: "right",
                      label: "Right",
                      Icon: ArrowRight,
                      desc: "Read the cell directly to the right of the header cell.",
                    },
                    {
                      value: "left",
                      label: "Left",
                      Icon: ArrowLeft,
                      desc: "Read the cell directly to the left of the header cell.",
                    },
                  ] as const)
                : ([
                    {
                      value: "below",
                      label: "Below",
                      Icon: ArrowDown,
                      desc: "Extract rows downward below a horizontal header row.",
                    },
                    {
                      value: "right",
                      label: "Right",
                      Icon: ArrowRight,
                      desc: "Extract columns rightward from a vertical header column.",
                    },
                    {
                      value: "left",
                      label: "Left",
                      Icon: ArrowLeft,
                      desc: "Extract columns leftward from a vertical header column.",
                    },
                  ] as const)
              ).map(({ value, label, Icon, desc }) => {
                const active = rule.direction === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    title={desc}
                    onClick={() => update({ direction: value })}
                    className={`inline-flex items-center justify-center gap-1 rounded py-1.5 text-[11px] transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                      active
                        ? "bg-white font-semibold text-accent-700 shadow-xs ring-1 ring-accent-200"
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
                  : isConnected
                    ? rule.direction === "below"
                      ? "Target Column(s) (A1)"
                      : "Target Row(s) (A1)"
                    : !hasHeader
                      ? "Start Range (A1)"
                      : "Header Range (A1)"}
            </label>
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2 py-0.5 text-[10px] font-medium text-accent-700 ring-1 ring-accent-200">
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
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30"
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
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30"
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
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Continuous Stopping Strategy */}
      {rule.occurrence === "continuous" && (
        <fieldset
          disabled={isConnected}
          className={`space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 ${isConnected ? "opacity-60" : ""}`}
        >
          <div>
            <label className="mb-1 block font-semibold text-slate-700" htmlFor="range-type-select">
              Stopping Rule
            </label>
            <select
              id="range-type-select"
              value={rule.rangeType ?? "untilBlank"}
              onChange={(e) => update({ rangeType: e.target.value as RangeType })}
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30 disabled:cursor-not-allowed disabled:bg-slate-100"
            >
              <option value="untilBlank">Until Blank</option>
              <option value="untilValue">Until Text</option>
              <option value="limiter">Fixed Count</option>
              <option value="cellRange">End Row / Col</option>
            </select>
          </div>

          {rule.rangeType === "limiter" && (
            <div>
              <label htmlFor="rule-max-records" className="mb-1 block font-semibold text-slate-700">
                Record Count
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
                placeholder="e.g. 5"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30"
              />
            </div>
          )}

          {rule.rangeType === "untilValue" && (
            <div>
              <label htmlFor="rule-stop-sentinel" className="mb-1 block font-semibold text-slate-700">
                Stop Before Text
              </label>
              <input
                id="rule-stop-sentinel"
                type="text"
                value={typeof rule.rangeValue === "string" ? rule.rangeValue : ""}
                onChange={(e) => onChange({ ...rule, rangeValue: e.target.value })}
                placeholder="e.g. Subtotal"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30"
              />
            </div>
          )}

          {rule.rangeType === "cellRange" && (
            <div>
              <label htmlFor="rule-cell-range-end" className="mb-1 block font-semibold text-slate-700">
                {rule.direction === "below" ? "End Row" : "End Column"}
              </label>
              {rule.direction === "below" ? (
                <input
                  id="rule-cell-range-end"
                  type="number"
                  min={hasHeader ? 2 : 1}
                  step={1}
                  value={typeof rule.rangeValue === "number" ? rule.rangeValue : ""}
                  onChange={(e) => {
                    const num = Number.parseInt(e.target.value, 10);
                    onChange({ ...rule, rangeValue: Number.isNaN(num) ? null : num });
                  }}
                  placeholder="e.g. 20"
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30"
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
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/30"
                />
              )}
            </div>
          )}

          {rule.rangeType !== "untilBlank" && (
            <label className="flex cursor-pointer items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-[11px] font-medium text-slate-700">
              <span>
                {rule.direction === "below" ? "Skip blank rows" : "Skip blank columns"}
              </span>
              <input
                type="checkbox"
                checked={rule.skipBlank === true}
                onChange={(e) => update({ skipBlank: e.target.checked ? true : undefined })}
                className="h-3.5 w-3.5 rounded border-slate-300 text-accent-600 accent-accent-600 focus:ring-accent-500"
              />
            </label>
          )}
        </fieldset>
      )}

      {/* Continuous Column Fields (Optional Alias Mapping) */}
      {rule.occurrence === "continuous" && (
        <div className="space-y-2 rounded-lg border border-accent-200/70 bg-accent-50/35 p-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <Columns3 className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
              Column Fields
              {rule.columns && rule.columns.length > 0 && (
                <span className="rounded-full bg-accent-100 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-accent-700">
                  {rule.columns.length}
                </span>
              )}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!grid || rule.header === null || rule.direction === "above"}
                onClick={() => {
                  if (grid && rule.header !== null && rule.direction !== "above") {
                    const cols = extractHeaderColumns(grid, rule.header, rule.direction, {
                      hasHeader,
                    });
                    onChange({ ...rule, columns: cols });
                  }
                }}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 disabled:cursor-not-allowed disabled:opacity-45"
                title={
                  grid
                    ? "Auto-fill snake_case column keys from header cells"
                    : "Upload a sheet first to auto-fill from cells"
                }
              >
                <Sparkles className="h-3 w-3 text-accent-500" aria-hidden="true" />
                Auto-fill
              </button>
              {rule.columns && rule.columns.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange({ ...rule, columns: null })}
                  aria-label="Clear custom column definitions"
                  className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                  title="Clear custom column definitions"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setColumnsModalOpen(true)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-accent-200 bg-white px-3 py-2 text-xs font-semibold text-accent-700 shadow-2xs transition hover:border-accent-300 hover:bg-accent-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-1"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {rule.columns && rule.columns.length > 0
                ? `Edit Column Fields (${rule.columns.length})`
                : "Edit Column Fields"}
            </span>
          </button>

          {rule.columns && rule.columns.length > 0 ? (
            <div className="flex flex-wrap gap-1 rounded-md border border-slate-200 bg-white p-2">
              {rule.columns.map((col, idx) => (
                <span
                  key={`${col.key}-${idx}`}
                  title={col.labels.length > 0 ? `Labels: ${col.labels.join("; ")}` : "Positional"}
                  className="inline-flex items-center gap-1 rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700 ring-1 ring-slate-200"
                >
                  {col.key}
                  {col.labels.length > 1 && (
                    <span className="text-[9px] text-accent-600">+{col.labels.length - 1}</span>
                  )}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] leading-snug text-slate-600">
              Open the column editor to customize <code>snake_case</code> keys and header aliases.
            </p>
          )}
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
