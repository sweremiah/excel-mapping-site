import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileJson,
  FileSpreadsheet,
  Grid3x3,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Home — Excel Map Studio",
  description:
    "Visually map spreadsheet headers and tables to declarative excel-mapping JSON configurations directly in your browser.",
};

const PREVIEW_ROWS = [
  { row: 1, a: "Invoice No:", b: "INV-2048", c: "", d: "", highlight: "kv" },
  { row: 2, a: "Client:", b: "Northwind Co.", c: "", d: "", highlight: "none" },
  { row: 3, a: "Item", b: "Qty", c: "Unit Price", d: "Total", highlight: "header" },
  { row: 4, a: "Sensor Pack", b: "12", c: "$45.00", d: "$540.00", highlight: "data" },
  { row: 5, a: "Mount Kit", b: "4", c: "$18.50", d: "$74.00", highlight: "data" },
] as const;

export default function HomeLandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Link
            href="/home"
            className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs transition group-hover:bg-indigo-700">
              <FileSpreadsheet className="h-4.5 w-4.5" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-slate-900">
                Excel Map Studio
              </span>
              <span className="block text-[11px] text-slate-500">Visual Mapping Designer</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-6">
            <a
              href="#capabilities"
              className="hidden text-xs font-medium text-slate-600 transition hover:text-slate-900 sm:inline-block"
            >
              What it does
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              <span>Open Studio</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-white">
          {/* Subtle spreadsheet-grid background texture */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                "linear-gradient(to right, #e2e8f0 1px, transparent 1px), linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)",
              backgroundSize: "40px 40px",
              maskImage: "radial-gradient(ellipse 80% 70% at 65% 35%, black 20%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 80% 70% at 65% 35%, black 20%, transparent 100%)",
            }}
          />

          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-22">
            {/* Hero Copy */}
            <div className="lg:col-span-6">
              <h1 className="text-balance text-3xl font-bold tracking-[-0.03em] text-slate-950 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                Turn messy spreadsheets into clean, portable JSON mappings.
              </h1>

              <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-slate-600">
                Upload an Excel or CSV workbook, click and drag directly on cells to define
                extraction rules, preview the structured output live, and export a validated{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-800">
                  excel-mapping
                </code>{" "}
                configuration—all inside your browser.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  <span>Launch Mapper Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href="#capabilities"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  <span>See how it works</span>
                </a>
              </div>

              {/* Grounded factual strip */}
              <dl className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200/80 pt-5 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <dt className="sr-only">Privacy</dt>
                  <dd className="font-medium text-slate-700">100% client-side parsing</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
                  <dt className="sr-only">Formats</dt>
                  <dd className="font-mono text-[11px] text-slate-700">.xlsx · .xls · .csv · .ods</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-slate-500" />
                  <dt className="sr-only">Specification</dt>
                  <dd className="font-mono text-[11px] text-slate-700">specVersion: 1</dd>
                </div>
              </dl>
            </div>

            {/* Hero Visual: Authentic Miniature Sheet-to-JSON Preview */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_45px_-20px_rgba(15,23,42,0.18)]">
                {/* Mock Window Chrome */}
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="ml-2 font-mono text-[11px] font-medium text-slate-600">
                      invoice_sample.xlsx
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <CheckCircle2 className="h-3 w-3" />
                    2 rules valid
                  </span>
                </div>

                {/* Mini A1 Grid */}
                <div className="p-4">
                  <div className="overflow-hidden rounded-lg border border-slate-200 font-mono text-[11px] tabular-nums">
                    <div className="grid grid-cols-[28px_1.2fr_0.7fr_0.9fr_0.9fr] border-b border-slate-200 bg-slate-100/90 text-center text-[10px] font-semibold text-slate-500">
                      <div className="border-r border-slate-200 py-1" />
                      <div className="border-r border-slate-200 py-1">A</div>
                      <div className="border-r border-slate-200 py-1">B</div>
                      <div className="border-r border-slate-200 py-1">C</div>
                      <div className="py-1">D</div>
                    </div>

                    {PREVIEW_ROWS.map((item) => {
                      const isKv = item.highlight === "kv";
                      const isHeader = item.highlight === "header";
                      const isData = item.highlight === "data";

                      return (
                        <div
                          key={item.row}
                          className="grid grid-cols-[28px_1.2fr_0.7fr_0.9fr_0.9fr] border-b border-slate-100 last:border-b-0"
                        >
                          <div className="border-r border-slate-200 bg-slate-50 py-1.5 text-center text-[10px] text-slate-400">
                            {item.row}
                          </div>
                          <div
                            className={`truncate border-r border-slate-100 px-2 py-1.5 ${
                              isKv
                                ? "bg-indigo-100/90 font-semibold text-indigo-900"
                                : isHeader
                                  ? "bg-emerald-100/90 font-semibold text-emerald-900"
                                  : isData
                                    ? "bg-emerald-50/50 text-slate-700"
                                    : "text-slate-600"
                            }`}
                          >
                            {item.a}
                          </div>
                          <div
                            className={`truncate border-r border-slate-100 px-2 py-1.5 ${
                              isKv
                                ? "bg-indigo-50/80 font-medium text-indigo-800"
                                : isHeader
                                  ? "bg-emerald-100/90 font-semibold text-emerald-900"
                                  : isData
                                    ? "bg-emerald-50/50 text-slate-700"
                                    : "text-slate-600"
                            }`}
                          >
                            {item.b}
                          </div>
                          <div
                            className={`truncate border-r border-slate-100 px-2 py-1.5 ${
                              isHeader
                                ? "bg-emerald-100/90 font-semibold text-emerald-900"
                                : isData
                                  ? "bg-emerald-50/50 text-slate-700"
                                  : "text-slate-400"
                            }`}
                          >
                            {item.c}
                          </div>
                          <div
                            className={`truncate px-2 py-1.5 ${
                              isHeader
                                ? "bg-emerald-100/90 font-semibold text-emerald-900"
                                : isData
                                  ? "bg-emerald-50/50 font-medium text-slate-800"
                                  : "text-slate-400"
                            }`}
                          >
                            {item.d}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Extracted Output Preview */}
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-slate-200">
                    <div className="mb-2 flex items-center justify-between text-[10px] text-slate-400">
                      <span>EXTRACTED OUTPUT</span>
                      <span className="text-emerald-400">JSON · Live</span>
                    </div>
                    <pre className="overflow-x-auto">
                      <code>{`{
  "invoice_no": "INV-2048",
  "line_items": [
    { "item": "Sensor Pack", "qty": 12, "total": "$540.00" },
    { "item": "Mount Kit",   "qty": 4,  "total": "$74.00"  }
  ]
}`}</code>
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three Feature Boxes Describing What This Website Does */}
        <section id="capabilities" className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <div className="max-w-2xl">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Everything you need to map spreadsheets reliably
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              Built for teams extracting structured records from real-world Excel workbooks with
              merged headers, variable row counts, and shifting layouts.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Box 1: Visual Grid Mapping */}
            <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)] transition hover:border-indigo-300 hover:shadow-[0_12px_28px_-12px_rgba(15,23,42,0.14)]">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                  <Grid3x3 className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold tracking-tight text-slate-950">
                  Visual Grid Mapping
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Load <code className="font-mono text-xs text-slate-800">.xlsx</code>,{" "}
                  <code className="font-mono text-xs text-slate-800">.xls</code>,{" "}
                  <code className="font-mono text-xs text-slate-800">.csv</code>, or{" "}
                  <code className="font-mono text-xs text-slate-800">.ods</code> files—or start from
                  built-in samples. Click or drag directly on the virtualized grid to bind single
                  key-value fields, top/bottom searches, and continuous tables.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4 font-mono text-[11px]">
                <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                  A3:D3
                </span>
                <span className="text-slate-400">→</span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">continuous</span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">untilBlank</span>
              </div>
            </article>

            {/* Box 2: Live Preview & Drift Validation */}
            <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)] transition hover:border-indigo-300 hover:shadow-[0_12px_28px_-12px_rgba(15,23,42,0.14)]">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold tracking-tight text-slate-950">
                  Live Preview &amp; Drift Checks
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Inspect color-coded header and data overlays on the sheet as you edit. Switch
                  between structured tables and raw JSON, toggle formatted vs. raw values, and catch
                  header drift or empty ranges with clickable warnings.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Schema Valid
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-slate-700">
                  HEADER_MISMATCH
                </span>
              </div>
            </article>

            {/* Box 3: Portable JSON Configs */}
            <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.08)] transition hover:border-indigo-300 hover:shadow-[0_12px_28px_-12px_rgba(15,23,42,0.14)]">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-800 ring-1 ring-slate-200">
                  <FileJson className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold tracking-tight text-slate-950">
                  Portable JSON Configs
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Normalize output keys to <code className="font-mono text-xs text-slate-800">snake_case</code>,
                  define column label aliases for shifting vendor templates, and copy or export
                  spec-valid JSON ready for backend pipelines—without saving anything to a server or
                  browser storage.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4 font-mono text-[11px]">
                <span className="rounded bg-slate-900 px-2 py-0.5 text-slate-100">
                  mapping.config.json
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">v1</span>
              </div>
            </article>
          </div>
        </section>

        {/* Bottom CTA Band */}
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200 bg-white px-7 py-8 shadow-xs sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-950">
                Ready to map your first workbook?
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Open the studio to test with the built-in invoice and KPI samples or drop in your
                own file.
              </p>
            </div>
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              <span>Open Excel Map Studio</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* Brand & Privacy */}
            <div className="sm:col-span-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white">
                  <FileSpreadsheet className="h-4 w-4" />
                </span>
                <span className="text-sm font-bold tracking-tight text-slate-900">
                  Excel Map Studio
                </span>
              </div>
              <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-600">
                A client-side visual mapping designer for the{" "}
                <code className="font-mono text-slate-800">excel-mapping</code> specification.
                Uploaded spreadsheets are parsed locally in your browser and never leave your
                machine.
              </p>
            </div>

            {/* Workspace Links */}
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-slate-900 uppercase">
                Workspace
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li>
                  <Link href="/" className="transition hover:text-indigo-600">
                    Mapper Studio
                  </Link>
                </li>
                <li>
                  <a href="#capabilities" className="transition hover:text-indigo-600">
                    Capabilities
                  </a>
                </li>
                <li>
                  <Link href="/home" className="transition hover:text-indigo-600">
                    Home Overview
                  </Link>
                </li>
              </ul>
            </div>

            {/* Technical Details */}
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-slate-900 uppercase">
                Specification
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li className="font-mono text-[11px] text-slate-700">specVersion: 1</li>
                <li>Formats: .xlsx, .xls, .csv, .ods</li>
                <li>Storage: Stateless (in-memory only)</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-100 pt-6 text-[11px] text-slate-500 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Excel Map Studio. All parsing runs locally.</p>
            <p className="font-mono text-slate-400">excel-mapping v1</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
