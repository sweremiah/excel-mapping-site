"use client";

import React from "react";
import type { Grid, MappingRule, ValidationIssue } from "excel-mapping";
import { AlertCircle, Check, Plus } from "lucide-react";
import { RuleForm } from "./RuleForm";

interface RulesSidebarProps {
  readonly grid: Grid | null;
  readonly allRules: readonly MappingRule[];
  readonly draftRule: MappingRule | null;
  readonly isEditingExisting: boolean;
  readonly canCommitDraft: boolean;
  readonly draftIssues: readonly ValidationIssue[];
  readonly pendingSelectionLabel: string | null;
  readonly onStartNewDraft: () => void;
  readonly onUpdateDraft: (next: MappingRule) => void;
  readonly onCommitDraft: () => void;
  readonly onCancelDraft: () => void;
}

export function RulesSidebar({
  grid,
  allRules,
  draftRule,
  isEditingExisting,
  canCommitDraft,
  draftIssues,
  pendingSelectionLabel,
  onStartNewDraft,
  onUpdateDraft,
  onCommitDraft,
  onCancelDraft,
}: RulesSidebarProps) {
  return (
    <aside
      aria-label="Mapping Section"
      data-keep-selection="true"
      className="flex h-full min-h-0 w-[296px] shrink-0 flex-col xl:w-[310px]"
    >
      <section
        aria-label="Mapping Section"
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-300/80 bg-white shadow-xs"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-accent-600" aria-hidden="true" />
            <h2 className="text-xs font-bold tracking-wide text-slate-900 uppercase">
              Mapping Section
            </h2>
          </div>
          {draftRule && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                isEditingExisting
                  ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                  : "bg-accent-50 text-accent-700 ring-1 ring-accent-200"
              }`}
            >
              {isEditingExisting ? "Editing" : "New"}
            </span>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {draftRule ? (
            <div data-keep-selection="true">
              <RuleForm rule={draftRule} allRules={allRules} grid={grid} onChange={onUpdateDraft} />

              {draftIssues.length > 0 && (
                <div
                  role="alert"
                  className="mx-3.5 mb-3 space-y-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2"
                >
                  {draftIssues.map((issue, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-[11px] text-rose-800">
                      <AlertCircle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600"
                        aria-hidden="true"
                      />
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

              <div className="flex items-center gap-2 px-3.5 pb-4">
                <button
                  type="button"
                  onClick={onCancelDraft}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-1"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!canCommitDraft}
                  onClick={onCommitDraft}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition duration-200 ease-out hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                >
                  {isEditingExisting ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Save Changes</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add Mapping</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 p-4 text-center">
              <p className="rounded-lg border border-dashed border-slate-200 px-3.5 py-5 text-xs leading-relaxed text-slate-600">
                {grid
                  ? "Select a cell on the spreadsheet or click Add Mapping below to configure a rule."
                  : "Upload a sheet first to configure mapping rules."}
              </p>
              <button
                type="button"
                onClick={onStartNewDraft}
                disabled={!grid}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition duration-200 ease-out hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {pendingSelectionLabel
                    ? `Add Mapping (${pendingSelectionLabel})`
                    : "Add Mapping"}
                </span>
              </button>
              {!grid && (
                <p className="text-[11px] text-slate-500">
                  Upload a sheet first to add mappings
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </aside>
  );
}
