"use client";

import React, { useEffect, useRef } from "react";
import type { MappingRule, ValidationIssue } from "excel-mapping";
import { AlertTriangle, Copy, Trash2 } from "lucide-react";
import { getRuleColor } from "@/lib/colors";

interface MappedValuesCardProps {
  readonly rules: readonly MappingRule[];
  readonly previewedRuleIndex: number | null;
  readonly issuesByRuleIndex: ReadonlyMap<number, ValidationIssue[]>;
  readonly onClickMappedValue: (index: number) => void;
  readonly onHoverRule: (index: number | null) => void;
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
  onDuplicateRule,
  onDeleteRule,
}: MappedValuesCardProps) {
  const hoverTimerRef = useRef<number | null>(null);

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

                return (
                  <li
                    key={idx}
                    onMouseEnter={() => scheduleHover(idx)}
                    onMouseLeave={() => scheduleHover(null)}
                    className={`group relative flex items-center justify-between gap-1 rounded-lg border transition-all duration-200 ease-out ${
                      isPreviewed
                        ? "border-accent-300 bg-accent-50/75 shadow-2xs"
                        : "border-slate-200/70 bg-slate-50/70 hover:border-accent-200 hover:bg-accent-50/50 hover:shadow-2xs"
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={isPreviewed}
                      onClick={() => handleSelectMappedItem(idx)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-inset"
                    >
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
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5 pr-1.5 opacity-80 transition-opacity duration-200 ease-out group-focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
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
                        onClick={() => onDeleteRule(idx)}
                        aria-label={`Delete ${rule.key || "rule"}`}
                        title="Delete rule"
                        className="rounded p-1.5 text-slate-500 transition-colors duration-150 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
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
    </section>
  );
}
