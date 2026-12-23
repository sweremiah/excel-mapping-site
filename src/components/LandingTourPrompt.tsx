"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Compass, Loader2, X } from "lucide-react";

export const TOUR_SEEN_STORAGE_KEY = "excel-map-studio-tour-seen";
const TOUR_SESSION_DISMISSED_KEY = "excel-map-studio-tour-dismissed";

export function LandingTourPrompt() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = window.sessionStorage.getItem(TOUR_SESSION_DISMISSED_KEY) === "1";
    } catch {
      dismissed = false;
    }
    if (!dismissed) {
      setVisible(true);
    }
  }, []);

  const handleDismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(TOUR_SESSION_DISMISSED_KEY, "1");
    } catch {
      // Ignore storage access failures
    }
    setVisible(false);
  }, []);

  const handleStartTour = useCallback(() => {
    if (isNavigating) return;
    try {
      window.sessionStorage.setItem(TOUR_SESSION_DISMISSED_KEY, "1");
      window.localStorage.setItem(TOUR_SEEN_STORAGE_KEY, "1");
    } catch {
      // Ignore storage access failures
    }
    setIsNavigating(true);
    router.push("/studio?tour=1");
  }, [isNavigating, router]);

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          role="region"
          aria-label="Interactive Studio tour announcement"
          initial={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden border-b border-slate-800 bg-slate-950 text-slate-100"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                <Compass className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>New to Excel Map Studio?</span>
              </span>
              <span className="hidden text-slate-400 sm:inline">
                Walk through a sample invoice in 30 seconds.
              </span>
              <button
                type="button"
                disabled={isNavigating}
                onClick={handleStartTour}
                className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-wait disabled:opacity-75"
              >
                {isNavigating ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    <span>Opening Studio…</span>
                  </>
                ) : (
                  <>
                    <span>Take the tour</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              disabled={isNavigating}
              onClick={handleDismiss}
              aria-label="Dismiss tour banner"
              className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-40"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
