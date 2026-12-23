"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { EXTERNAL_LINKS } from "@/lib/links";
import { useClipboard } from "@/lib/useClipboard";

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";
type RuntimeTab = "node" | "browser" | "cli" | "other";
type OtherLang = "python" | "go" | "java" | "csharp" | "php";

const PKG = EXTERNAL_LINKS.npmPackageName;

const INSTALL_COMMANDS: Record<PackageManager, string> = {
  npm: `npm install ${PKG}`,
  pnpm: `pnpm add ${PKG}`,
  yarn: `yarn add ${PKG}`,
  bun: `bun add ${PKG}`,
};

const PM_LIST: readonly PackageManager[] = ["npm", "pnpm", "yarn", "bun"];

const TOKEN_REGEX =
  /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:import|from|with|type|const|let|var|await|async|try|catch|if|return|throw|new|as|true|false|null|nil|defer|npx|def|package|func|using|public|class|echo|print)\b)/gm;

function renderHighlightedCode(code: string): React.ReactNode {
  const lines = code.split("\n");
  return lines.map((line, lineIdx) => {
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
      } else if (token.startsWith('"') || token.startsWith("'")) {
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
        {lineIdx < lines.length - 1 ? "\n" : null}
      </React.Fragment>
    );
  });
}

function handleTablistKeyDown<T extends string>(
  e: React.KeyboardEvent,
  keys: readonly T[],
  current: T,
  onSelect: (next: T) => void,
  tabRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>,
) {
  const idx = keys.indexOf(current);
  if (idx === -1) return;

  let nextIdx: number | null = null;
  if (e.key === "ArrowRight") nextIdx = (idx + 1) % keys.length;
  else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + keys.length) % keys.length;
  else if (e.key === "Home") nextIdx = 0;
  else if (e.key === "End") nextIdx = keys.length - 1;

  if (nextIdx !== null) {
    e.preventDefault();
    const nextKey = keys[nextIdx]!;
    onSelect(nextKey);
    tabRefs.current[nextKey]?.focus();
  }
}

export interface DocsNavGroup {
  readonly title: string;
  readonly items: readonly { readonly id: string; readonly label: string }[];
}

export function DocsInstallBox() {
  const baseId = useId();
  const [pm, setPm] = useState<PackageManager>("npm");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const clipboard = useClipboard();
  const cmd = INSTALL_COMMANDS[pm];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2">
        <div className="flex items-center gap-1" role="tablist" aria-label="Package manager">
          {PM_LIST.map((manager) => {
            const active = pm === manager;
            return (
              <button
                key={manager}
                ref={(el) => {
                  tabRefs.current[manager] = el;
                }}
                id={`${baseId}-tab-${manager}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`${baseId}-panel`}
                tabIndex={active ? 0 : -1}
                onClick={() => setPm(manager)}
                onKeyDown={(e) => handleTablistKeyDown(e, PM_LIST, pm, setPm, tabRefs)}
                className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 sm:py-1 ${
                  active
                    ? "bg-accent-600 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {manager}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label={clipboard.copied ? "Copied install command" : "Copy install command"}
          onClick={() => clipboard.copy(cmd)}
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 sm:py-1"
        >
          {clipboard.copied ? (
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
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${pm}`}
        className="flex items-center gap-2 overflow-x-auto px-4 py-3 font-mono text-xs text-slate-900"
      >
        <Terminal className="h-3.5 w-3.5 shrink-0 text-accent-600" aria-hidden="true" />
        <code className="whitespace-nowrap">{cmd}</code>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {clipboard.copied ? "Install command copied to clipboard" : ""}
      </span>
    </div>
  );
}

export function DocsCodeBlock({
  code,
  filename,
  ariaLabel = "Copy code example",
}: {
  readonly code: string;
  readonly filename?: string;
  readonly ariaLabel?: string;
}) {
  const { copied, copy } = useClipboard();

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
        <span className="font-mono text-xs text-slate-400">{filename ?? "typescript"}</span>
        <button
          type="button"
          aria-label={copied ? "Copied code example" : ariaLabel}
          onClick={() => copy(code)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          {copied ? (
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
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
        <code>{renderHighlightedCode(code)}</code>
      </pre>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Code copied to clipboard" : ""}
      </span>
    </div>
  );
}

interface UsageSnippet {
  readonly filename: string;
  readonly entryBadge: string;
  readonly note: string;
  readonly code: string;
}

const RUNTIME_TABS: readonly { readonly key: RuntimeTab; readonly label: string }[] = [
  { key: "node", label: "Node.js" },
  { key: "browser", label: "Browser" },
  { key: "cli", label: "CLI" },
  { key: "other", label: "Other Languages" },
];

const RUNTIME_KEYS: readonly RuntimeTab[] = ["node", "browser", "cli", "other"];

const OTHER_LANGS: readonly { readonly key: OtherLang; readonly label: string }[] = [
  { key: "python", label: "Python" },
  { key: "go", label: "Go" },
  { key: "java", label: "Java" },
  { key: "csharp", label: "C# (.NET)" },
  { key: "php", label: "PHP" },
];

const PRIMARY_SNIPPETS: Record<Exclude<RuntimeTab, "other">, UsageSnippet> = {
  node: {
    filename: "extract.ts",
    entryBadge: `${PKG}/node`,
    note: "Reads from disk and enforces maxFileBytes via fs.stat() before buffering. Load your *.mapping.json once at startup in production.",
    code: `import { readFile } from "node:fs/promises";
import { extractFromPath, type MappingConfig } from "${PKG}/node";

const config = JSON.parse(
  await readFile("./mappings/invoice.mapping.json", "utf8"),
) as MappingConfig;

const result = await extractFromPath("./uploads/invoice.xlsx", config, {
  valueMode: "formatted", // or "raw" for native numbers & Dates
  strict: true,           // throw StrictModeError on header/layout drift
  limits: {
    maxFileBytes: 10 * 1024 * 1024,
    maxRows: 50_000,
    maxCells: 500_000,
  },
});

return result.fields;`,
  },
  browser: {
    filename: "upload-handler.ts",
    entryBadge: PKG,
    note: "Zero Node dependencies — accepts ArrayBuffer or Uint8Array directly from a File input.",
    code: `import { extract, type MappingConfig } from "${PKG}";
import rawConfig from "./invoice.mapping.json";

const config = rawConfig as MappingConfig;

export async function handleFileUpload(file: File) {
  const bytes = await file.arrayBuffer();
  const result = await extract(bytes, config, {
    valueMode: "formatted",
    limits: { maxFileBytes: 10 * 1024 * 1024 },
  });

  if (result.warnings.length > 0) {
    console.warn("Layout drift warnings:", result.warnings);
  }
  return result.fields;
}`,
  },
  cli: {
    filename: "terminal",
    entryBadge: "CLI (Node ≥ 20)",
    note: "Takes a workbook path and a saved *.mapping.json file path. Enforces default safety limits (25 MiB / 100k rows / 1M cells) and exits 0 on success or 1 on error.",
    code: `# Production: run the pinned CLI (global \`excel-mapping\` or \`./node_modules/.bin/excel-mapping\`)
excel-mapping extract ./invoice.xlsx ./mappings/invoice.mapping.json --strict

# Override sheet, emit raw numbers/Dates, or pretty-print JSON
excel-mapping extract ./invoice.xlsx ./mappings/invoice.mapping.json --sheet "Invoice" --raw --pretty

# Validate mapping configs in CI before deploying
excel-mapping validate ./mappings/invoice.mapping.json`,
  },
};

const OTHER_LANG_SNIPPETS: Record<OtherLang, UsageSnippet> = {
  python: {
    filename: "extract.py",
    entryBadge: "CLI via subprocess (Node ≥ 20)",
    note: "Calls the installed excel-mapping CLI with a timeout and checks exit status. For a local npm install, pass ./node_modules/.bin/excel-mapping.",
    code: `import json
import subprocess

proc = subprocess.run(
    ["excel-mapping", "extract", "./invoice.xlsx", "./mappings/invoice.mapping.json", "--strict"],
    capture_output=True,
    text=True,
    timeout=30,
)
if proc.returncode != 0:
    raise RuntimeError(f"Extraction failed: {proc.stderr.strip() or proc.stdout.strip()}")

result = json.loads(proc.stdout)
fields = result["fields"]`,
  },
  go: {
    filename: "extract.go",
    entryBadge: "CLI via os/exec (Node ≥ 20)",
    note: "Runs the installed excel-mapping CLI with a context timeout, captures stderr on failure, and unmarshals JSON stdout.",
    code: `package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"os/exec"
	"time"
)

func extractExcel(filePath, configPath string) (map[string]any, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	var stderr bytes.Buffer
	cmd := exec.CommandContext(ctx, "excel-mapping", "extract", filePath, configPath, "--strict")
	cmd.Stderr = &stderr

	out, err := cmd.Output()
	if err != nil {
		return nil, fmt.Errorf("extraction failed: %s", stderr.String())
	}

	var result map[string]any
	if err := json.Unmarshal(out, &result); err != nil {
		return nil, err
	}
	return result, nil
}`,
  },
  java: {
    filename: "ExtractExcel.java",
    entryBadge: "CLI via ProcessBuilder (Node ≥ 20)",
    note: "Runs the installed excel-mapping CLI with a timeout and captures stderr on non-zero exit.",
    code: `import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;

Process process = new ProcessBuilder(
    "excel-mapping", "extract", "./invoice.xlsx", "./mappings/invoice.mapping.json", "--strict"
).start();

String json = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
if (!process.waitFor(30, TimeUnit.SECONDS)) {
    process.destroyForcibly();
    throw new RuntimeException("Extraction timed out");
}
if (process.exitValue() != 0) {
    String err = new String(process.getErrorStream().readAllBytes(), StandardCharsets.UTF_8);
    throw new RuntimeException("Extraction failed: " + err.trim());
}`,
  },
  csharp: {
    filename: "Extract.cs",
    entryBadge: "CLI via Process (Node ≥ 20)",
    note: "Reads stdout and stderr concurrently to avoid pipe deadlocks, enforces a timeout, and checks ExitCode.",
    code: `using System.Diagnostics;
using System.Text.Json;

var psi = new ProcessStartInfo("excel-mapping", "extract ./invoice.xlsx ./mappings/invoice.mapping.json --strict")
{
    RedirectStandardOutput = true,
    RedirectStandardError = true,
    UseShellExecute = false
};

using var proc = Process.Start(psi)!;
var stdoutTask = proc.StandardOutput.ReadToEndAsync();
var stderrTask = proc.StandardError.ReadToEndAsync();

using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(30));
await proc.WaitForExitAsync(cts.Token);

if (proc.ExitCode != 0)
    throw new Exception($"Extraction failed: {(await stderrTask).Trim()}");

using var doc = JsonDocument.Parse(await stdoutTask);
var fields = doc.RootElement.GetProperty("fields");`,
  },
  php: {
    filename: "extract.php",
    entryBadge: "CLI via Process / proc_open (Node ≥ 20)",
    note: "Pass a saved *.mapping.json path and pin the package locally or in your container. In Laravel, use Symfony Process (with setTimeout) or Process::timeout(30)->run([...]).",
    code: `<?php
// Global install: ['excel-mapping', 'extract', $excelPath, $configPath, '--strict']
// Local npm install (e.g. Laravel):
$cmd = [
    'node',
    base_path('node_modules/${PKG}/dist/cli.js'),
    'extract',
    $excelPath,
    resource_path('mappings/invoice.mapping.json'),
    '--strict',
];

$proc = proc_open($cmd, [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
if ($proc === false) {
    throw new RuntimeException('Failed to start excel-mapping process.');
}

$stdout = stream_get_contents($pipes[1]);
$stderr = stream_get_contents($pipes[2]);
fclose($pipes[1]);
fclose($pipes[2]);

if (proc_close($proc) !== 0) {
    throw new RuntimeException('Extraction failed: ' . trim($stderr ?: $stdout));
}

$result = json_decode($stdout, true, 512, JSON_THROW_ON_ERROR);
$fields = $result['fields'];`,
  },
};

export function DocsUsageTabs() {
  const baseId = useId();
  const [runtime, setRuntime] = useState<RuntimeTab>("node");
  const [otherLang, setOtherLang] = useState<OtherLang>("python");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const current: UsageSnippet =
    runtime === "other" ? OTHER_LANG_SNIPPETS[otherLang] : PRIMARY_SNIPPETS[runtime];

  return (
    <div className="space-y-3">
      {/* Primary 4-Tab Runtime Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Runtime">
          {RUNTIME_TABS.map((tab) => {
            const active = runtime === tab.key;
            return (
              <button
                key={tab.key}
                ref={(el) => {
                  tabRefs.current[tab.key] = el;
                }}
                id={`${baseId}-tab-${tab.key}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`${baseId}-panel`}
                tabIndex={active ? 0 : -1}
                onClick={() => setRuntime(tab.key)}
                onKeyDown={(e) =>
                  handleTablistKeyDown(e, RUNTIME_KEYS, runtime, setRuntime, tabRefs)
                }
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 sm:py-1 ${
                  active
                    ? "bg-accent-600 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-medium text-slate-700 ring-1 ring-slate-200">
          {current.entryBadge}
        </span>
      </div>

      {/* Secondary Language Pills (only when "Other Languages" is active) */}
      {runtime === "other" && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Language">
          {OTHER_LANGS.map((lang) => {
            const active = otherLang === lang.key;
            return (
              <button
                key={lang.key}
                type="button"
                aria-pressed={active}
                onClick={() => setOtherLang(lang.key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 ${
                  active
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Active Runtime Panel */}
      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${runtime}`}
        className="space-y-2.5"
      >
        <p className="text-xs leading-relaxed text-slate-600">{current.note}</p>
        <DocsCodeBlock filename={current.filename} code={current.code} />
      </div>
    </div>
  );
}

export function DocsSidebarNav({ groups }: { readonly groups: readonly DocsNavGroup[] }) {
  const allItems = groups.flatMap((g) => g.items);
  const idKey = allItems.map((i) => i.id).join(",");
  const [activeId, setActiveId] = useState<string>(allItems[0]?.id ?? "export-config");

  useEffect(() => {
    const ids = idKey.split(",").filter(Boolean);
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const visibleIds = new Set<string>();

    const updateActive = () => {
      // Bottom-of-page fallback so the final section activates on tall viewports
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        const last = ids[ids.length - 1];
        if (last) setActiveId(last);
        return;
      }
      for (const id of ids) {
        if (visibleIds.has(id)) {
          setActiveId(id);
          return;
        }
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleIds.add(entry.target.id);
          } else {
            visibleIds.delete(entry.target.id);
          }
        }
        updateActive();
      },
      { rootMargin: "-84px 0px -60% 0px", threshold: 0 },
    );

    for (const section of sections) {
      observer.observe(section);
    }
    window.addEventListener("scroll", updateActive, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateActive);
    };
  }, [idKey]);

  return (
    <>
      {/* Sticky Mobile Quick-Jump Strip */}
      <nav
        aria-label="Documentation sections"
        className="sticky top-[57px] z-20 -mx-4 mb-6 flex gap-1.5 overflow-x-auto border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:hidden"
      >
        {allItems.map((item) => {
          const isActive = activeId === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={isActive ? "location" : undefined}
              onClick={() => setActiveId(item.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 ${
                isActive
                  ? "bg-accent-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:text-slate-950"
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </nav>

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-52 shrink-0 lg:block">
        <nav
          aria-label="Documentation sections"
          className="sticky top-20 max-h-[calc(100vh-6rem)] space-y-6 overflow-y-auto pr-2"
        >
          {groups.map((group) => (
            <div key={group.title}>
              <p className="px-2.5 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                {group.title}
              </p>
              <ul className="mt-1.5 space-y-0.5">
                {group.items.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        aria-current={isActive ? "location" : undefined}
                        onClick={() => setActiveId(item.id)}
                        className={`block rounded-lg px-2.5 py-1.5 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 ${
                          isActive
                            ? "bg-accent-50 font-semibold text-accent-700"
                            : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950"
                        }`}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
