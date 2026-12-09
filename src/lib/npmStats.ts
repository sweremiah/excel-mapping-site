import { EXTERNAL_LINKS } from "./links";

export interface NpmDownloadStats {
  readonly downloads: number;
  readonly periodLabel: string;
}

/**
 * Fetches monthly npm download counts for @jeremiahmanalang/excel-mapping.
 * Cached server-side for 1 hour; returns null gracefully if unreachable.
 */
export async function getNpmDownloadStats(): Promise<NpmDownloadStats | null> {
  const pkg = encodeURIComponent(EXTERNAL_LINKS.npmPackageName);
  const url = `https://api.npmjs.org/downloads/point/last-month/${pkg}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 3600 },
      headers: { Accept: "application/json" },
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as { downloads?: unknown };
    if (typeof data.downloads !== "number" || !Number.isFinite(data.downloads)) {
      return null;
    }

    return {
      downloads: data.downloads,
      periodLabel: "last 30 days",
    };
  } catch {
    return null;
  }
}

export function formatDownloadCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return count.toLocaleString("en-US");
}
