"use client";

import React from "react";
import type { Grid, MappingRule, ValidationIssue } from "excel-mapping";
import { AlertTriangle, Copy, Plus, Trash2 } from "lucide-react";
import { getRuleColor } from "@/lib/colors";
import { RuleForm } from "./RuleForm";

interface RulesSidebarProps {
  readonly rules: readonly MappingRule[];
  readonly grid: Grid;
  readonly selectedRuleIndex: number | null;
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

  return (
    <aside className="flex h-full min-h-0 w-80 shrink-0 flex-col border-r border-slate-200 bg-white">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-3.5 py-2.5">
        <div>
          <h2 className="text-xs font-bold tracking-wide text-slate-800 uppercase">
            Mapping Rules
          </h2>
          <p className="text-[11px] text-slate-500">
            {rules.length} {rules.length === 1 ? "rule" : "rules"} configured
          </p>
        </div>
        <button
          type="button"
          onClick={onAddRule}
          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Rule</span>
        </button>
      </div>

      {/* Rules List */}
      <div className="max-h-[42%] shrink-0 overflow-y-auto border-b border-slate-200 p-2">
        {rules.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-500">
            Click or drag cells on the spreadsheet to create your first mapping rule.
          </div>
        ) : (
          <div className="space-y-1">
            {rules.map((rule, idx) => {
              const color = getRuleColor(idx);
              const isSelected = idx === selectedRuleIndex;
              const ruleIssues = issuesByRuleIndex.get(idx) ?? [];
              const headerRef =
                rule.header === null
                  ? `${rule.rangeType === "bottom" ? "Bottom" : "Top"}: "${String(rule.rangeValue ?? "")}"`
                  : rule.header.start === rule.header.end
                    ? rule.header.start
                    : `${rule.header.start}:${rule.header.end}`;

              return (
                <div
                  key={idx}
                  onClick={() => onSelectRule(isSelected ? null : idx)}
                  onMouseEnter={() => onHoverRule(idx)}
                  onMouseLeave={() => onHoverRule(null)}
                  title={isSelected ? "Click again to deselect" : "Click to edit on grid"}
                  className={`group flex cursor-pointer items-center justify-between gap-2 rounded-md border px-2.5 py-2 transition ${
                    isSelected
                      ? "border-indigo-300 bg-indigo-50/70 shadow-2xs"
                      : "border-transparent bg-slate-50/60 hover:border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dotClass}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-mono text-xs font-semibold text-slate-900">
                          {rule.key || "(unnamed)"}
                        </span>
                        {ruleIssues.length > 0 && (
                          <AlertTriangle
                            className="h-3.5 w-3.5 shrink-0 text-rose-500"
                            aria-label="Rule has validation issues"
                          />
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                        <span className="font-mono font-medium text-slate-600">{headerRef}</span>
                        <span>•</span>
                        <span>{rule.occurrence}</span>
                        <span>•</span>
                        <span>{rule.direction}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateRule(idx);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                      title="Duplicate rule"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteRule(idx);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete rule"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Rule Editor */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {selectedRule && selectedRuleIndex !== null ? (
          <div>
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-slate-50/95 px-3.5 py-2 backdrop-blur-xs">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${getRuleColor(selectedRuleIndex).dotClass}`}
                />
                <span className="text-[11px] font-bold tracking-wide text-slate-700 uppercase">
                  Edit Rule
                </span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">{selectedRule.key}</span>
            </div>
            <RuleForm
              rule={selectedRule}
              grid={grid}
              issues={issuesByRuleIndex.get(selectedRuleIndex) ?? []}
              onChange={(next) => onUpdateRule(selectedRuleIndex, next)}
            />
          </div>
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center text-xs text-slate-400">
            Select a rule above to edit its properties, or click/drag cells on the grid to create
            one.
          </div>
        )}
      </div>
    </aside>
  );
}
