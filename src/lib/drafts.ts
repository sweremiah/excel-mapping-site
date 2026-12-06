import { validateConfig, type MappingConfig } from "excel-mapping";

const AUTOSAVE_KEY = "excel-map-studio:autosave:v1";
const DRAFTS_KEY = "excel-map-studio:drafts:v1";

export interface SavedDraft {
  readonly id: string;
  readonly name: string;
  readonly updatedAt: string;
  readonly config: MappingConfig;
}

export function loadAutosaveConfig(): MappingConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const check = validateConfig(parsed);
    return check.ok ? check.value : null;
  } catch {
    return null;
  }
}

export function saveAutosaveConfig(config: MappingConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAutosaveConfig(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AUTOSAVE_KEY);
  } catch {
    // Ignore
  }
}

export function listNamedDrafts(): SavedDraft[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedDraft =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as SavedDraft).id === "string" &&
        typeof (item as SavedDraft).name === "string" &&
        typeof (item as SavedDraft).updatedAt === "string" &&
        validateConfig((item as SavedDraft).config).ok,
    );
  } catch {
    return [];
  }
}

export function saveNamedDraft(name: string, config: MappingConfig): SavedDraft[] {
  const existing = listNamedDrafts();
  const trimmed = name.trim() || "Untitled Mapping";
  const now = new Date().toISOString();
  const matchIdx = existing.findIndex((d) => d.name.toLowerCase() === trimmed.toLowerCase());

  const nextDraft: SavedDraft = {
    id: matchIdx >= 0 ? existing[matchIdx]!.id : `draft_${Date.now()}`,
    name: trimmed,
    updatedAt: now,
    config,
  };

  const nextList =
    matchIdx >= 0
      ? existing.map((d, i) => (i === matchIdx ? nextDraft : d))
      : [nextDraft, ...existing];

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore storage quota errors
    }
  }
  return nextList;
}

export function deleteNamedDraft(id: string): SavedDraft[] {
  const nextList = listNamedDrafts().filter((d) => d.id !== id);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore
    }
  }
  return nextList;
}
