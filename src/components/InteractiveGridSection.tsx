"use client";

import React, { useEffect, useRef } from "react";

interface InteractiveGridSectionProps {
  readonly id?: string;
  readonly theme: "light" | "dark";
  readonly className?: string;
  readonly children: React.ReactNode;
}

const CELL_W = 40;
const CELL_H = 24;
const FADE_MS = 420;

interface LitCell {
  col: number;
  row: number;
  lastActiveAt: number;
}

/**
 * Full-bleed section wrapper with a crisp rectangular spreadsheet grid
 * (slate on light sections, emerald on dark sections) and a 60fps <canvas>
 * overlay that illuminates cells under the cursor with a ~420ms soft fade trail.
 */
export function InteractiveGridSection({
  id,
  theme,
  className = "",
  children,
}: InteractiveGridSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    // Respect reduced motion and disable on coarse touch pointers
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (reducedMotion || coarsePointer) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const litCells = new Map<string, LitCell>();
    let hoveredKey: string | null = null;
    let rafId: number | null = null;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(section);

    const isDark = theme === "dark";

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const [key, cell] of litCells.entries()) {
        const isCurrent = key === hoveredKey;
        const elapsed = isCurrent ? 0 : now - cell.lastActiveAt;
        if (!isCurrent && elapsed >= FADE_MS) {
          litCells.delete(key);
          continue;
        }

        // Smooth ease-out fade
        const t = isCurrent ? 1 : Math.pow(1 - elapsed / FADE_MS, 1.8);
        const x = cell.col * CELL_W;
        const y = cell.row * CELL_H;

        const fillAlpha = isDark ? 0.16 * t : 0.085 * t;
        const strokeAlpha = isDark ? 0.42 * t : 0.28 * t;

        ctx.fillStyle = isDark
          ? `rgba(16, 185, 129, ${fillAlpha.toFixed(4)})`
          : `rgba(5, 150, 105, ${fillAlpha.toFixed(4)})`;
        ctx.fillRect(x + 0.5, y + 0.5, CELL_W - 1, CELL_H - 1);

        ctx.strokeStyle = isDark
          ? `rgba(52, 211, 153, ${strokeAlpha.toFixed(4)})`
          : `rgba(4, 120, 87, ${strokeAlpha.toFixed(4)})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, CELL_W - 1, CELL_H - 1);
      }

      if (litCells.size > 0) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    };

    const scheduleRender = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = section.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      const col = Math.floor(x / CELL_W);
      const row = Math.floor(y / CELL_H);
      const key = `${col}:${row}`;
      const now = performance.now();

      if (hoveredKey && hoveredKey !== key) {
        const prev = litCells.get(hoveredKey);
        if (prev) prev.lastActiveAt = now;
      }

      hoveredKey = key;
      litCells.set(key, { col, row, lastActiveAt: now });
      scheduleRender();
    };

    const handlePointerLeave = () => {
      if (hoveredKey) {
        const prev = litCells.get(hoveredKey);
        if (prev) prev.lastActiveAt = performance.now();
        hoveredKey = null;
        scheduleRender();
      }
    };

    section.addEventListener("pointermove", handlePointerMove, { passive: true });
    section.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      ro.disconnect();
      section.removeEventListener("pointermove", handlePointerMove);
      section.removeEventListener("pointerleave", handlePointerLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [theme]);

  const gridLineColor =
    theme === "dark" ? "rgba(16, 185, 129, 0.13)" : "rgba(15, 23, 42, 0.065)";

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`relative overflow-hidden ${
        theme === "dark"
          ? "border-b border-slate-800 bg-slate-950 text-white"
          : "border-b border-slate-200 bg-white text-slate-900"
      } ${className}`}
    >
      {/* Static rectangular cell gridlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(to right, ${gridLineColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridLineColor} 1px, transparent 1px)`,
          backgroundSize: `${CELL_W}px ${CELL_H}px`,
        }}
      />

      {/* Interactive cursor-lit cells canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Section content */}
      <div className="relative z-10">{children}</div>
    </section>
  );
}
