"use client";

import React, { useState } from "react";
import type { MappingConfig } from "excel-mapping";
import { BookmarkPlus, FolderOpen, Trash2, X } from "lucide-react";
import type { SavedDraft } from "@/lib/drafts";
import { Modal } from "./Modal";

interface DraftsModalProps {
  readonly isOpen: boolean;
  readonly drafts: readonly SavedDraft[];
  readonly isCurrentConfigValid: boolean;
  readonly onClose: () => void;
  readonly onSaveDraft: (name: string) => void;
  readonly onLoadDraft: (config: MappingConfig) => void;
  readonly onDeleteDraft: (id: string) => void;
}

export function DraftsModal({
  isOpen,
  drafts,
  isCurrentConfigValid,
  onClose,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
}: DraftsModalProps) {
  const [draftName, setDraftName] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCurrentConfigValid) return;
    onSaveDraft(draftName.trim() || "Untitled Mapping");
    setDraftName("");
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} labelledBy="drafts-modal-title" maxWidthClass="max-w-lg">
      <div className="rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div>
            <h3 id="drafts-modal-title" className="text-sm font-bold text-slate-900">
              Local Drafts
            </h3>
            <p className="text-xs text-slate-500">
              Saved in your browser&apos;s <code className="font-mono">localStorage</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <form onSubmit={handleSave} className="flex gap-2">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Save current config as..."
              className="flex-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!isCurrentConfigValid}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save Draft
            </button>
          </form>

          {!isCurrentConfigValid && (
            <p className="text-[11px] text-amber-700">
              Fix validation errors before saving a named draft.
            </p>
          )}

          <div className="max-h-64 space-y-1.5 overflow-y-auto">
            {drafts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                No saved drafts yet.
              </div>
            ) : (
              drafts.map((draft) => (
                <div
                  key={draft.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-800">
                      {draft.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {draft.config.mappings.length} rule(s) •{" "}
                      {new Date(draft.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadDraft(draft.config);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <FolderOpen className="h-3 w-3" />
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(draft.id)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete draft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
