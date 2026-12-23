"use client";

import React, { useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Terminal } from "lucide-react";
import { EXTERNAL_LINKS } from "@/lib/links";
import { formatDownloadCount, type NpmDownloadStats } from "@/lib/npmStats";
import { useClipboard } from "@/lib/useClipboard";

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";
type CodeTab = "browser-node" | "node-path" | "cli";

const PKG = EXTERNAL_LINKS.npmPackageName;

const INSTALL_COMMANDS: Record<PackageManager, string> = {
  npm: `npm install ${PKG}`,
  pnpm: `pnpm add ${PKG}`,
  yarn: `yarn add ${PKG}`,
  bun: `bun add ${PKG}`,
};

const CODE_SNIPPETS: Record<
  CodeTab,
  { readonly label: string; readonly filename: string; readonly code: string }
> = {
  "browser-node": {
    label: "Browser & Node",
    filename: "extract.ts",
    code: `import { extract, type MappingConfig } from "${PKG}";
import rawConfig from "./invoice.mapping.json";

// Works in Node.js (20+), browsers, Bun, and Deno
const config = rawConfig as MappingConfig;

const result = await extract(fileBytes, config, {
  valueMode: "formatted", // or "raw" for native numbers & Dates
  strict: false,          // set true to throw on drift warnings
  limits: {
    maxFileBytes: 10 * 1024 * 1024,
    maxRows: 50_000,
    maxCells: 500_000,
  },
});

console.log(result.fields);   // { invoice_no: "INV-2048", line_items: [...] }
console.log(result.warnings); // []`,
  },
  "node-path": {
    label: "Node File Path",
    filename: "server-job.ts",
    code: `import { readFile } from "node:fs/promises";
import { extractFromPath, type MappingConfig } from "${PKG}/node";

const config = JSON.parse(
  await readFile("./invoice.mapping.json", "utf8"),
) as MappingConfig;

// Checks fs.stat() against maxFileBytes before reading into memory
const result = await extractFromPath("./uploads/invoice.xlsx", config, {
  valueMode: "raw",
  trim: true,
});

if (result.warnings.length > 0) {
  console.warn("Layout drift warnings:", result.warnings);
}

return result.fields;`,
  },
  cli: {
    label: "CLI (Any Language)",
    filename: "terminal",
    code: `# Run the pinned CLI (global \`excel-mapping\` or \`./node_modules/.bin/excel-mapping\`)
excel-mapping extract ./invoice.xlsx ./mappings/invoice.mapping.json --strict

# Emit raw numbers/Dates and validate configs in CI
excel-mapping extract ./invoice.xlsx ./mappings/invoice.mapping.json --raw --strict
excel-mapping validate ./mappings/invoice.mapping.json`,
  },
};

const TOKEN_REGEX =
  /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|\b(?:import|from|type|const|await|if|return|as|true|false|npx)\b)/gm;

function renderHighlightedCode(code: string): React.ReactNode {
  return code.split("\n").map((line, lineIdx) => {
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    TOKEN_REGEX.lastIndex = 0;

    while ((match = TOKEN_REGEX.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      let cls = "text-sky-300";
      if (token.startsWith("//") || token.startsWith("#")) {
        cls = "text-slate-400";
      } else if (token.startsWith('"')) {
        cls = "text-emerald-300";
      }
      parts.push(
        <span key={`${lineIdx}-${match.index}`} className={cls}>
          {token}
        </span>,
      );
      lastIndex = match.index + token.length;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }

    return (
      <React.Fragment key={lineIdx}>
        {parts}
        {lineIdx < code.split("\n").length - 1 ? "\n" : null}
      </React.Fragment>
    );
  });
}

interface CodeUsageSectionProps {
  readonly npmStats: NpmDownloadStats | null;
}

export function CodeUsageSection({ npmStats }: CodeUsageSectionProps) {
  const [pm, setPm] = useState<PackageManager>("npm");
  const [codeTab, setCodeTab] = useState<CodeTab>("browser-node");
  const installClipboard = useClipboard();
  const codeClipboard = useClipboard();

  const installCmd = INSTALL_COMMANDS[pm];
  const currentSnippet = CODE_SNIPPETS[codeTab];

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Left column: context + install command */}
          <div className="lg:col-span-5">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Export the JSON. Run it in your codebase.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Excel Map Studio generates the exact <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">specVersion: 1</code> configuration
              consumed by <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">{PKG}</code>.
              Zero brittle cell-loop code to maintain when vendor spreadsheets shift.
            </p>

            {/* Package Manager Install Box */}
            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2">
                <div className="flex items-center gap-1" role="tablist" aria-label="Package manager">
                  {(["npm", "pnpm", "yarn", "bun"] as const).map((manager) => (
                    <button
                      key={manager}
                      id={`pm-tab-${manager}`}
                      type="button"
                      role="tab"
                      aria-selected={pm === manager}
                      aria-controls="install-cmd-panel"
                      onClick={() => setPm(manager)}
                      className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                        pm === manager
                          ? "bg-accent-50 text-accent-700 ring-1 ring-accent-200"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      {manager}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  aria-label="Copy install command"
                  onClick={() => installClipboard.copy(installCmd)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                >
                  {installClipboard.copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div
                id="install-cmd-panel"
                role="tabpanel"
                aria-labelledby={`pm-tab-${pm}`}
                className="flex items-center gap-2 overflow-x-auto px-3.5 py-3 font-mono text-xs text-slate-900"
              >
                <Terminal className="h-3.5 w-3.5 shrink-0 text-accent-600" aria-hidden="true" />
                <code className="whitespace-nowrap">{installCmd}</code>
              </div>
            </div>

            {/* Package metadata + live downloads */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <a
                href={EXTERNAL_LINKS.npmPackageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded font-medium text-accent-600 transition hover:text-accent-700 hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
              >
                <span>View on npm</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              {npmStats && (
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 tabular-nums">
                  <Download className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
                  <span>
                    {formatDownloadCount(npmStats.downloads)} downloads ({npmStats.periodLabel})
                  </span>
                </span>
              )}

              <span className="font-mono text-xs text-slate-600">MIT · Node ≥ 20</span>
            </div>
          </div>

          {/* Right column: tabbed code examples */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-[0_18px_45px_-22px_rgba(15,23,42,0.28)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
                <div className="flex items-center gap-1" role="tablist" aria-label="Usage runtime">
                  {(["browser-node", "node-path", "cli"] as const).map((tabKey) => (
                    <button
                      key={tabKey}
                      id={`code-tab-${tabKey}`}
                      type="button"
                      role="tab"
                      aria-selected={codeTab === tabKey}
                      aria-controls="code-example-panel"
                      onClick={() => setCodeTab(tabKey)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                        codeTab === tabKey
                          ? "bg-accent-600 text-white"
                          : "text-slate-400 hover:bg-slate-800/80 hover:text-slate-200"
                      }`}
                    >
                      {CODE_SNIPPETS[tabKey].label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">
                    {currentSnippet.filename}
                  </span>
                  <button
                    type="button"
                    aria-label="Copy code example"
                    onClick={() => codeClipboard.copy(currentSnippet.code)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                  >
                    {codeClipboard.copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <pre
                id="code-example-panel"
                role="tabpanel"
                aria-labelledby={`code-tab-${codeTab}`}
                className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-slate-200"
              >
                <code>{renderHighlightedCode(currentSnippet.code)}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
  );
}
