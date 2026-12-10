/**
 * KPI / metric card tones (StatCard, KpiCard, KpiFigure, Metric, InsetTile).
 * Peach gradient fill + burnt-orange border (brand reference card).
 * Nested inset cards use white fill separately via .avenues-inset-card.
 */
const PEACH_CARD =
  "border-[#B35D2D]/55 bg-gradient-to-br from-[#FFE4C8] via-[#FFF1E1] to-[#FFF8F0] shadow-[var(--surface-shadow)]";
const PEACH_ICON = "border-[#B35D2D]/40 bg-[#FFD8B1] text-[#4A2410]";
const LABEL = "text-[#4A2410]";
const RUST_BAR = "bg-[#B35D2D]";

export const KPI_CARD_TONES = {
  neutral: {
    card: PEACH_CARD,
    icon: PEACH_ICON,
    bar: RUST_BAR,
    label: LABEL,
  },
  ember: {
    card: PEACH_CARD,
    icon: PEACH_ICON,
    bar: RUST_BAR,
    label: LABEL,
  },
  positive: {
    card: PEACH_CARD,
    icon: PEACH_ICON,
    bar: RUST_BAR,
    label: LABEL,
  },
  caution: {
    card: PEACH_CARD,
    icon: PEACH_ICON,
    bar: "bg-amber-600",
    label: LABEL,
  },
  critical: {
    card: PEACH_CARD,
    icon: PEACH_ICON,
    bar: "bg-rose-600",
    label: LABEL,
  },
  info: {
    card: PEACH_CARD,
    icon: PEACH_ICON,
    bar: RUST_BAR,
    label: LABEL,
  },
  violet: {
    card: PEACH_CARD,
    icon: PEACH_ICON,
    bar: RUST_BAR,
    label: LABEL,
  },
} as const;

/** Student StatCard aliases → semantic tones */
const ALIASES: Record<string, keyof typeof KPI_CARD_TONES> = {
  default: "ember",
  emerald: "positive",
  sky: "info",
  amber: "caution",
  rose: "critical",
};

export type KpiCardTone = keyof typeof KPI_CARD_TONES;

export function resolveKpiTone(tone?: string | null): (typeof KPI_CARD_TONES)[KpiCardTone] {
  if (!tone) return KPI_CARD_TONES.ember;
  const key = (ALIASES[tone] || tone) as KpiCardTone;
  return KPI_CARD_TONES[key] || KPI_CARD_TONES.ember;
}
