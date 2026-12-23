import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import {
  DocsCodeBlock,
  DocsInstallBox,
  DocsSidebarNav,
  DocsUsageTabs,
  type DocsNavGroup,
} from "@/components/DocsInteractive";
import { SiteFooter } from "@/components/SiteFooter";
import { EXTERNAL_LINKS } from "@/lib/links";
import { formatDownloadCount, getNpmDownloadStats } from "@/lib/npmStats";

export const metadata: Metadata = {
  title: "Documentation — Excel Map Studio",
  description:
    "Export a mapping config from Excel Map Studio, install @jeremiahmanalang/excel-mapping, and extract clean JSON in Node.js, browsers, or CLI.",
};

const PKG = EXTERNAL_LINKS.npmPackageName;

const NAV_GROUPS: readonly DocsNavGroup[] = [
  {
    title: "Workflow",
    items: [
      { id: "export-config", label: "1. Export Config" },
      { id: "install", label: "2. Install" },
      { id: "usage", label: "3. Run Extraction" },
    ],
  },
  {
    title: "Reference",
    items: [
      { id: "options", label: "Options & CLI Flags" },
      { id: "warnings-errors", label: "Warnings & Errors" },
    ],
  },
];

function InlineCode({ children }: { readonly children: React.ReactNode }) {
  return (
    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.875em] text-slate-800 ring-1 ring-slate-200/80">
      {children}
    </code>
  );
}

function StepNumber({ num }: { readonly num: string }) {
  return (
    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent-50 font-mono text-xs font-bold text-accent-700 ring-1 ring-accent-200">
      {num}
    </span>
  );
}

export default async function DocsPage() {
  const npmStats = await getNpmDownloadStats();

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      {/* Skip to content */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-accent-600 focus:px-3.5 py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-md"
      >
        Skip to content
      </a>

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
              href="/docs"
              aria-current="page"
              className="rounded-md px-1.5 py-1 text-xs font-semibold text-slate-950 underline decoration-accent-600 decoration-2 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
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
                <span className="rounded-full bg-accent-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-accent-700 ring-1 ring-accent-200 tabular-nums">
                  {formatDownloadCount(npmStats.downloads)}
                </span>
              )}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>

            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2 sm:px-3.5"
            >
              <span>Open Studio</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Docs Header Banner */}
      <div className="border-b border-slate-200 bg-slate-50/70">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Documentation
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Retrieving data with <InlineCode>{PKG}</InlineCode> requires your own{" "}
            <InlineCode>*.mapping.json</InlineCode> config—build it visually in Excel Map Studio (or
            write it by hand), then run it in Node.js, browsers, or via CLI.
          </p>
        </div>
      </div>

      {/* Main Content + Sticky Sidebar */}
      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col lg:flex-row lg:gap-12">
          <DocsSidebarNav groups={NAV_GROUPS} />

          <div className="min-w-0 flex-1 space-y-12">
            {/* Step 1: Export Config */}
            <section id="export-config" className="scroll-mt-24">
              <div className="flex items-center gap-3">
                <StepNumber num="01" />
                <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                  Create &amp; Export Your Mapping Config
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                To extract data from a spreadsheet, you first define a mapping config describing
                where your fields and tables live. Open a sample <InlineCode>.xlsx</InlineCode>,{" "}
                <InlineCode>.xls</InlineCode>, <InlineCode>.ods</InlineCode>, or{" "}
                <InlineCode>.csv</InlineCode> file in Excel Map Studio, click or drag the headers
                you want to extract, verify the live JSON preview, and download your validated{" "}
                <InlineCode>*.mapping.json</InlineCode>. Everything runs locally in your browser.
              </p>
              <div className="mt-4">
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
                >
                  <span>Open Excel Map Studio</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Step 2: Install */}
            <section id="install" className="scroll-mt-24 border-t border-slate-200 pt-10">
              <div className="flex items-center gap-3">
                <StepNumber num="02" />
                <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                  Install
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Works in <strong className="font-semibold text-slate-800">Node.js 20+</strong>,
                browsers, Bun, and Deno. For{" "}
                <strong className="font-semibold text-slate-800">
                  Python, Go, Java, C#, or PHP
                </strong>{" "}
                in production, pin the package in your project (<InlineCode>package.json</InlineCode>
                ) or container image (<InlineCode>npm install -g {PKG}</InlineCode>) so the{" "}
                <InlineCode>excel-mapping</InlineCode> CLI runs offline with zero{" "}
                <InlineCode>npx</InlineCode> startup overhead.
              </p>

              <div className="mt-4">
                <DocsInstallBox />
              </div>
            </section>

            {/* Step 3: Run Extraction (Unified 4-Tab Switcher) */}
            <section id="usage" className="scroll-mt-24 border-t border-slate-200 pt-10">
              <div className="flex items-center gap-3">
                <StepNumber num="03" />
                <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                  Run Extraction
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Choose your runtime below. Every call returns{" "}
                <InlineCode>{"{ fields, warnings, meta }"}</InlineCode>.
              </p>

              <div className="mt-5">
                <DocsUsageTabs />
              </div>

              {/* Production Checklist */}
              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                <h3 className="text-xs font-semibold tracking-wide text-slate-900 uppercase">
                  Production checklist
                </h3>
                <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
                  <li>
                    <strong className="font-semibold text-slate-800">Pin the package:</strong>{" "}
                    Avoid <InlineCode>npx -y</InlineCode> on live request paths. Install locally in{" "}
                    <InlineCode>node_modules</InlineCode> or bake a pinned version into your
                    server/Docker image.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-800">
                      Commit <InlineCode>*.mapping.json</InlineCode> files:
                    </strong>{" "}
                    Store exported configs in your repo (e.g.{" "}
                    <InlineCode>resources/mappings/</InlineCode>) instead of rewriting them in
                    application code, and run <InlineCode>excel-mapping validate</InlineCode> in CI.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-800">Catch layout drift:</strong>{" "}
                    Enable <InlineCode>strict: true</InlineCode> / <InlineCode>--strict</InlineCode>{" "}
                    to fail fast when vendor headers change, or alert on{" "}
                    <InlineCode>result.warnings</InlineCode>.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-800">
                      Bound untrusted uploads:
                    </strong>{" "}
                    Set subprocess timeouts when calling the CLI, and tighten{" "}
                    <InlineCode>limits</InlineCode> (<InlineCode>maxFileBytes</InlineCode>,{" "}
                    <InlineCode>maxRows</InlineCode>, <InlineCode>maxCells</InlineCode>) to match
                    your upload policy.
                  </li>
                </ul>
              </div>
            </section>

            {/* Reference 1: Unified Options & CLI Flags */}
            <section id="options" className="scroll-mt-24 border-t border-slate-200 pt-10">
              <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                Options &amp; CLI Flags
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Pass options as the third argument to <InlineCode>extract()</InlineCode> /{" "}
                <InlineCode>extractFromPath()</InlineCode>, or pass the matching flag to the CLI.
              </p>

              <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs" aria-label="Extraction options and CLI flags">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                      <tr>
                        <th scope="col" className="px-4 py-2.5">
                          Option (JS)
                        </th>
                        <th scope="col" className="px-4 py-2.5">
                          CLI Flag
                        </th>
                        <th scope="col" className="px-4 py-2.5">
                          Default
                        </th>
                        <th scope="col" className="px-4 py-2.5">
                          What it does
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                      {[
                        [
                          "sheet",
                          "--sheet <name|idx>",
                          "config.sheet",
                          "Override target sheet by name or 0-based index.",
                        ],
                        [
                          "valueMode",
                          "--raw",
                          '"formatted"',
                          'Display strings ("formatted") or native numbers & Dates ("raw").',
                        ],
                        ["trim", "--no-trim", "true", "Trim leading and trailing whitespace on strings."],
                        ["skipHiddenRows", "--skip-hidden", "false", "Ignore hidden rows in the sheet."],
                        [
                          "strict",
                          "--strict",
                          "false",
                          "Throw StrictModeError (or exit 1 in CLI) on any warning.",
                        ],
                        [
                          "limits",
                          "—",
                          "25 MiB · 100k rows · 1M cells",
                          "Safety caps: maxFileBytes, maxRows, maxCells.",
                        ],
                        ["—", "--pretty", "compact", "Pretty-print CLI JSON output."],
                      ].map(([opt, flag, def, desc]) => (
                        <tr key={opt + flag}>
                          <td className="whitespace-nowrap px-4 py-2.5 font-mono font-medium text-slate-900">
                            {opt}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-700">
                            {flag}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-600">
                            {def}
                          </td>
                          <td className="px-4 py-2.5">{desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Compact validateConfig note */}
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-semibold text-slate-900">
                  Accepting user-uploaded configs?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Validate untrusted JSON before running extraction with{" "}
                  <InlineCode>validateConfig(json)</InlineCode> — it returns{" "}
                  <InlineCode>{"{ ok: true, value }"}</InlineCode> or{" "}
                  <InlineCode>{"{ ok: false, errors }"}</InlineCode>.
                </p>
              </div>
            </section>

            {/* Reference 2: Warnings & Errors */}
            <section id="warnings-errors" className="scroll-mt-24 border-t border-slate-200 pt-10">
              <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                Warnings &amp; Errors
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Layout drift issues are returned in <InlineCode>result.warnings</InlineCode>. Enable{" "}
                <InlineCode>strict: true</InlineCode> to fail fast with{" "}
                <InlineCode>StrictModeError</InlineCode>.
              </p>

              <div className="mt-4">
                <DocsCodeBlock
                  filename="handle-errors.ts"
                  code={`import { extractFromPath, LimitExceededError, StrictModeError } from "${PKG}/node";

try {
  const result = await extractFromPath("./invoice.xlsx", config, { strict: true });
  return result.fields;
} catch (err) {
  if (err instanceof StrictModeError) console.warn("Layout drift:", err.warnings);
  if (err instanceof LimitExceededError) console.error("File too large:", err.limit);
  throw err;
}`}
                />
              </div>

              {/* Warnings Table */}
              <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs" aria-label="Warning codes">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                      <tr>
                        <th scope="col" className="px-4 py-2.5">
                          Warning Code
                        </th>
                        <th scope="col" className="px-4 py-2.5">
                          Meaning
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                      {[
                        [
                          "HEADER_MISMATCH",
                          "Header text drifted from expectedHeaderText or configured column aliases.",
                        ],
                        [
                          "HEADER_NOT_FOUND",
                          "Dynamic single search (top / bottom) found no matching cell.",
                        ],
                        ["RANGE_TRUNCATED", "Configured range extended past sheet bounds."],
                        ["EMPTY_RESULT", "Target single cell is blank or 0 rows were extracted."],
                        ["MERGED_CELL_ADJUSTED", "Data start shifted past a merged header cell."],
                      ].map(([code, meaning]) => (
                        <tr key={code}>
                          <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-amber-800">
                            {code}
                          </td>
                          <td className="px-4 py-2.5">{meaning}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Error Classes */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    cls: "InvalidConfigError",
                    desc: "Config failed validation (inspect err.issues).",
                  },
                  {
                    cls: "UnsupportedFileError",
                    desc: "Empty, corrupted, or unsupported file, or missing sheet.",
                  },
                  {
                    cls: "LimitExceededError",
                    desc: "Exceeded maxFileBytes, maxRows, or maxCells.",
                  },
                  {
                    cls: "StrictModeError",
                    desc: "Warnings occurred while strict: true was enabled (inspect err.warnings).",
                  },
                ].map((err) => (
                  <div
                    key={err.cls}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <h3 className="font-mono text-xs font-bold text-rose-700">{err.cls}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{err.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}
