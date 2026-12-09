"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, FileSpreadsheet, MessageSquare, Send, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export function SuggestionsBoard() {
  const [configured, setConfigured] = useState<boolean>(true);
  const [checkingConfig, setCheckingConfig] = useState<boolean>(true);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionError, setDescriptionError] = useState<string | null>(null);
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/suggestions", { cache: "no-store" })
      .then((res) => res.json() as Promise<{ configured?: boolean }>)
      .then((data) => {
        if (active) {
          setConfigured(data.configured !== false);
        }
      })
      .catch(() => {
        // Keep form interactive; POST will surface any connectivity error
      })
      .finally(() => {
        if (active) setCheckingConfig(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      toast.info("Connect Supabase in .env.local to enable feedback submissions.");
      return;
    }

    const trimmedDescription = description.trim();
    if (trimmedDescription.length < 5) {
      setDescriptionError("Please share at least 5 characters so we have enough context.");
      return;
    }
    setDescriptionError(null);

    setSubmitting(true);
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          description: trimmedDescription,
          website,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Could not send feedback.");
      }

      setName("");
      setDescription("");
      setSubmitted(true);
      toast.success("Thanks for sharing your thoughts!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left: Prompt */}
        <div className="lg:col-span-5">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-50 text-accent-700 ring-1 ring-accent-200">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </div>

          <h2 className="mt-4 text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            What are your thoughts?
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Have feedback on Excel Map Studio, an edge-case spreadsheet layout, or an idea for{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-slate-800 ring-1 ring-slate-200">
              excel-mapping
            </code>
            ? Fill in a quick note—I read every submission.
          </p>

          <div className="mt-6 flex items-center gap-1.5 border-t border-slate-200 pt-4 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-accent-600" aria-hidden="true" />
            <span>Spreadsheets still never leave your browser—only this message is sent.</span>
          </div>
        </div>

        {/* Right: Restrained 2-Row Spreadsheet Form */}
        <div className="lg:col-span-7">
          {submitted ? (
            <div
              role="status"
              aria-live="polite"
              className="overflow-hidden rounded-xl border border-accent-200 bg-white shadow-2xs"
            >
              <div className="flex items-center justify-between border-b border-accent-200 bg-accent-50 px-4 py-2 font-mono text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
                  feedback.xlsx
                </span>
                <span className="font-semibold text-accent-700">Saved</span>
              </div>
              <div className="flex flex-col items-start p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                  <CheckCircle2 className="h-4.5 w-4.5 text-accent-600" aria-hidden="true" />
                  <span>Row appended — thanks for your feedback</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Your message has been logged privately for review. Appreciate you taking the time
                  to share your thoughts.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-accent-300 hover:bg-accent-50 hover:text-accent-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                >
                  Send another note
                </button>
              </div>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={handleSubmit}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
            >
              {/* Honeypot field hidden from human users */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="feedback-website">Website</label>
                <input
                  id="feedback-website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              {/* Minimal sheet title bar */}
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
                  <span className="font-mono text-[11px] font-medium text-slate-700">
                    feedback.xlsx
                  </span>
                </div>
                <span className="text-xs text-slate-600">No account required</span>
              </div>

              {/* A / B column header strip */}
              <div
                aria-hidden="true"
                className="grid grid-cols-[24px_96px_1fr] border-b border-slate-200 bg-slate-100/80 text-center font-mono text-[11px] font-semibold text-slate-600 select-none sm:grid-cols-[28px_144px_1fr]"
              >
                <div className="border-r border-slate-200 py-1" />
                <div className="border-r border-slate-200 py-1">A</div>
                <div className="py-1">B</div>
              </div>

              {/* Row 1: Name (optional) */}
              <div className="grid grid-cols-[24px_96px_1fr] border-b border-slate-200 sm:grid-cols-[28px_144px_1fr]">
                <div
                  aria-hidden="true"
                  className="flex items-center justify-center border-r border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-600 tabular-nums select-none"
                >
                  1
                </div>
                <label
                  htmlFor="feedback-name"
                  className="flex flex-col justify-center border-r border-slate-200 bg-slate-50/50 px-2.5 py-2.5 text-xs font-medium text-slate-800 sm:px-3"
                >
                  <span>Name</span>
                  <span className="text-[11px] font-normal text-slate-600">optional</span>
                </label>
                <div className="relative flex items-center bg-white transition-colors focus-within:z-10 focus-within:bg-accent-50/25 focus-within:ring-2 focus-within:ring-accent-500/60 focus-within:ring-inset">
                  <input
                    id="feedback-name"
                    type="text"
                    maxLength={100}
                    placeholder="Your name or handle"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-full w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Row 2: Thoughts (required) */}
              <div className="grid grid-cols-[24px_96px_1fr] border-b border-slate-200 sm:grid-cols-[28px_144px_1fr]">
                <div
                  aria-hidden="true"
                  className="flex items-start justify-center border-r border-slate-200 bg-slate-50 pt-3 font-mono text-[11px] text-slate-600 tabular-nums select-none"
                >
                  2
                </div>
                <label
                  htmlFor="feedback-description"
                  className="flex flex-col border-r border-slate-200 bg-slate-50/50 px-2.5 pt-2.5 pb-3 text-xs font-medium text-slate-800 sm:px-3"
                >
                  <span>Thoughts</span>
                  <span className="text-[11px] font-normal text-slate-600">required</span>
                </label>
                <div className="relative bg-white transition-colors focus-within:z-10 focus-within:bg-accent-50/25 focus-within:ring-2 focus-within:ring-accent-500/60 focus-within:ring-inset">
                  <textarea
                    id="feedback-description"
                    required
                    minLength={5}
                    maxLength={1000}
                    rows={4}
                    aria-invalid={descriptionError !== null}
                    aria-describedby={descriptionError ? "feedback-description-error" : undefined}
                    placeholder="Share what worked well, what felt clunky, or what you'd like to see next..."
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                      if (descriptionError && e.target.value.trim().length >= 5) {
                        setDescriptionError(null);
                      }
                    }}
                    className="block w-full resize-none bg-transparent px-3 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-500 focus:outline-none"
                  />
                  {descriptionError && (
                    <p
                      id="feedback-description-error"
                      role="alert"
                      className="border-t border-rose-100 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700"
                    >
                      {descriptionError}
                    </p>
                  )}
                </div>
              </div>

              {/* Bottom sheet tab + submit strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-3.5 py-2.5">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-medium text-slate-700 shadow-2xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-600" aria-hidden="true" />
                    Feedback
                  </span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {description.length} / 1000
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || (!configured && !checkingConfig)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-accent-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{submitting ? "Sending..." : "Send feedback"}</span>
                </button>
              </div>

              {!configured && !checkingConfig && (
                <div
                  role="status"
                  className="border-t border-amber-200 bg-amber-50 px-3.5 py-2 text-[11px] leading-relaxed text-amber-800"
                >
                  {process.env.NODE_ENV === "development" ? (
                    <>
                      Supabase is not connected yet. Add{" "}
                      <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                      <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> in{" "}
                      <code className="font-mono">.env.local</code> and run{" "}
                      <code className="font-mono">
                        supabase/migrations/001_create_suggestions.sql
                      </code>
                      .
                    </>
                  ) : (
                    "Feedback submissions are temporarily unavailable."
                  )}
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
