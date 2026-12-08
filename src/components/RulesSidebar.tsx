"use client";

import React from "react";
import type { Grid, MappingRule, ValidationIssue } from "excel-mapping";
import { AlertCircle, AlertTriangle, ArrowLeft, Check, Copy, Plus, Trash2 } from "lucide-react";
import { getRuleColor } from "@/lib/colors";
import { RuleForm } from "./RuleForm";

interface RulesSidebarProps {
  readonly rules: readonly MappingRule[];
  readonly grid: Grid | null;
  readonly selectedRuleIndex: number | null;
  readonly pendingSelectionLabel: string | null;
  readonly issuesByRuleIndex: ReadonlyMap<number, ValidationIssue[]>;
  readonly onSelectRule: (index: number | null) => void;
  readonly onHoverRule: (index: number | null) => void;
  readonly onAddRule: () => void;
  readonly onDuplicateRule: (index: number) => void;
  readonly onDeleteRule: (index: number) => void;
  readonly onUpdateRule: (index: number, next: MappingRule) => void;
}

export function RulesSidebar({
  rules,
  grid,
  selectedRuleIndex,
  pendingSelectionLabel,
  issuesByRuleIndex,
  onSelectRule,
  onHoverRule,
  onAddRule,
  onDuplicateRule,
  onDeleteRule,
  onUpdateRule,
}: RulesSidebarProps) {
  const selectedRule =
    selectedRuleIndex !== null && selectedRuleIndex < rules.length
      ? rules[selectedRuleIndex]
      : null;

  const selectedIssues =
    selectedRuleIndex !== null ? (issuesByRuleIndex.get(selectedRuleIndex) ?? []) : [];

  return (
    <aside
      aria-label="Mapping Rules"
      className="flex h-full min-h-0 w-[340px] shrink-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs xl:w-[370px]"
    >
      {selectedRule && selectedRuleIndex !== null ? (
        /* Single-Focus Edit View */
        <>
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => onSelectRule(null)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-200/70 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mappings ({rules.length})</span>
            </button>

            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${getRuleColor(selectedRuleIndex).dotClass}`}
                aria-hidden="true"
              />
              <span className="truncate font-mono text-xs font-semibold text-slate-800">
                {selectedRule.key || "(unnamed)"}
              </span>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <RuleForm
              rule={selectedRule}
              grid={grid}
              onChange={(next) => onUpdateRule(selectedRuleIndex, next)}
            />
          </div>

          {/* Pinned Validation Issues Banner (never buried below the fold) */}
          {selectedIssues.length > 0 && (
            <div
              role="alert"
              className="max-h-28 shrink-0 space-y-1 overflow-y-auto border-t border-rose-200 bg-rose-50 px-3.5 py-2"
            >
              {selectedIssues.map((issue, idx) => (
                <div key={idx} className="flex items-start gap-1.5 text-[11px] text-rose-800">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" aria-hidden="true" />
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

          {/* Sticky Edit Footer */}
          <div className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white p-3">
            <button
              type="button"
              onClick={() => onSelectRule(null)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Done</span>
            </button>
            <button
              type="button"
              onClick={onAddRule}
              disabled={!grid}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Another</span>
            </button>
          </div>
        </>
      ) : (
        /* Single-Focus List View */
        <>
          <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3">
            <div>
              <h2 className="text-xs font-bold tracking-wide text-slate-800 uppercase">
                Mapping Rules
              </h2>
              <p className="text-[11px] text-slate-500">
                {rules.length} {rules.length === 1 ? "mapping" : "mappings"} configured
              </p>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
            {rules.length === 0 ? (
              <div className="flex h-full items-center justify-center p-4">
                <div className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-xs leading-relaxed text-slate-600">
                  {grid
                    ? "Click or drag cells on the spreadsheet, then click Add Mapping below to add it."
                    : "Upload a sheet or click Try Sample Sheet to start configuring mappings."}
                </div>
              </div>
            ) : (
              <ul className="space-y-1.5" aria-label="Configured mapping rules">
                {rules.map((rule, idx) => {
                  const color = getRuleColor(idx);
                  const ruleIssues = issuesByRuleIndex.get(idx) ?? [];
                  const headerRef =
                    rule.header === null
                      ? `${rule.rangeType === "bottom" ? "Bottom" : "Top"}: "${String(rule.rangeValue ?? "")}"`
                      : rule.header.start === rule.header.end
                        ? rule.header.start
                        : `${rule.header.start}:${rule.header.end}`;

                  const modeLabel =
                    rule.occurrence === "single" && rule.rangeType === "exact"
                      ? "exact"
                      : rule.direction;

                  return (
                    <li
                      key={idx}
                      onMouseEnter={() => onHoverRule(idx)}
                      onMouseLeave={() => onHoverRule(null)}
                      className="group relative flex items-center justify-between gap-1 rounded-lg border border-slate-200/70 bg-slate-50/70 transition hover:border-indigo-200 hover:bg-indigo-50/40"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectRule(idx)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-inset"
                      >
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dotClass}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-mono text-xs font-semibold text-slate-900">
                              {rule.key || "(unnamed)"}
                            </span>
                            {ruleIssues.length > 0 && (
                              <AlertTriangle
                                role="img"
                                aria-label="Rule has validation issues"
                                className="h-3.5 w-3.5 shrink-0 text-rose-500"
                              />
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-600">
                            <span className="font-mono font-medium text-slate-700">{headerRef}</span>
                            <span aria-hidden="true">•</span>
                            <span>{rule.occurrence}</span>
                            <span aria-hidden="true">•</span>
                            <span>{modeLabel}</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5 pr-2 opacity-80 transition group-focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
                        <button
                          type="button"
                          onClick={() => onDuplicateRule(idx)}
                          aria-label={`Duplicate ${rule.key || "rule"}`}
                          title="Duplicate rule"
                          className="rounded p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRule(idx)}
                          aria-label={`Delete ${rule.key || "rule"}`}
                          title="Delete rule"
                          className="rounded p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Sticky Primary Action Footer */}
          <div className="shrink-0 border-t border-slate-200 bg-white p-3">
            <button
              type="button"
              onClick={onAddRule}
              disabled={!grid}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>
                {pendingSelectionLabel
                  ? `Add Mapping (${pendingSelectionLabel})`
                  : "Add Mapping"}
              </span>
            </button>
            {!grid && (
              <p className="mt-1.5 text-center text-[11px] text-slate-500">
                Upload a sheet first to add mappings
              </p>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
