/**
 * Shared KPI / metric card surface tones used across all role dashboards.
 * Stronger borders, tinted fills, and accent bars improve scanability vs flat white cards.
 */
export const KPI_CARD_TONES = {
  neutral: {
    card: "border-slate-400 bg-gradient-to-br from-slate-200 via-slate-100 to-slate-50 shadow-[var(--surface-shadow)]",
    icon: "border-slate-400 bg-slate-200 text-slate-800",
    bar: "bg-slate-600",
    label: "text-slate-800",
  },
  ember: {
    card: "border-orange-400 bg-gradient-to-br from-orange-200 via-orange-100 to-orange-50 shadow-[var(--surface-shadow)]",
    icon: "border-orange-400 bg-orange-200 text-orange-950",
    bar: "bg-primary",
    label: "text-orange-950",
  },
  positive: {
    card: "border-emerald-400 bg-gradient-to-br from-emerald-200 via-emerald-100 to-emerald-50 shadow-[var(--surface-shadow)]",
    icon: "border-emerald-400 bg-emerald-200 text-emerald-950",
    bar: "bg-emerald-600",
    label: "text-emerald-950",
  },
  caution: {
    card: "border-amber-400 bg-gradient-to-br from-amber-200 via-amber-100 to-amber-50 shadow-[var(--surface-shadow)]",
    icon: "border-amber-400 bg-amber-200 text-amber-950",
    bar: "bg-amber-500",
    label: "text-amber-950",
  },
  critical: {
    card: "border-rose-400 bg-gradient-to-br from-rose-200 via-rose-100 to-rose-50 shadow-[var(--surface-shadow)]",
    icon: "border-rose-400 bg-rose-200 text-rose-950",
    bar: "bg-rose-600",
    label: "text-rose-950",
  },
  info: {
    card: "border-sky-400 bg-gradient-to-br from-sky-200 via-sky-100 to-sky-50 shadow-[var(--surface-shadow)]",
    icon: "border-sky-400 bg-sky-200 text-sky-950",
    bar: "bg-sky-600",
    label: "text-sky-950",
  },
  violet: {
    card: "border-violet-400 bg-gradient-to-br from-violet-200 via-violet-100 to-violet-50 shadow-[var(--surface-shadow)]",
    icon: "border-violet-400 bg-violet-200 text-violet-950",
    bar: "bg-violet-600",
    label: "text-violet-950",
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
