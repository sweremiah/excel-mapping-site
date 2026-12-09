export interface RuleColor {
  readonly name: string;
  readonly hex: string;
  readonly headerBg: string;
  readonly headerBorder: string;
  readonly dataBg: string;
  readonly dataBorder: string;
  readonly mutedHeaderBg: string;
  readonly mutedHeaderBorder: string;
  readonly mutedDataBg: string;
  readonly mutedDataBorder: string;
  readonly badgeBg: string;
  readonly badgeText: string;
  readonly dotClass: string;
}

export const RULE_COLORS: readonly RuleColor[] = [
  {
    name: "emerald",
    hex: "#059669",
    headerBg: "rgba(5, 150, 105, 0.22)",
    headerBorder: "#059669",
    dataBg: "rgba(5, 150, 105, 0.09)",
    dataBorder: "rgba(5, 150, 105, 0.45)",
    mutedHeaderBg: "rgba(5, 150, 105, 0.08)",
    mutedHeaderBorder: "rgba(5, 150, 105, 0.35)",
    mutedDataBg: "rgba(5, 150, 105, 0.03)",
    mutedDataBorder: "rgba(5, 150, 105, 0.16)",
    badgeBg: "#059669",
    badgeText: "#ffffff",
    dotClass: "bg-accent-600",
  },
  {
    name: "burnt-orange",
    hex: "#c2410c",
    headerBg: "rgba(194, 65, 12, 0.22)",
    headerBorder: "#c2410c",
    dataBg: "rgba(194, 65, 12, 0.08)",
    dataBorder: "rgba(194, 65, 12, 0.45)",
    mutedHeaderBg: "rgba(194, 65, 12, 0.08)",
    mutedHeaderBorder: "rgba(194, 65, 12, 0.35)",
    mutedDataBg: "rgba(194, 65, 12, 0.03)",
    mutedDataBorder: "rgba(194, 65, 12, 0.16)",
    badgeBg: "#c2410c",
    badgeText: "#ffffff",
    dotClass: "bg-orange-700",
  },
  {
    name: "amber",
    hex: "#d97706",
    headerBg: "rgba(217, 119, 6, 0.22)",
    headerBorder: "#d97706",
    dataBg: "rgba(217, 119, 6, 0.09)",
    dataBorder: "rgba(217, 119, 6, 0.45)",
    mutedHeaderBg: "rgba(217, 119, 6, 0.08)",
    mutedHeaderBorder: "rgba(217, 119, 6, 0.35)",
    mutedDataBg: "rgba(217, 119, 6, 0.03)",
    mutedDataBorder: "rgba(217, 119, 6, 0.16)",
    badgeBg: "#d97706",
    badgeText: "#ffffff",
    dotClass: "bg-amber-600",
  },
  {
    name: "rose",
    hex: "#e11d48",
    headerBg: "rgba(225, 29, 72, 0.20)",
    headerBorder: "#e11d48",
    dataBg: "rgba(225, 29, 72, 0.08)",
    dataBorder: "rgba(225, 29, 72, 0.45)",
    mutedHeaderBg: "rgba(225, 29, 72, 0.07)",
    mutedHeaderBorder: "rgba(225, 29, 72, 0.35)",
    mutedDataBg: "rgba(225, 29, 72, 0.03)",
    mutedDataBorder: "rgba(225, 29, 72, 0.16)",
    badgeBg: "#e11d48",
    badgeText: "#ffffff",
    dotClass: "bg-rose-600",
  },
  {
    name: "cyan",
    hex: "#0891b2",
    headerBg: "rgba(8, 145, 178, 0.22)",
    headerBorder: "#0891b2",
    dataBg: "rgba(8, 145, 178, 0.09)",
    dataBorder: "rgba(8, 145, 178, 0.45)",
    mutedHeaderBg: "rgba(8, 145, 178, 0.08)",
    mutedHeaderBorder: "rgba(8, 145, 178, 0.35)",
    mutedDataBg: "rgba(8, 145, 178, 0.03)",
    mutedDataBorder: "rgba(8, 145, 178, 0.16)",
    badgeBg: "#0891b2",
    badgeText: "#ffffff",
    dotClass: "bg-cyan-600",
  },
  {
    name: "violet",
    hex: "#7c3aed",
    headerBg: "rgba(124, 58, 237, 0.20)",
    headerBorder: "#7c3aed",
    dataBg: "rgba(124, 58, 237, 0.08)",
    dataBorder: "rgba(124, 58, 237, 0.45)",
    mutedHeaderBg: "rgba(124, 58, 237, 0.07)",
    mutedHeaderBorder: "rgba(124, 58, 237, 0.35)",
    mutedDataBg: "rgba(124, 58, 237, 0.03)",
    mutedDataBorder: "rgba(124, 58, 237, 0.16)",
    badgeBg: "#7c3aed",
    badgeText: "#ffffff",
    dotClass: "bg-violet-600",
  },
  {
    name: "indigo",
    hex: "#4f46e5",
    headerBg: "rgba(79, 70, 229, 0.20)",
    headerBorder: "#4f46e5",
    dataBg: "rgba(79, 70, 229, 0.08)",
    dataBorder: "rgba(79, 70, 229, 0.45)",
    mutedHeaderBg: "rgba(79, 70, 229, 0.07)",
    mutedHeaderBorder: "rgba(79, 70, 229, 0.35)",
    mutedDataBg: "rgba(79, 70, 229, 0.03)",
    mutedDataBorder: "rgba(79, 70, 229, 0.16)",
    badgeBg: "#4f46e5",
    badgeText: "#ffffff",
    dotClass: "bg-indigo-600",
  },
  {
    name: "teal",
    hex: "#0d9488",
    headerBg: "rgba(13, 148, 136, 0.22)",
    headerBorder: "#0d9488",
    dataBg: "rgba(13, 148, 136, 0.09)",
    dataBorder: "rgba(13, 148, 136, 0.45)",
    mutedHeaderBg: "rgba(13, 148, 136, 0.08)",
    mutedHeaderBorder: "rgba(13, 148, 136, 0.35)",
    mutedDataBg: "rgba(13, 148, 136, 0.03)",
    mutedDataBorder: "rgba(13, 148, 136, 0.16)",
    badgeBg: "#0d9488",
    badgeText: "#ffffff",
    dotClass: "bg-teal-600",
  },
];

export function getRuleColor(index: number): RuleColor {
  return RULE_COLORS[index % RULE_COLORS.length]!;
}
