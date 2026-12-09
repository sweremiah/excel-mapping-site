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
  /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:import|from|with|type|const|let|var|await|async|try|catch|if|return|throw|new|as|true|false|npx|def|package|func|using|public|class|echo|print)\b)/gm;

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
    note: "Reads a file directly from disk and enforces maxFileBytes via fs.stat() before buffering.",
    code: `import { extractFromPath, type MappingConfig } from "${PKG}/node";
import rawConfig from "./invoice.mapping.json" with { type: "json" };

const config = rawConfig as MappingConfig;

const result = await extractFromPath("./uploads/invoice.xlsx", config, {
  valueMode: "formatted", // or "raw" for native numbers & Dates
  strict: false,          // set true to throw on drift warnings
});

console.log(result.fields);
// { invoice_no: "INV-2048", line_items: [{ Item: "Sensor Pack", Qty: "12" }] }
console.log(result.warnings); // []`,
  },
  browser: {
    filename: "upload-handler.ts",
    entryBadge: PKG,
    note: "Zero Node dependencies — accepts ArrayBuffer or Uint8Array directly from a File input.",
    code: `import { extract, type MappingConfig } from "${PKG}";
import rawConfig from "./invoice.mapping.json" with { type: "json" };

const config = rawConfig as MappingConfig;

export async function handleFileUpload(file: File) {
  const bytes = await file.arrayBuffer();
  const result = await extract(bytes, config, { valueMode: "formatted" });

  console.log(result.fields);
  return result;
}`,
  },
  cli: {
    filename: "terminal",
    entryBadge: "CLI (Node ≥ 20)",
    note: "Outputs structured JSON to stdout. Exits 0 on success or 1 on error / strict-mode warning.",
    code: `# Extract a workbook using your exported mapping config
npx -y ${PKG} extract ./invoice.xlsx ./invoice.mapping.json --pretty

# Override sheet, emit raw numbers/Dates, and fail on drift warnings
npx -y ${PKG} extract ./invoice.xlsx ./invoice.mapping.json --sheet "Invoice" --raw --strict

# Validate a mapping config file
npx -y ${PKG} validate ./invoice.mapping.json`,
  },
};

const OTHER_LANG_SNIPPETS: Record<OtherLang, UsageSnippet> = {
  python: {
    filename: "extract.py",
    entryBadge: "CLI via subprocess (Node ≥ 20)",
    note: "No npm project required — invoke the CLI via subprocess and parse stdout with json.loads().",
    code: `import json
import subprocess

proc = subprocess.run(
    ["npx", "-y", "${PKG}", "extract", "./invoice.xlsx", "./invoice.mapping.json"],
    capture_output=True,
    text=True,
    check=True,
)

result = json.loads(proc.stdout)
print(result["fields"])`,
  },
  go: {
    filename: "main.go",
    entryBadge: "CLI via os/exec (Node ≥ 20)",
    note: "Run npx with os/exec and unmarshal stdout directly into a struct or map.",
    code: `package main

import (
	"encoding/json"
	"fmt"
	"os/exec"
)

func main() {
	cmd := exec.Command("npx", "-y", "${PKG}", "extract", "./invoice.xlsx", "./invoice.mapping.json")
	out, err := cmd.Output()
	if err != nil {
		panic(err)
	}

	var result map[string]any
	if err := json.Unmarshal(out, &result); err != nil {
		panic(err)
	}
	fmt.Println(result["fields"])
}`,
  },
  java: {
    filename: "ExtractExcel.java",
    entryBadge: "CLI via ProcessBuilder (Node ≥ 20)",
    note: "Execute the CLI via ProcessBuilder and parse the returned JSON string with Jackson or Gson.",
    code: `import java.nio.charset.StandardCharsets;

Process process = new ProcessBuilder(
    "npx", "-y", "${PKG}", "extract", "./invoice.xlsx", "./invoice.mapping.json"
).start();

String json = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
if (process.waitFor() != 0) {
    throw new RuntimeException("Extraction failed");
}`,
  },
  csharp: {
    filename: "Extract.cs",
    entryBadge: "CLI via Process (Node ≥ 20)",
    note: "Run npx via System.Diagnostics.Process and parse stdout with System.Text.Json.",
    code: `using System.Diagnostics;
using System.Text.Json;

var psi = new ProcessStartInfo("npx", "-y ${PKG} extract ./invoice.xlsx ./invoice.mapping.json")
{
    RedirectStandardOutput = true,
    UseShellExecute = false
};

using var proc = Process.Start(psi)!;
string json = await proc.StandardOutput.ReadToEndAsync();
await proc.WaitForExitAsync();

using var doc = JsonDocument.Parse(json);
Console.WriteLine(doc.RootElement.GetProperty("fields"));`,
  },
  php: {
    filename: "extract.php",
    entryBadge: "CLI via shell_exec (Node ≥ 20)",
    note: "Escape file arguments with escapeshellarg() and decode stdout with json_decode().",
    code: `<?php
$cmd = sprintf(
    'npx -y ${PKG} extract %s %s',
    escapeshellarg('./invoice.xlsx'),
    escapeshellarg('./invoice.mapping.json')
);

$output = shell_exec($cmd);
$result = json_decode($output ?? '', true, 512, JSON_THROW_ON_ERROR);
print_r($result['fields']);`,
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
