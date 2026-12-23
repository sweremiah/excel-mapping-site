"use client";

import React, { useEffect, useRef, useState } from "react";
import type { MappingRule, ValidationIssue } from "excel-mapping";
import { AlertTriangle, Code2, Copy, KeyRound, Trash2 } from "lucide-react";
import { getRuleColor } from "@/lib/colors";

interface MappedValuesCardProps {
  readonly rules: readonly MappingRule[];
  readonly previewedRuleIndex: number | null;
  readonly issuesByRuleIndex: ReadonlyMap<number, ValidationIssue[]>;
  readonly onClickMappedValue: (index: number) => void;
  readonly onHoverRule: (index: number | null) => void;
  readonly onTogglePrimary: (index: number) => void;
  readonly onCopyRowCode: (index: number) => void;
  readonly onDuplicateRule: (index: number) => void;
  readonly onDeleteRule: (index: number) => void;
}

const HOVER_ENTER_DEBOUNCE_MS = 120;
const HOVER_LEAVE_DEBOUNCE_MS = 80;

export function MappedValuesCard({
  rules,
  previewedRuleIndex,
  issuesByRuleIndex,
  onClickMappedValue,
  onHoverRule,
  onTogglePrimary,
  onCopyRowCode,
  onDuplicateRule,
  onDeleteRule,
}: MappedValuesCardProps) {
  const hoverTimerRef = useRef<number | null>(null);
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const scheduleHover = (index: number | null) => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }
    const delay = index === null ? HOVER_LEAVE_DEBOUNCE_MS : HOVER_ENTER_DEBOUNCE_MS;
    hoverTimerRef.current = window.setTimeout(() => {
      onHoverRule(index);
      hoverTimerRef.current = null;
    }, delay);
  };

  const handleSelectMappedItem = (idx: number) => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    onHoverRule(null);
    onClickMappedValue(idx);
  };

  return (
    <section
      aria-label="Mapped Values"
      data-tour="mapped-values"
      className="flex max-h-[42%] min-h-0 shrink-0 flex-col overflow-hidden rounded-xl border border-slate-300/80 bg-white shadow-xs"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
          <h2 className="text-xs font-bold tracking-wide text-slate-900 uppercase">
            Mapped Values
          </h2>
          <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200 tabular-nums">
            {rules.length}
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
        {rules.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-xs leading-relaxed text-slate-600">
            No mapped values yet. Configure a rule and click Add Mapping.
          </div>
        ) : (
          <ul className="space-y-1.5" aria-label="Mapped values">
            {rules.map((rule, idx) => {
              const color = getRuleColor(idx);
              const isPreviewed = idx === previewedRuleIndex;
              const ruleIssues = issuesByRuleIndex.get(idx) ?? [];
              const isHeaderless = rule.occurrence === "continuous" && rule.hasHeader === false;
              const isConnected = Boolean(rule.parentKey);
              const canBePrimary =
                rule.occurrence === "continuous" && (rule.hasHeader ?? true) && !isConnected;
              const connectedChildCount = rules.filter((r) => r.parentKey === rule.key).length;
              const isConfirmingDelete = confirmDeleteIdx === idx;

              return (
                <li
                  key={idx}
                  onMouseEnter={() => scheduleHover(idx)}
                  onMouseLeave={() => scheduleHover(null)}
                  className={`group relative rounded-lg border transition-all duration-200 ease-out ${
                    isPreviewed
                      ? "border-accent-300 bg-accent-50/75 shadow-2xs"
                      : "border-slate-200/70 bg-slate-50/70 hover:border-accent-200 hover:bg-accent-50/50 hover:shadow-2xs"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      aria-pressed={isPreviewed}
                      onClick={() => handleSelectMappedItem(idx)}
                      className="flex min-w-0 flex-1 flex-col items-start gap-1 rounded-lg px-2.5 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-inset"
                    >
                      <div className="flex w-full min-w-0 items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full transition-transform duration-200 ease-out group-hover:scale-125 ${color.dotClass}`}
                          aria-hidden="true"
                        />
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

                      {(rule.primary || isHeaderless || isConnected) && (
                        <div className="flex flex-wrap items-center gap-1 pl-4">
                          {rule.primary && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.2 text-[9px] font-semibold text-amber-800 ring-1 ring-amber-200">
                              Primary
                            </span>
                          )}
                          {isHeaderless && !isConnected && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.2 text-[9px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                              No Header
                            </span>
                          )}
                          {isConnected && (
                            <span className="rounded bg-sky-50 px-1.5 py-0.2 text-[9px] font-semibold text-sky-700 ring-1 ring-sky-200">
                              Connected: {rule.parentKey}
                            </span>
                          )}
                        </div>
                      )}
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5 pr-1.5 opacity-85 transition-opacity duration-200 ease-out group-focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
                      {canBePrimary && (
                        <button
                          type="button"
                          onClick={() => onTogglePrimary(idx)}
                          aria-pressed={rule.primary === true}
                          aria-label={
                            rule.primary
                              ? `Unset ${rule.key} as primary key`
                              : `Set ${rule.key} as primary key`
                          }
                          title={
                            rule.primary
                              ? "Unset Primary Key validator"
                              : "Set as Primary Key validator"
                          }
                          className={`rounded p-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                            rule.primary
                              ? "bg-amber-100 text-amber-700 hover:bg-amber-200"
                              : "text-slate-500 hover:bg-white hover:text-amber-700"
                          }`}
                        >
                          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      {!isConnected && (
                        <button
                          type="button"
                          onClick={() => onCopyRowCode(idx)}
                          aria-label={`Copy code snippet for ${rule.key || "rule"}`}
                          title="Copy extraction code snippet"
                          className="rounded p-1.5 text-slate-500 transition-colors duration-150 hover:bg-white hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                        >
                          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDuplicateRule(idx)}
                        aria-label={`Duplicate ${rule.key || "rule"}`}
                        title="Duplicate rule"
                        className="rounded p-1.5 text-slate-500 transition-colors duration-150 hover:bg-white hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (connectedChildCount > 0) {
                            setConfirmDeleteIdx(idx);
                          } else {
                            onDeleteRule(idx);
                          }
                        }}
                        aria-label={`Delete ${rule.key || "rule"}`}
                        title="Delete rule"
                        className="rounded p-1.5 text-slate-500 transition-colors duration-150 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isConfirmingDelete && (
                    <div className="flex items-center justify-between gap-2 border-t border-rose-200 bg-rose-50/90 px-2.5 py-1.5 text-[10px] text-rose-800">
                      <span>
                        Also deletes {connectedChildCount} connected{" "}
                        {connectedChildCount === 1 ? "child" : "children"}.
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteIdx(null)}
                          className="rounded bg-white px-1.5 py-0.5 font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteIdx(null);
                            onDeleteRule(idx);
                          }}
                          className="rounded bg-rose-600 px-1.5 py-0.5 font-semibold text-white hover:bg-rose-700"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
