import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  Globe,
  Grid3x3,
  Layers,
  Linkedin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CodeUsageSection } from "@/components/CodeUsageSection";
import { HeaderCellsBackdrop } from "@/components/HeaderCellsBackdrop";
import { InteractiveGridSection } from "@/components/InteractiveGridSection";
import { InteractiveHeroSheet } from "@/components/InteractiveHeroSheet";
import { SuggestionsBoard } from "@/components/SuggestionsBoard";
import { EXTERNAL_LINKS } from "@/lib/links";
import { formatDownloadCount, getNpmDownloadStats } from "@/lib/npmStats";

export const metadata: Metadata = {
  title: "Home — Excel Map Studio",
  description:
    "Visually design declarative JSON mappings for @jeremiahmanalang/excel-mapping. Click and drag cells in your browser, preview extracted JSON live, and run it in Node.js, browsers, or CLI.",
};

export default async function HomeLandingPage() {
  const npmStats = await getNpmDownloadStats();

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 overflow-hidden border-t-2 border-b border-t-accent-600 border-b-slate-800 bg-slate-950 text-white shadow-sm">
        <HeaderCellsBackdrop />
        <div className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/home"
            className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            <BrandLogo className="h-8 w-8 shrink-0 drop-shadow-xs transition group-hover:scale-[1.03]" />
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-white">
                Excel Map Studio
              </span>
              <span className="block font-mono text-[11px] text-slate-400">v1.0</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-3 sm:gap-5">
            <a
              href="#install"
              className="rounded-md px-1 py-0.5 text-xs font-medium text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
            >
              Docs
            </a>
            <a
              href={EXTERNAL_LINKS.npmPackageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-xs font-medium text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
            >
              <span>Install</span>
              {npmStats && (
                <span className="rounded-full bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent-400 ring-1 ring-slate-700 tabular-nums">
                  {formatDownloadCount(npmStats.downloads)}
                </span>
              )}
            </a>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:px-3.5"
            >
              <span>Open Studio</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1">
        {/* Band 1: Light Hero (White + Subtle Slate Cells + Emerald Cursor Trail) */}
        <InteractiveGridSection theme="light">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-20">
            {/* Hero Copy */}
            <div className="lg:col-span-5">
              <h1 className="text-balance text-3xl font-bold tracking-[-0.03em] text-slate-950 sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
                Turn messy spreadsheets into clean, portable JSON mappings.
              </h1>

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-slate-600">
                Design declarative extraction configs visually in your browser, preview live JSON
                output on real cells, and run the exported config anywhere with{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-800">
                  {EXTERNAL_LINKS.npmPackageName}
                </code>
                .
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-lg bg-accent-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2"
                >
                  <span>Launch Mapper Studio</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <a
                  href="#install"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2"
                >
                  <span>Install npm package</span>
                </a>
              </div>

              {/* Grounded factual strip */}
              <dl className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-slate-200/80 pt-5 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-accent-600" aria-hidden="true" />
                  <dt className="sr-only">Privacy</dt>
                  <dd className="font-medium text-slate-700">100% client-side parsing</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileSpreadsheet className="h-4 w-4 text-accent-600" aria-hidden="true" />
                  <dt className="sr-only">Formats</dt>
                  <dd className="font-mono text-[11px] text-slate-700">.xlsx · .xls · .csv · .ods</dd>
                </div>
                {npmStats ? (
                  <div className="flex items-center gap-1.5">
                    <Download className="h-4 w-4 text-accent-600" aria-hidden="true" />
                    <dt className="sr-only">npm Downloads</dt>
                    <dd className="font-medium text-slate-700 tabular-nums">
                      {formatDownloadCount(npmStats.downloads)}/mo on npm
                    </dd>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <dt className="sr-only">Specification</dt>
                    <dd className="font-mono text-[11px] text-slate-700">specVersion: 1</dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Hero Visual: Live Interactive Engine-Backed Sheet */}
            <div className="lg:col-span-7">
              <InteractiveHeroSheet />
            </div>
          </div>
        </InteractiveGridSection>

        {/* Band 2: Dark Capabilities (Slate-950 + Emerald Cells + Emerald Cursor Trail) */}
        <InteractiveGridSection id="capabilities" theme="dark">
          <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
            <div className="max-w-2xl">
              <h2 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Built for developers tired of brittle cell-loop parsers
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
                The Studio runs the exact same{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-accent-300">
                  excel-mapping
                </code>{" "}
                engine you ship in production—so every rule you test visually behaves identically in
                Node.js, the browser, or the CLI.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Card 1 */}
              <article className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/90 p-6 shadow-[0_12px_30px_-16px_rgba(0,0,0,0.6)] transition hover:border-accent-500/50">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-500/15 text-accent-400 ring-1 ring-accent-500/30">
                    <Grid3x3 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-base font-semibold tracking-tight text-white">
                    Visual Grid Mapping
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Load <code className="font-mono text-xs text-slate-100">.xlsx</code>,{" "}
                    <code className="font-mono text-xs text-slate-100">.xls</code>,{" "}
                    <code className="font-mono text-xs text-slate-100">.csv</code>, or{" "}
                    <code className="font-mono text-xs text-slate-100">.ods</code> files—or start
                    from built-in samples. Click or drag directly on the virtualized grid to bind
                    single key-value fields, top/bottom searches, and continuous tables.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-4 font-mono text-[11px]">
                  <span className="rounded bg-accent-500/15 px-2 py-0.5 font-medium text-accent-300 ring-1 ring-accent-500/30">
                    A4:D4
                  </span>
                  <span className="text-slate-500" aria-hidden="true">
                    →
                  </span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">continuous</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">untilBlank</span>
                </div>
              </article>

              {/* Card 2 */}
              <article className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/90 p-6 shadow-[0_12px_30px_-16px_rgba(0,0,0,0.6)] transition hover:border-accent-500/50">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-500/15 text-accent-400 ring-1 ring-accent-500/30">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-base font-semibold tracking-tight text-white">
                    Live Preview &amp; Drift Checks
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Inspect color-coded header and data overlays on the sheet as you edit. Switch
                    between structured tables and raw JSON, toggle formatted vs. raw values, and
                    catch header drift or empty ranges with clickable warnings.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-4 text-[11px]">
                  <span className="inline-flex items-center gap-1 rounded bg-accent-500/15 px-2 py-0.5 font-medium text-accent-300 ring-1 ring-accent-500/30">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Schema Valid
                  </span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-slate-200">
                    HEADER_MISMATCH
                  </span>
                </div>
              </article>

              {/* Card 3 */}
              <article className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/90 p-6 shadow-[0_12px_30px_-16px_rgba(0,0,0,0.6)] transition hover:border-accent-500/50">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-slate-200 ring-1 ring-slate-700">
                    <FileJson className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-base font-semibold tracking-tight text-white">
                    Portable JSON Configs
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Normalize output keys to{" "}
                    <code className="font-mono text-xs text-slate-100">snake_case</code>, define
                    column label aliases for shifting vendor templates, and export spec-valid JSON
                    ready for backend pipelines—without uploading a single workbook.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-4 font-mono text-[11px]">
                  <span className="rounded bg-slate-950 px-2 py-0.5 text-slate-100 ring-1 ring-slate-700">
                    mapping.config.json
                  </span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">v1</span>
                </div>
              </article>
            </div>
          </div>
        </InteractiveGridSection>

        {/* Band 3: Light Install & Code Usage (White + Subtle Slate Cells + Emerald Cursor Trail) */}
        <InteractiveGridSection id="install" theme="light">
          <CodeUsageSection npmStats={npmStats} />
        </InteractiveGridSection>

        {/* Band 4: Dark Feedback (feedback.xlsx) + Closing CTA (Slate-950 + Emerald Cells + Emerald Cursor Trail) */}
        <InteractiveGridSection id="feedback" theme="dark">
          <SuggestionsBoard />

          <div className="mx-auto max-w-6xl px-6 pb-16 sm:pb-20">
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-800 bg-slate-900/90 px-7 py-8 shadow-[0_18px_45px_-22px_rgba(0,0,0,0.5)] sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-white">
                  Ready to generate your first mapping config?
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Upload a workbook or test with built-in invoice and KPI samples directly in your
                  browser.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-accent-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                <span>Open Excel Map Studio</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </InteractiveGridSection>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* Brand & Privacy */}
            <div>
              <div className="flex items-center gap-2.5">
                <BrandLogo className="h-7 w-7 shrink-0" />
                <span className="text-sm font-bold tracking-tight text-slate-900">
                  Excel Map Studio
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                Visual mapping designer for{" "}
                <code className="font-mono text-slate-800">{EXTERNAL_LINKS.npmPackageName}</code>.
                Spreadsheets are parsed locally in your browser and never leave your machine.
              </p>
            </div>

            {/* Product Links */}
            <div>
              <h2 className="text-xs font-semibold tracking-wide text-slate-900 uppercase">
                Product
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li>
                  <Link href="/" className="transition hover:text-accent-600">
                    Open Studio
                  </Link>
                </li>
                <li>
                  <a href="#capabilities" className="transition hover:text-accent-600">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#install" className="transition hover:text-accent-600">
                    Docs &amp; Install
                  </a>
                </li>
                <li>
                  <a href="#feedback" className="transition hover:text-accent-600">
                    Feedback
                  </a>
                </li>
              </ul>
            </div>

            {/* Package */}
            <div>
              <h2 className="text-xs font-semibold tracking-wide text-slate-900 uppercase">
                Package
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li>
                  <a
                    href={EXTERNAL_LINKS.npmPackageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 transition hover:text-accent-600"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>npm Registry</span>
                  </a>
                </li>
                <li className="font-mono text-[11px] text-slate-600">specVersion: 1</li>
                <li className="text-slate-600">Formats: .xlsx, .xls, .csv, .ods</li>
              </ul>
            </div>

            {/* Creator Attribution */}
            <div>
              <h2 className="text-xs font-semibold tracking-wide text-slate-900 uppercase">
                Creator
              </h2>
              <p className="mt-3 text-xs font-semibold text-slate-900">
                {EXTERNAL_LINKS.creator.name}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">{EXTERNAL_LINKS.creator.role}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a
                  href={EXTERNAL_LINKS.creator.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-accent-300 hover:bg-accent-50 hover:text-accent-700"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Portfolio</span>
                </a>
                <a
                  href={EXTERNAL_LINKS.creator.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-accent-300 hover:bg-accent-50 hover:text-accent-700"
                >
                  <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>LinkedIn</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-100 pt-6 text-[11px] text-slate-600 sm:flex-row sm:items-center">
            <p>
              © {new Date().getFullYear()} Excel Map Studio · Built by{" "}
              <a
                href={EXTERNAL_LINKS.creator.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-slate-800 transition hover:text-accent-600"
              >
                {EXTERNAL_LINKS.creator.name}
              </a>
            </p>
            <p className="font-mono text-slate-600">specVersion: 1 · MIT</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
