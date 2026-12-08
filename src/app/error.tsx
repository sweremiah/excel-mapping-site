"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw, Trash2 } from "lucide-react";
import { clearAutosaveConfig } from "@/lib/drafts";

interface GlobalErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function AppError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("Excel Map Studio error:", error);
  }, [error]);

  const handleClearAndRetry = () => {
    clearAutosaveConfig();
    reset();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12 text-slate-900">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
          <AlertTriangle className="h-5 w-5" />
        </div>

        <h1 className="mt-4 text-lg font-bold tracking-tight text-slate-950">
          Something went wrong in Excel Map Studio
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          An unexpected error occurred while rendering the workspace. Your uploaded spreadsheets
          remain local to your browser.
        </p>

        {error.message && (
          <pre className="mt-4 max-h-28 overflow-auto rounded-lg border border-rose-100 bg-rose-50/60 p-3 font-mono text-[11px] text-rose-800">
            {error.message}
          </pre>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            onClick={handleClearAndRetry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Trash2 className="h-3.5 w-3.5 text-slate-500" />
            <span>Reset Autosave &amp; Retry</span>
          </button>

          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
