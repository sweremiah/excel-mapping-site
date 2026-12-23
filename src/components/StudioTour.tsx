"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Compass, Loader2, RotateCcw, X } from "lucide-react";

export interface StudioTourStep {
  readonly id: string;
  readonly target: string;
  readonly title: string;
  readonly description: string;
  readonly mobileDescription?: string;
  readonly preferredPlacement?: "right" | "left" | "bottom" | "top";
}

export const STUDIO_TOUR_STEPS: readonly StudioTourStep[] = [
  {
    id: "grid",
    target: '[data-tour="studio-grid"]',
    title: "Explore & Select Cells",
    description:
      "Here you can click or drag any cells on the spreadsheet to pick headers, double-click a cell to inspect/copy its value, or use Ctrl + Scroll (and the zoom controls) to adjust the view.",
    preferredPlacement: "right",
  },
  {
    id: "mapping-sidebar",
    target: '[data-tour="mapping-sidebar"]',
    title: "Configure Mapping Rules",
    description:
      "Use the Mapping Section to create or edit rules — choose Single for key-value fields or Continuous for multi-row tables, then set the direction and range.",
    preferredPlacement: "right",
  },
  {
    id: "mapped-values",
    target: '[data-tour="mapped-values"]',
    title: "Mapped Values & Live Preview",
    description:
      "Every rule you add appears here. Select any mapped value to inspect its live extracted JSON and fine-tune extraction settings.",
    preferredPlacement: "left",
  },
  {
    id: "download-json",
    target: '[data-tour="download-json"]',
    title: "Export Your Mapping Config",
    description:
      "When your rules look good, download or copy the validated specVersion: 1 JSON config to run in Node.js, browsers, or the CLI with excel-mapping.",
    preferredPlacement: "left",
  },
  {
    id: "mode-test",
    target: '[data-tour="mode-test"]',
    title: "Verify in Test Mode",
    description:
      "Switch to Test mode anytime to drop another Excel or CSV file against your mapping config and verify the extracted JSON output 100% locally.",
    preferredPlacement: "bottom",
  },
  {
    id: "upload-workbook",
    target: '[data-tour="upload-workbook"]',
    title: "Load Your Own Spreadsheet",
    description:
      "Ready to map your own data? Click Replace here — or drag and drop any .xlsx, .xls, .ods, or .csv file anywhere on the page. Files never leave your browser.",
    mobileDescription:
      "Ready to map your own data? Drag and drop any .xlsx, .xls, .ods, or .csv file anywhere on the page — files are parsed 100% locally and never leave your browser.",
    preferredPlacement: "bottom",
  },
];

interface StudioTourProps {
  readonly isOpen: boolean;
  readonly isLoading?: boolean;
  readonly stepIndex: number;
  readonly canResetSample?: boolean;
  readonly onChangeStep: (nextIndex: number) => void;
  readonly onClose: () => void;
  readonly onFinishAndReset?: () => void;
}

interface SpotlightRect {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

type ResolvedPlacement = "right" | "left" | "bottom" | "top" | "inset" | "center";

interface CardPosition {
  readonly top: number;
  readonly left: number;
  readonly placement: ResolvedPlacement;
  readonly arrowOffset: number | null;
}

const TOUR_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const CARD_WIDTH = 344;
const DEFAULT_CARD_HEIGHT = 245;
const SPOTLIGHT_PADDING = 6;
const VIEWPORT_MARGIN = 16;
const GAP = 14;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function computeCardPosition(
  rect: SpotlightRect | null,
  preferred: StudioTourStep["preferredPlacement"],
  cardHeight: number,
): CardPosition {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const cardW = Math.min(CARD_WIDTH, vw - VIEWPORT_MARGIN * 2);
  const cardH = Math.max(180, cardHeight);

  if (!rect) {
    return {
      top: clamp((vh - cardH) / 2, VIEWPORT_MARGIN, vh - cardH - VIEWPORT_MARGIN),
      left: clamp((vw - cardW) / 2, VIEWPORT_MARGIN, vw - cardW - VIEWPORT_MARGIN),
      placement: "center",
      arrowOffset: null,
    };
  }

  const candidates: Array<"right" | "left" | "bottom" | "top"> = preferred
    ? [
        preferred,
        ...(["right", "left", "bottom", "top"] as const).filter((p) => p !== preferred),
      ]
    : ["bottom", "right", "left", "top"];

  const targetCenterX = rect.left + rect.width / 2;
  const targetCenterY = rect.top + rect.height / 2;
  const clampLeft = (l: number) => clamp(l, VIEWPORT_MARGIN, vw - cardW - VIEWPORT_MARGIN);
  const clampTop = (t: number) => clamp(t, VIEWPORT_MARGIN, vh - cardH - VIEWPORT_MARGIN);

  for (const placement of candidates) {
    if (placement === "right" && rect.left + rect.width + GAP + cardW + VIEWPORT_MARGIN <= vw) {
      const left = rect.left + rect.width + GAP;
      // For tall panels (> 60% viewport), align near upper-third; for short targets, center vertically
      const idealTop =
        rect.height > vh * 0.6 ? rect.top + 28 : targetCenterY - cardH / 2;
      const top = clampTop(idealTop);
      const arrowOffset = clamp(targetCenterY - top, 28, cardH - 28);
      return { left, top, placement: "right", arrowOffset };
    }
    if (placement === "left" && rect.left - GAP - cardW >= VIEWPORT_MARGIN) {
      const left = rect.left - GAP - cardW;
      const idealTop =
        rect.height > vh * 0.6 ? rect.top + 28 : targetCenterY - cardH / 2;
      const top = clampTop(idealTop);
      const arrowOffset = clamp(targetCenterY - top, 28, cardH - 28);
      return { left, top, placement: "left", arrowOffset };
    }
    if (
      placement === "bottom" &&
      rect.top + rect.height + GAP + cardH + VIEWPORT_MARGIN <= vh
    ) {
      const top = rect.top + rect.height + GAP;
      const left = clampLeft(targetCenterX - cardW / 2);
      const arrowOffset = clamp(targetCenterX - left, 28, cardW - 28);
      return { left, top, placement: "bottom", arrowOffset };
    }
    if (placement === "top" && rect.top - GAP - cardH >= VIEWPORT_MARGIN) {
      const top = rect.top - GAP - cardH;
      const left = clampLeft(targetCenterX - cardW / 2);
      const arrowOffset = clamp(targetCenterX - left, 28, cardW - 28);
      return { left, top, placement: "top", arrowOffset };
    }
  }

  // Fallback for large full-height panels (e.g. spreadsheet grid on <1280px): dock cleanly inside bottom-right
  return {
    top: clampTop(rect.top + rect.height - cardH - 20),
    left: clampLeft(rect.left + rect.width - cardW - 20),
    placement: "inset",
    arrowOffset: null,
  };
}

export function StudioTour({
  isOpen,
  isLoading = false,
  stepIndex,
  canResetSample = false,
  onChangeStep,
  onClose,
  onFinishAndReset,
}: StudioTourProps) {
  const step = STUDIO_TOUR_STEPS[stepIndex] ?? STUDIO_TOUR_STEPS[0]!;
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [isPreparingTarget, setIsPreparingTarget] = useState(false);
  const [cardHeight, setCardHeight] = useState<number>(DEFAULT_CARD_HEIGHT);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const prevStepRef = useRef<number>(stepIndex);
  const direction = stepIndex >= prevStepRef.current ? 1 : -1;

  useEffect(() => {
    prevStepRef.current = stepIndex;
  }, [stepIndex]);

  // Measure actual rendered card height so positioning never clips or drifts
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el || !isOpen) return;
    const updateHeight = () => {
      const next = Math.round(el.getBoundingClientRect().height);
      if (next > 0) setCardHeight(next);
    };
    updateHeight();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen, stepIndex, canResetSample]);

  const measureTarget = useCallback((): boolean => {
    if (!isOpen || isLoading) return false;
    const el = document.querySelector<HTMLElement>(step.target);
    if (!el) {
      setRect(null);
      return false;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      setRect(null);
      return false;
    }
    const rawTop = r.top - SPOTLIGHT_PADDING;
    const rawLeft = r.left - SPOTLIGHT_PADDING;
    const clampedTop = Math.max(0, rawTop);
    const clampedLeft = Math.max(0, rawLeft);
    setRect({
      top: clampedTop,
      left: clampedLeft,
      width: Math.max(0, r.width + SPOTLIGHT_PADDING * 2 - (clampedLeft - rawLeft)),
      height: Math.max(0, r.height + SPOTLIGHT_PADDING * 2 - (clampedTop - rawTop)),
    });
    return true;
  }, [isOpen, isLoading, step.target]);

  useLayoutEffect(() => {
    if (!isOpen) {
      setRect(null);
      setIsPreparingTarget(false);
      return;
    }
    if (isLoading) {
      setRect(null);
      return;
    }

    const foundNow = measureTarget();
    // On small screens where a desktop-only target (like TopBar workbook pill) is intentionally hidden,
    // skip the fake preparing loader and show the centered fallback card immediately.
    const isIntentionallyHiddenTarget =
      !foundNow && step.mobileDescription !== undefined && window.innerWidth < 640;

    if (!foundNow && !isIntentionallyHiddenTarget) {
      setIsPreparingTarget(true);
    } else {
      setIsPreparingTarget(false);
    }

    const rafId = window.requestAnimationFrame(() => {
      if (measureTarget()) setIsPreparingTarget(false);
    });
    const earlyTimer = window.setTimeout(() => {
      if (measureTarget()) setIsPreparingTarget(false);
    }, 180);
    const settleTimer = window.setTimeout(() => {
      measureTarget();
      setIsPreparingTarget(false);
    }, 420);

    let scrollRaf: number | null = null;
    const handleReposition = () => {
      if (scrollRaf !== null) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = null;
        measureTarget();
      });
    };

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (scrollRaf !== null) window.cancelAnimationFrame(scrollRaf);
      window.clearTimeout(earlyTimer);
      window.clearTimeout(settleTimer);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [isOpen, isLoading, measureTarget, step.mobileDescription]);

  const isFirst = stepIndex === 0;
  const isLast = stepIndex >= STUDIO_TOUR_STEPS.length - 1;
  const showLoadingState = isLoading || (isPreparingTarget && rect === null);

  // Move focus into the tour card when opened
  useEffect(() => {
    if (isOpen && !showLoadingState) {
      cardRef.current?.focus();
    }
  }, [isOpen, showLoadingState]);

  const handlePrev = useCallback(() => {
    if (!isFirst && !showLoadingState) onChangeStep(stepIndex - 1);
  }, [isFirst, showLoadingState, onChangeStep, stepIndex]);

  const handleNext = useCallback(() => {
    if (showLoadingState) return;
    if (isLast) {
      onClose();
    } else {
      onChangeStep(stepIndex + 1);
    }
  }, [showLoadingState, isLast, onClose, onChangeStep, stepIndex]);

  // Keyboard navigation: Escape closes, ArrowLeft/ArrowRight step, Tab traps focus inside dialog
  // (Deliberately does NOT hijack Enter so focused buttons like Back / Start fresh work natively.)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
        return;
      }
      if (e.key === "Tab" && cardRef.current) {
        const focusables = Array.from(
          cardRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]):not([tabindex="-1"]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !cardRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !cardRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, handleNext, handlePrev]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (rect) {
        const insideSpotlight =
          e.clientX >= rect.left &&
          e.clientX <= rect.left + rect.width &&
          e.clientY >= rect.top &&
          e.clientY <= rect.top + rect.height;
        if (insideSpotlight) return;
      }
      onClose();
    },
    [rect, onClose],
  );

  const cardPos = computeCardPosition(rect, step.preferredPlacement, cardHeight);
  const displayDescription =
    rect === null && step.mobileDescription ? step.mobileDescription : step.description;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="studio-tour-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={
            showLoadingState
              ? "Preparing Excel Map Studio tour"
              : `Studio tour step ${stepIndex + 1} of ${STUDIO_TOUR_STEPS.length}: ${step.title}`
          }
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: TOUR_EASE }}
          className="fixed inset-0 z-50"
        >
          {/* Dimmed backdrop with smooth Framer Motion spotlight cutout */}
          {!showLoadingState && rect ? (
            <div onClick={handleBackdropClick} className="fixed inset-0">
              <motion.div
                initial={false}
                animate={{
                  top: rect.top,
                  left: rect.left,
                  width: rect.width,
                  height: rect.height,
                }}
                transition={{ duration: 0.32, ease: TOUR_EASE }}
                className="pointer-events-none fixed rounded-xl ring-2 ring-accent-500"
                style={{
                  boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.5)",
                }}
              />
            </div>
          ) : (
            <motion.div
              onClick={onClose}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1.5px]"
            />
          )}

          {/* Loading Card OR Floating Spotlight Card */}
          <AnimatePresence mode="wait">
            {showLoadingState ? (
              <motion.div
                key="tour-loading-card"
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -6 }}
                transition={{ duration: 0.22, ease: TOUR_EASE }}
                className="fixed top-1/2 left-1/2 z-50 flex w-[280px] max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-5 text-center shadow-2xl ring-1 ring-slate-900/10"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-50 text-accent-600 ring-1 ring-accent-200">
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Preparing Studio Tour…</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Loading workspace and sample spreadsheet
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-0.5 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  Cancel
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="tour-step-card"
                ref={cardRef}
                tabIndex={-1}
                initial={{ opacity: 0, scale: 0.96, top: cardPos.top, left: cardPos.left }}
                animate={{ opacity: 1, scale: 1, top: cardPos.top, left: cardPos.left }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.32, ease: TOUR_EASE }}
                style={{
                  width: CARD_WIDTH,
                  maxWidth: "calc(100vw - 2rem)",
                }}
                className="fixed z-50 rounded-xl border border-slate-200 bg-white p-4 shadow-2xl ring-1 ring-slate-900/10 focus:outline-none"
              >
                {/* Directional Pointer Caret */}
                {cardPos.arrowOffset !== null && cardPos.placement === "right" && (
                  <span
                    aria-hidden="true"
                    style={{ top: cardPos.arrowOffset - 6 }}
                    className="pointer-events-none absolute -left-[7px] h-3 w-3 rotate-45 border-b border-l border-slate-200 bg-white"
                  />
                )}
                {cardPos.arrowOffset !== null && cardPos.placement === "left" && (
                  <span
                    aria-hidden="true"
                    style={{ top: cardPos.arrowOffset - 6 }}
                    className="pointer-events-none absolute -right-[7px] h-3 w-3 rotate-45 border-t border-r border-slate-200 bg-white"
                  />
                )}
                {cardPos.arrowOffset !== null && cardPos.placement === "bottom" && (
                  <span
                    aria-hidden="true"
                    style={{ left: cardPos.arrowOffset - 6 }}
                    className="pointer-events-none absolute -top-[7px] h-3 w-3 rotate-45 border-t border-l border-slate-200 bg-white"
                  />
                )}
                {cardPos.arrowOffset !== null && cardPos.placement === "top" && (
                  <span
                    aria-hidden="true"
                    style={{ left: cardPos.arrowOffset - 6 }}
                    className="pointer-events-none absolute -bottom-[7px] h-3 w-3 rotate-45 border-r border-b border-slate-200 bg-white"
                  />
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent-700">
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Step {stepIndex + 1} of {STUDIO_TOUR_STEPS.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close tour"
                    className="rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Animated step text transition */}
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, x: direction * 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: direction * -12 }}
                    transition={{ duration: 0.2, ease: TOUR_EASE }}
                  >
                    <h3 className="mt-2 text-sm font-bold text-slate-900">{step.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {displayDescription}
                    </p>
                  </motion.div>
                </AnimatePresence>

                {/* Progress dots */}
                <div className="mt-3.5 flex items-center gap-1.5" aria-hidden="true">
                  {STUDIO_TOUR_STEPS.map((s, idx) => (
                    <motion.button
                      key={s.id}
                      type="button"
                      onClick={() => onChangeStep(idx)}
                      animate={{ width: idx === stepIndex ? 20 : 6 }}
                      transition={{ duration: 0.25, ease: TOUR_EASE }}
                      className={`h-1.5 rounded-full transition-colors ${
                        idx === stepIndex
                          ? "bg-accent-600"
                          : idx < stepIndex
                            ? "bg-accent-300"
                            : "bg-slate-200"
                      }`}
                      tabIndex={-1}
                    />
                  ))}
                </div>

                {/* Footer controls (single-row on all steps including Step 6) */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div>
                    {!isLast ? (
                      <button
                        type="button"
                        onClick={onClose}
                        className="rounded px-1 py-0.5 text-xs font-medium text-slate-500 transition hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                      >
                        Skip tour
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handlePrev}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Back</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!isFirst && !isLast && (
                      <button
                        type="button"
                        onClick={handlePrev}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Back</span>
                      </button>
                    )}
                    {isLast && canResetSample && onFinishAndReset ? (
                      <>
                        <button
                          type="button"
                          onClick={onClose}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                        >
                          <span>Keep sample</span>
                        </button>
                        <button
                          type="button"
                          onClick={onFinishAndReset}
                          className="inline-flex items-center gap-1 rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-1"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Start fresh</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-1 rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-1"
                      >
                        {isLast ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Finish</span>
                          </>
                        ) : (
                          <>
                            <span>Next</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
