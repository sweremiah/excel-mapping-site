"use client";

import React from "react";
import { motion } from "framer-motion";
import { FileSpreadsheet } from "lucide-react";

interface SpreadsheetLoadingStateProps {
  readonly fileName: string | null;
}

const COLS = ["A", "B", "C", "D"] as const;
const ROWS = [1, 2, 3, 4, 5] as const;

export function SpreadsheetLoadingState({ fileName }: SpreadsheetLoadingStateProps) {
  return (
    <motion.div
      key="spreadsheet-loading"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={{ duration: 0.2 }}
      className="relative flex h-full min-h-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-300/80 bg-white p-8 text-center shadow-xs"
      role="status"
      aria-live="polite"
      aria-label={fileName ? `Parsing ${fileName}` : "Parsing spreadsheet"}
    >
      {/* Subtle spreadsheet-grid background texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          maskImage: "radial-gradient(ellipse 75% 70% at 50% 50%, black 25%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 70% at 50% 50%, black 25%, transparent 100%)",
        }}
      />

      <div className="relative flex w-full max-w-sm flex-col items-center rounded-2xl border border-slate-200 bg-white/95 p-7 shadow-[0_18px_40px_-22px_rgba(15,23,42,0.2)]">
        {/* Animated Miniature Spreadsheet */}
        <div className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-white font-mono text-[10px]">
          {/* Header Row */}
          <div className="grid grid-cols-[24px_repeat(4,1fr)] border-b border-slate-200 bg-slate-100 text-center font-semibold text-slate-400">
            <div className="border-r border-slate-200 py-1" />
            {COLS.map((col, idx) => (
              <div
                key={col}
                className={`py-1 ${idx < COLS.length - 1 ? "border-r border-slate-200" : ""}`}
              >
                {col}
              </div>
            ))}
          </div>

          {/* Animated Data Rows */}
          {ROWS.map((rowNum, rowIdx) => (
            <div
              key={rowNum}
              className="grid grid-cols-[24px_repeat(4,1fr)] border-b border-slate-100 last:border-b-0"
            >
              <div className="border-r border-slate-200 bg-slate-50 py-1.5 text-center text-[9px] text-slate-400 tabular-nums">
                {rowNum}
              </div>
              {COLS.map((col, colIdx) => {
                const isHeaderRow = rowIdx === 0;
                const delay = rowIdx * 0.09 + colIdx * 0.045;
                return (
                  <div
                    key={col}
                    className={`flex items-center px-2 py-1.5 ${
                      colIdx < COLS.length - 1 ? "border-r border-slate-100" : ""
                    }`}
                  >
                    <motion.span
                      className={`block h-2 rounded-full ${
                        isHeaderRow ? "w-4/5 bg-accent-500/45" : "w-3/5 bg-slate-200"
                      }`}
                      animate={{
                        opacity: [0.35, 1, 0.35],
                        backgroundColor: isHeaderRow
                          ? ["rgba(16,185,129,0.28)", "rgba(5,150,105,0.75)", "rgba(16,185,129,0.28)"]
                          : ["rgba(226,232,240,0.7)", "rgba(167,243,208,0.95)", "rgba(226,232,240,0.7)"],
                      }}
                      transition={{
                        duration: 1.15,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay,
                      }}
                    />
                  </div>
                );
              })}
            </div>
          ))}

          {/* Sweeping emerald scan bar */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 h-6 bg-gradient-to-b from-accent-500/0 via-accent-500/15 to-accent-500/0"
            animate={{ top: ["-15%", "100%"] }}
            transition={{
              duration: 1.15,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        </div>

        {/* Status Copy */}
        <div className="mt-5 flex items-center gap-2 text-sm font-bold tracking-tight text-slate-950">
          <FileSpreadsheet className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
          <span className="max-w-[240px] truncate">
            {fileName ? `Loading ${fileName}` : "Loading spreadsheet"}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Parsing sheets, merged cells, and grid dimensions…
        </p>
      </div>
    </motion.div>
  );
}
