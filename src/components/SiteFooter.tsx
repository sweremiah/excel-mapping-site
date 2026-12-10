"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import { EXTERNAL_LINKS } from "@/lib/links";

const CELL_W = 9;
const CELL_H = 5;
const CELL_GAP = 2;
const STEP_X = CELL_W + CELL_GAP;
const STEP_Y = CELL_H + CELL_GAP;

const EMERALD_PALETTE = [
  "#047857",
  "#059669",
  "#10b981",
  "#34d399",
  "#6ee7b7",
  "#a7f3d0",
] as const;

interface DomeCell {
  col: number;
  row: number;
  x: number;
  y: number;
  baseColor: string;
  baseAlpha: number;
  energy: number;
}

interface RippleWave {
  x: number;
  y: number;
  startAt: number;
}

/** Module-level guard to avoid React StrictMode double-POSTing /api/views. */
let viewsRequestInFlight: Promise<{
  configured?: boolean;
  month?: string;
  views?: number | null;
} | null> | null = null;

function InteractiveExcelHorizon() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let cells: DomeCell[] = [];
    let pointer: { x: number; y: number } | null = null;
    let hoveredCell: DomeCell | null = null;
    const ripples: RippleWave[] = [];
    let rafId: number | null = null;

    const buildDome = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Exact chord-sagitta circle math: guarantees unclipped curved crest at any viewport width
      const apexY = Math.max(20, height * 0.12);
      const halfSpan = Math.min(width * 0.56, 760);
      const sagitta = Math.max(40, height - apexY);
      const radius = (halfSpan * halfSpan + sagitta * sagitta) / (2 * sagitta);
      const cx = width / 2;
      const cy = apexY + radius;

      const cols = Math.ceil(width / STEP_X) + 1;
      const rows = Math.ceil(height / STEP_Y) + 1;
      const offsetX = (width - cols * STEP_X) / 2;

      const nextCells: DomeCell[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = offsetX + c * STEP_X;
          const y = r * STEP_Y;
          const dx = x + CELL_W / 2 - cx;
          const dy = y + CELL_H / 2 - cy;
          const dist = Math.hypot(dx, dy);
          const depth = radius - dist;

          const hash = ((c * 37 + r * 73 + c * r * 13) % 100) / 100;

          // Keep a clean margin above y = 6 so no dithered cell ever clips flat at the top
          if (y < 6 || depth < -14) continue;
          if (depth < 16 && hash > (depth + 14) / 30) continue;
          if (depth > 26 && hash > 0.89) continue;

          const wave = Math.sin(c * 0.16 + r * 0.24) * 0.5 + 0.5;
          let colorIdx: number;
          if (depth < 12) {
            colorIdx = hash > 0.5 ? 0 : 1;
          } else if (depth < 38) {
            colorIdx = wave > 0.6 ? 1 : 2;
          } else if (depth < 88) {
            colorIdx = wave > 0.55 ? 3 : 4;
          } else {
            colorIdx = wave > 0.45 ? 4 : 5;
          }

          nextCells.push({
            col: c,
            row: r,
            x,
            y,
            baseColor: EMERALD_PALETTE[colorIdx]!,
            baseAlpha: depth < 12 ? 0.92 : 0.84,
            energy: 0,
          });
        }
      }

      cells = nextCells;
    };

    const drawFrame = (now: number) => {
      rafId = null;
      ctx.clearRect(0, 0, width, height);

      // Prune finished click ripples (700ms lifetime)
      for (let i = ripples.length - 1; i >= 0; i--) {
        if (now - ripples[i]!.startAt > 700) {
          ripples.splice(i, 1);
        }
      }

      let maxEnergy = 0;
      const magneticRadius = 115;

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i]!;
        const centerX = cell.x + CELL_W / 2;
        const centerY = cell.y + CELL_H / 2;

        let targetEnergy = 0;

        if (!reducedMotion && pointer) {
          const d = Math.hypot(centerX - pointer.x, centerY - pointer.y);
          if (d < magneticRadius) {
            const norm = 1 - d / magneticRadius;
            targetEnergy = Math.max(targetEnergy, norm * norm);
          }
        }

        if (!reducedMotion && ripples.length > 0) {
          for (let j = 0; j < ripples.length; j++) {
            const wave = ripples[j]!;
            const elapsed = now - wave.startAt;
            const waveRadius = elapsed * 0.36;
            const ringDist = Math.abs(Math.hypot(centerX - wave.x, centerY - wave.y) - waveRadius);
            if (ringDist < 34) {
              const fade = 1 - elapsed / 700;
              const ringBoost = (1 - ringDist / 34) * fade;
              targetEnergy = Math.max(targetEnergy, ringBoost);
            }
          }
        }

        if (targetEnergy > cell.energy) {
          cell.energy += (targetEnergy - cell.energy) * 0.35;
        } else {
          cell.energy *= 0.89;
          if (cell.energy < 0.006) cell.energy = 0;
        }

        if (cell.energy > maxEnergy) maxEnergy = cell.energy;

        const liftY = cell.energy * -3.5;
        const grow = cell.energy * 1.4;
        const drawX = cell.x - grow / 2;
        const drawY = cell.y + liftY - grow / 2;
        const drawW = CELL_W + grow;
        const drawH = CELL_H + grow * 0.7;

        ctx.globalAlpha = Math.min(1, cell.baseAlpha + cell.energy * 0.16);
        ctx.fillStyle = cell.energy > 0.45 ? "#047857" : cell.energy > 0.2 ? "#059669" : cell.baseColor;
        ctx.beginPath();
        ctx.roundRect(drawX, drawY, drawW, drawH, 1.5);
        ctx.fill();
      }

      // Active Excel selection outline on hovered cell
      if (hoveredCell) {
        const liftY = hoveredCell.energy * -3.5;
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#064e3b";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
          hoveredCell.x - 1,
          hoveredCell.y + liftY - 1,
          CELL_W + 2,
          CELL_H + 2,
        );
      }

      ctx.globalAlpha = 1;

      if (!reducedMotion && (maxEnergy > 0.008 || ripples.length > 0)) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const findNearestCell = (x: number, y: number): DomeCell | null => {
      let best: DomeCell | null = null;
      let bestDist = 18;
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i]!;
        const d = Math.hypot(cell.x + CELL_W / 2 - x, cell.y + CELL_H / 2 - y);
        if (d < bestDist) {
          bestDist = d;
          best = cell;
        }
      }
      return best;
    };

    buildDome();
    drawFrame(performance.now());

    const ro = new ResizeObserver(() => {
      buildDome();
      drawFrame(performance.now());
    });
    ro.observe(container);

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointer = { x, y };
      hoveredCell = findNearestCell(x, y);
      schedule();
    };

    const handlePointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      hoveredCell = findNearestCell(x, y);
      if (!reducedMotion) {
        ripples.push({ x, y, startAt: performance.now() });
      }
      schedule();
    };

    const handlePointerLeave = () => {
      pointer = null;
      hoveredCell = null;
      schedule();
    };

    canvas.addEventListener("pointermove", handlePointerMove, { passive: true });
    canvas.addEventListener("pointerdown", handlePointerDown, { passive: true });
    canvas.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      ro.disconnect();
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative h-48 w-full touch-pan-y sm:h-56">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block h-full w-full cursor-crosshair select-none"
      />
    </div>
  );
}

/** Original 3-sticker cluster in Excel Map Studio's style: mini grid, JSON braces, and check. */
function StudioStickerCluster() {
  return (
    <svg
      viewBox="0 0 64 26"
      aria-hidden="true"
      className="h-6 w-14 shrink-0 drop-shadow-2xs"
    >
      {/* Sticker 1: Emerald mini spreadsheet grid */}
      <g transform="translate(2, 2) rotate(-6 11 11)">
        <rect x="0" y="0" width="22" height="22" rx="7" fill="#059669" stroke="#ffffff" strokeWidth="2.2" />
        <path
          d="M6.5 8.5H15.5M6.5 13.5H15.5M11 6.5V15.5"
          stroke="#ecfdf5"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>

      {/* Sticker 2: Warm amber JSON braces */}
      <g transform="translate(21, 1.5) rotate(3 11 11)">
        <rect x="0" y="0" width="22" height="22" rx="7" fill="#f59e0b" stroke="#ffffff" strokeWidth="2.2" />
        <text
          x="11"
          y="14.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="10.5"
          fontWeight="700"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          {"{}"}
        </text>
      </g>

      {/* Sticker 3: Crisp sky schema-valid check */}
      <g transform="translate(40, 2.5) rotate(7 11 11)">
        <rect x="0" y="0" width="22" height="22" rx="7" fill="#0284c7" stroke="#ffffff" strokeWidth="2.2" />
        <path
          d="M7 11.5L9.8 14.3L15.2 8.2"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function SiteFooter() {
  const [monthlyViews, setMonthlyViews] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const now = new Date();
    const fallbackMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const fallbackKey = `ems_viewed_${fallbackMonth}`;

    let alreadyCounted = false;
    try {
      alreadyCounted = window.sessionStorage.getItem(fallbackKey) === "1";
    } catch {
      // sessionStorage unavailable
    }

    const method = alreadyCounted ? "GET" : "POST";

    const runFetch = () => {
      if (!viewsRequestInFlight) {
        viewsRequestInFlight = fetch("/api/views", {
          method,
          cache: "no-store",
          signal: controller.signal,
        })
          .then((res) => (res.ok ? (res.json() as Promise<{ configured?: boolean; month?: string; views?: number | null }>) : null))
          .catch(() => null)
          .finally(() => {
            viewsRequestInFlight = null;
          });
      }
      return viewsRequestInFlight;
    };

    runFetch().then((data) => {
      if (controller.signal.aborted || !data) return;
      if (data.configured && typeof data.views === "number") {
        setMonthlyViews(data.views);
        if (!alreadyCounted) {
          const key = `ems_viewed_${data.month ?? fallbackMonth}`;
          try {
            window.sessionStorage.setItem(key, "1");
          } catch {
            // ignore storage errors
          }
        }
      }
    });

    return () => controller.abort();
  }, []);

  return (
    <footer className="relative overflow-hidden border-t border-slate-200 bg-white text-slate-900">
      {/* Centered Editorial Block */}
      <div className="mx-auto flex max-w-2xl flex-col items-center px-4 pt-16 pb-6 text-center sm:px-6 sm:pt-20">
        <figure className="flex flex-col items-center">
          <blockquote className="max-w-md text-balance text-2xl font-semibold italic tracking-tight text-slate-950 sm:text-3xl sm:leading-snug">
            &ldquo;Every messy spreadsheet deserves a{" "}
            <span className="text-accent-600">clean schema.</span>&rdquo;
          </blockquote>
          <figcaption className="mt-4 font-mono text-xs tracking-wide text-slate-500">
            Gemini 4 Neon (Medium)
          </figcaption>
        </figure>

        {/* Compact Centered Quick Links */}
        <nav
          aria-label="Footer navigation"
          className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-slate-600 sm:gap-x-3"
        >
          <Link
            href="/studio"
            className="group inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
          >
            <FileSpreadsheet
              className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-accent-600"
              aria-hidden="true"
            />
            <span>Studio</span>
          </Link>
          <Link
            href="/docs"
            className="group inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
          >
            <BookOpen
              className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-accent-600"
              aria-hidden="true"
            />
            <span>Docs</span>
          </Link>
          <a
            href={EXTERNAL_LINKS.npmPackageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
          >
            <Download
              className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-accent-600"
              aria-hidden="true"
            />
            <span>npm</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </nav>

        <p className="mt-4 font-mono text-xs text-slate-500">
          Excel Map Studio · specVersion: 1 · MIT
        </p>

        {/* Explore the Creator Pill */}
        <a
          href={EXTERNAL_LINKS.creator.portfolioUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-medium text-slate-900 shadow-2xs transition hover:border-accent-300 hover:bg-accent-50 hover:text-accent-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-600 font-mono text-[10px] font-bold text-white"
          >
            JM
          </span>
          <span>Explore the creator</span>
          <ArrowUpRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>

      {/* Interactive Curved Excel Pixel-Cell Horizon + All-Time Users Pill */}
      <div className="relative">
        <InteractiveExcelHorizon />

        {/* Centered Plush Frosted Users Pill */}
        <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center px-4 sm:bottom-8">
          <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full border border-white/85 bg-emerald-50/90 px-6 py-3 font-mono text-xs text-slate-700 shadow-[0_12px_32px_-8px_rgba(4,120,87,0.35)] backdrop-blur-md sm:px-7 sm:py-3.5 sm:text-sm">
            <span>Thanks for the</span>
            <StudioStickerCluster />
            <span>
              <strong className="font-bold text-slate-950 tabular-nums">
                {monthlyViews !== null ? `+${monthlyViews.toLocaleString("en-US")}` : "—"}
              </strong>{" "}
              users. Hope you enjoyed it!
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
