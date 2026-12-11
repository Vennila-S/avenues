/**
 * Shared warm theme palette for charts, % badges and list-in-box UIs
 * (matches Super Admin / Student / Coverage matrix reference).
 */
export const AVENUES_CHART = {
  eligible: "#D4B896",
  eligibleSoft: "rgba(212, 184, 150, 0.55)",
  reached: "#B35D2D",
  reachedStrong: "#8C4A24",
  amber: "#E57A1F",
  gold: "#C9A227",
  goldSoft: "#E8C96A",
  muted: "#8C7B6B",
  positive: "#2F9E76",
  grid: "#e7e1d7",
  axis: "#6B5E54",
  tooltipBorder: "rgba(179, 93, 45, 0.35)",
  /** Ordered series for pie/bar multi-series charts */
  series: ["#B35D2D", "#E57A1F", "#C9A227", "#8C7B6B", "#D4B896", "#2F9E76", "#5B7C99", "#9B6B9E"],
} as const;

export function chartSeriesColor(index: number) {
  return AVENUES_CHART.series[index % AVENUES_CHART.series.length];
}

/** Terracotta heat for reach % cells (Coverage matrix — same brand tones as tabs). */
export function pctHeatClass(rate: number) {
  if (rate >= 75) return "avenues-pct-badge avenues-pct-badge-high";
  if (rate >= 50) return "avenues-pct-badge avenues-pct-badge-mid";
  if (rate >= 25) return "avenues-pct-badge avenues-pct-badge-low";
  if (rate > 0) return "avenues-pct-badge avenues-pct-badge-warn";
  return "avenues-pct-badge avenues-pct-badge-empty";
}

/** Reach bars stay in the warm brand family (never teal/green). */
export function reachBarFill(rate: number) {
  if (rate >= 75) return AVENUES_CHART.reached;
  if (rate >= 50) return AVENUES_CHART.amber;
  if (rate >= 25) return AVENUES_CHART.gold;
  if (rate > 0) return AVENUES_CHART.reachedStrong;
  return "rgba(140, 123, 107, 0.35)";
}
