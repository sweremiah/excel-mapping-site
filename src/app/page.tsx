import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FileJson,
  FileSpreadsheet,
  Grid3x3,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CodeUsageSection } from "@/components/CodeUsageSection";
import { InteractiveGridSection } from "@/components/InteractiveGridSection";
import { InteractiveHeroSheet } from "@/components/InteractiveHeroSheet";
import { LandingTourPrompt } from "@/components/LandingTourPrompt";
import { SiteFooter } from "@/components/SiteFooter";
import { SuggestionsBoard } from "@/components/SuggestionsBoard";
import { EXTERNAL_LINKS } from "@/lib/links";
import { formatDownloadCount, getNpmDownloadStats } from "@/lib/npmStats";

export const metadata: Metadata = {
  title: "Excel Map Studio — Visual Mapping Designer",
  description:
    "Turn messy, non-tabular Excel and CSV files into structured JSON using your own mapping config. Build and test declarative JSON mappings visually in your browser, then run them in Node.js, browsers, or CLI.",
};

export default async function HomeLandingPage() {
  const npmStats = await getNpmDownloadStats();

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <LandingTourPrompt />
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-t-2 border-b border-t-accent-600 border-b-slate-200 bg-white/90 text-slate-900 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
          >
            <BrandLogo className="h-8 w-8 shrink-0 drop-shadow-xs transition group-hover:scale-[1.03]" />
            <span className="text-sm font-bold tracking-tight text-slate-950">
              Excel Map Studio
            </span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/studio?tour=1"
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-slate-600 transition hover:text-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
            >
              <Compass className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
              <span>Tour</span>
            </Link>
            <Link
              href="/docs"
              className="rounded-md px-1.5 py-1 text-xs font-medium text-slate-600 transition hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
            >
              Docs
            </Link>
            <a
              href={EXTERNAL_LINKS.npmPackageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-slate-600 transition hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
            >
              <span>npm</span>
              {npmStats && (
                <span className="rounded-full bg-accent-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-accent-700 ring-1 ring-accent-200 tabular-nums">
                  {formatDownloadCount(npmStats.downloads)}
                </span>
              )}
            </a>

            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-accent-400 hover:bg-accent-50 hover:text-accent-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 sm:px-3.5"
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
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-20">
            {/* Hero Copy */}
            <div className="lg:col-span-5">
              <h1 className="text-balance text-3xl font-bold tracking-[-0.03em] text-slate-950 sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
                Turn messy, non-tabular Excel &amp; CSV files into structured JSON{" "}
                <span className="text-accent-700">using your own mapping config.</span>
              </h1>

              <p className="mt-4 max-w-[50ch] text-base leading-relaxed text-slate-600">
                Data extraction is driven by{" "}
                <strong className="font-semibold text-slate-900">
                  a mapping config you define
                </strong>
                . Click cells in the visual Studio to build yours (or author the JSON directly),
                test it against real files, and run it anywhere with{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-800">
                  {EXTERNAL_LINKS.npmPackageName}
                </code>
                .
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-2 rounded-xl bg-accent-600 px-6 py-3.5 text-base font-semibold text-white shadow-[0_10px_24px_-8px_rgba(4,120,87,0.5)] transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
                >
                  <span>Open Excel Map Studio</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <a
                  href="#install"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
                >
                  <span>Install npm package</span>
                </a>
              </div>

              {/* Grounded factual strip */}
              <dl className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-slate-200/80 pt-5 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-accent-600" aria-hidden="true" />
                  <dt className="sr-only">Privacy</dt>
                  <dd className="font-medium text-slate-700">100% client-side parsing</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileSpreadsheet className="h-4 w-4 text-accent-600" aria-hidden="true" />
                  <dt className="sr-only">Formats</dt>
                  <dd className="font-mono text-xs text-slate-700">.xlsx · .xls · .csv · .ods</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-accent-600" aria-hidden="true" />
                  <dt className="sr-only">Zero uploads</dt>
                  <dd className="font-medium text-slate-700">Zero server uploads</dd>
                </div>
              </dl>
            </div>

            {/* Hero Visual: Live Interactive Engine-Backed Sheet */}
            <div className="w-full min-w-0 lg:col-span-7">
              <InteractiveHeroSheet />
            </div>
          </div>
        </InteractiveGridSection>

        {/* Band 2: 3-Step Workflow Strip */}
        <section id="capabilities" className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="max-w-2xl">
              <h2 className="text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Built for developers tired of brittle cell-loop parsers
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                Instead of guessing your spreadsheet layout, you provide your own{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-slate-800 ring-1 ring-slate-200">
                  *.mapping.json
                </code>{" "}
                config to retrieve exact fields. The Studio runs the same{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-slate-800 ring-1 ring-slate-200">
                  excel-mapping
                </code>{" "}
                engine you ship in production—so every rule you test visually behaves identically in
                Node.js, the browser, or the CLI.
              </p>
            </div>

            <ol className="mt-10 grid grid-cols-1 divide-y divide-slate-200 border-t border-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
              {/* Step 1 */}
              <li className="flex flex-col justify-between py-6 md:py-0 md:pt-7 md:pr-8">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-accent-50 font-mono text-xs font-bold text-accent-700 ring-1 ring-accent-200">
                      01
                    </span>
                    <Grid3x3 className="h-4 w-4 text-accent-600" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight text-slate-950">
                    Visual Grid Mapping
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Load <code className="font-mono text-xs text-slate-800">.xlsx</code>,{" "}
                    <code className="font-mono text-xs text-slate-800">.xls</code>,{" "}
                    <code className="font-mono text-xs text-slate-800">.csv</code>, or{" "}
                    <code className="font-mono text-xs text-slate-800">.ods</code> files—or start
                    from built-in samples. Click or drag directly on the virtualized grid to bind
                    single fields and continuous tables.
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-1.5 font-mono text-xs">
                  <span className="rounded bg-accent-50 px-2 py-0.5 font-medium text-accent-700 ring-1 ring-accent-200">
                    A4:D4
                  </span>
                  <span className="text-slate-500" aria-hidden="true">
                    →
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">
                    continuous
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">
                    untilBlank
                  </span>
                </div>
              </li>

              {/* Step 2 */}
              <li className="flex flex-col justify-between py-6 md:px-8 md:py-0 md:pt-7">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-accent-50 font-mono text-xs font-bold text-accent-700 ring-1 ring-accent-200">
                      02
                    </span>
                    <Sparkles className="h-4 w-4 text-accent-600" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight text-slate-950">
                    Live Preview &amp; Drift Checks
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Inspect color-coded header and data overlays as you edit. Switch between
                    structured tables and raw JSON, toggle formatted vs. raw values, and catch
                    header drift with clickable warnings.
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center gap-1 rounded bg-accent-50 px-2 py-0.5 font-medium text-accent-700 ring-1 ring-accent-200">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Schema Valid
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-slate-700 ring-1 ring-slate-200">
                    HEADER_MISMATCH
                  </span>
                </div>
              </li>

              {/* Step 3 */}
              <li className="flex flex-col justify-between py-6 md:py-0 md:pt-7 md:pl-8">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-accent-50 font-mono text-xs font-bold text-accent-700 ring-1 ring-accent-200">
                      03
                    </span>
                    <FileJson className="h-4 w-4 text-accent-600" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight text-slate-950">
                    Your Own Portable Mapping Config
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Normalize output keys to{" "}
                    <code className="font-mono text-xs text-slate-800">snake_case</code>, define
                    column label aliases for shifting vendor templates, and export the spec-valid
                    JSON config you pass to{" "}
                    <code className="font-mono text-xs text-slate-800">extract()</code> to retrieve
                    your data in production.
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-1.5 font-mono text-xs">
                  <span className="rounded bg-white px-2 py-0.5 text-slate-800 ring-1 ring-slate-200">
                    mapping.config.json
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 text-slate-700 ring-1 ring-slate-200">
                    v1
                  </span>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* Band 3: White Install & Code Usage */}
        <section id="install" className="border-b border-slate-200 bg-white">
          <CodeUsageSection npmStats={npmStats} />
        </section>

        {/* Band 4: Light Slate Feedback */}
        <section id="feedback" className="bg-slate-50">
          <SuggestionsBoard />
        </section>
      </main>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}
