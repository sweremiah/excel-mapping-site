import Link from "next/link";
import { ArrowRight, FileSpreadsheet, Home } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 py-16 text-slate-900">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
          <FileSpreadsheet className="h-5 w-5" />
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950">Page not found</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          The route you requested doesn&apos;t exist in Excel Map Studio. Jump back to the visual
          mapper or view the home overview.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <span>Open Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Home className="h-3.5 w-3.5 text-slate-500" />
            <span>Home Overview</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
