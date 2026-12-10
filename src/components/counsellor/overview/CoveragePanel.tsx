"use client";

import { useMemo, useState } from "react";
import { Info } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Panel, Chip } from "@/components/counsellor/ui";
import { journeyIndex, pct } from "@/lib/counsellor";
import {
  downloadMultiSheetExcel,
  downloadTableCsv,
  downloadTablePdf,
  type ExportColumn,
} from "@/lib/reportExports";
import { filtersSummary, type ReportGeoFilters } from "@/lib/counsellorReportExports";

const GROUP_BY = [
  { key: "institution", label: "Institution" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "grade", label: "Class" },
] as const;

const MATRIX_COLUMNS: ExportColumn[] = [
  { key: "name", label: "Group" },
  { key: "eligible", label: "Eligible" },
  { key: "registered", label: "Registered" },
  { key: "reached", label: "Reached" },
  { key: "notReached", label: "Not yet reached" },
  { key: "reachRate", label: "Reach %" },
];

const SUMMARY_COLUMNS: ExportColumn[] = [
  { key: "metric", label: "Metric" },
  { key: "value", label: "Value" },
];

type GroupByKey = (typeof GROUP_BY)[number]["key"];

function InfoDot({ text }: { text: string }) {
  return (
    <span title={text} className="inline-flex cursor-help text-muted-foreground">
      <Info className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">{text}</span>
    </span>
  );
}

function isReached(student: any) {
  return (
    ["completed", "reviewed"].includes(student.assessment_status) ||
    journeyIndex(student.journey_stage) >= 3
  );
}

function isRegistered(student: any) {
  return Boolean(student.student_ref && student.email);
}

function groupKeyFor(student: any, groupBy: GroupByKey) {
  if (groupBy === "institution") return student.school || "Institution not recorded";
  if (groupBy === "district") return student.district || "District not recorded";
  if (groupBy === "block") return student.block || "Block not recorded";
  return student.grade || "Class not recorded";
}

function shortLabel(name: string, max = 18) {
  if (!name) return "—";
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

/** Brand chart tokens from globals.css (--chart-1…5 + muted). */
const CHART = {
  eligible: "hsl(var(--chart-3) / 0.55)",
  reached: "hsl(var(--chart-1))",
  grid: "hsl(var(--border))",
  axis: "hsl(var(--muted-foreground))",
  high: "hsl(var(--chart-4))",
  mid: "hsl(var(--chart-5))",
  low: "hsl(var(--chart-3))",
  critical: "hsl(var(--destructive))",
} as const;

function heatTone(rate: number) {
  if (rate >= 75) return "bg-[hsl(var(--chart-4))] text-white";
  if (rate >= 50) return "bg-[hsl(var(--chart-5))] text-white";
  if (rate >= 25) return "bg-[hsl(var(--chart-3))] text-amber-950";
  if (rate > 0) return "bg-[hsl(var(--chart-1))] text-white";
  return "bg-secondary text-muted-foreground";
}

function reachBarFill(rate: number) {
  if (rate >= 75) return CHART.high;
  if (rate >= 50) return CHART.mid;
  if (rate >= 25) return CHART.low;
  if (rate > 0) return CHART.reached;
  return "hsl(var(--muted-foreground) / 0.35)";
}

function buildCoverageMatrix(caseload: any[], groupBy: GroupByKey) {
  const buckets = caseload.reduce((acc: Record<string, any>, student) => {
    const name = groupKeyFor(student, groupBy);
    const row = acc[name] || { name, eligible: 0, registered: 0, reached: 0, notReached: 0, reachRate: 0 };
    row.eligible += 1;
    if (isRegistered(student)) row.registered += 1;
    if (isReached(student)) row.reached += 1;
    acc[name] = row;
    return acc;
  }, {});

  return Object.values(buckets)
    .map((row: any) => {
      const notReached = Math.max(0, row.registered - row.reached);
      const reachRate = pct(row.reached, Math.max(row.registered || row.eligible, 1));
      return {
        ...row,
        notReached,
        reachRate,
        chartLabel: shortLabel(row.name, 14),
      };
    })
    .sort((a, b) => b.eligible - a.eligible || a.name.localeCompare(b.name));
}

function coverageSummary(caseload: any[]) {
  const eligible = caseload.length;
  const registered = caseload.filter(isRegistered).length;
  const reached = caseload.filter(isReached).length;
  const notReached = Math.max(0, registered - reached);
  return {
    eligible,
    registered,
    reached,
    notReached,
    reachRate: pct(reached, Math.max(registered, 1)),
  };
}

/** Shared top-level export for overview + coverage (uses page scope filters). */
export function exportCoveragePack({
  caseload,
  filters = {},
  groupBy = "institution",
  format,
  kpis,
}: {
  caseload: any[];
  filters?: ReportGeoFilters;
  groupBy?: GroupByKey;
  format: "pdf" | "excel" | "csv";
  kpis?: Record<string, unknown>;
}) {
  const summary = coverageSummary(caseload);
  const matrix = buildCoverageMatrix(caseload, groupBy);
  const groupLabel = GROUP_BY.find((g) => g.key === groupBy)?.label || "Group";

  if (matrix.length === 0 && summary.eligible === 0) {
    throw new Error("Nothing to export for the current scope.");
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const base = `counsellor-coverage-${stamp}`;
  const meta: Array<[string, string]> = [
    ["Generated", new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })],
    ["Scope", "Counsellor assigned caseload"],
    ["Applied filters", filtersSummary(filters)],
    ["Matrix grouped by", groupLabel],
    ["Eligible", String(summary.eligible)],
    ["Registered", String(summary.registered)],
    ["Reached", String(summary.reached)],
    ["Not yet reached", String(summary.notReached)],
    ["Reach rate", `${summary.reachRate}%`],
  ];

  const matrixCols = MATRIX_COLUMNS.map((col) => (col.key === "name" ? { ...col, label: groupLabel } : col));
  const matrixRows = matrix.map((row) => ({
    name: row.name,
    eligible: row.eligible,
    registered: row.registered,
    reached: row.reached,
    notReached: row.notReached,
    reachRate: `${row.reachRate}%`,
  }));

  const summaryRows = [
    { metric: "Eligible students", value: summary.eligible },
    { metric: "Registered students", value: summary.registered },
    { metric: "Reached students", value: summary.reached },
    { metric: "Not yet reached", value: summary.notReached },
    { metric: "Reach rate", value: `${summary.reachRate}%` },
    ...(kpis
      ? [
          { metric: "Assessment completion %", value: kpis.assessmentCompletionPct ?? 0 },
          { metric: "Pending review", value: kpis.assessmentPendingReview ?? 0 },
          { metric: "Counselling queue", value: kpis.counsellingQueue ?? kpis.openReferrals ?? 0 },
          { metric: "Follow-ups overdue", value: kpis.followUpsOverdue ?? 0 },
          {
            metric: "Group sessions (completed / planned)",
            value: `${kpis.groupsCompleted ?? 0} / ${kpis.groupsPlanned ?? 0}`,
          },
        ]
      : []),
  ];

  if (format === "csv") {
    downloadTableCsv(base, matrixCols, matrixRows, meta);
  } else if (format === "excel") {
    downloadMultiSheetExcel(base, [
      { sheetName: "Summary", columns: SUMMARY_COLUMNS, rows: summaryRows, meta },
      { sheetName: "Coverage matrix", columns: matrixCols, rows: matrixRows },
      {
        sheetName: "Chart data",
        columns: [
          { key: "name", label: groupLabel },
          { key: "Eligible", label: "Eligible" },
          { key: "Registered", label: "Registered" },
          { key: "Reached", label: "Reached" },
          { key: "Not reached", label: "Not yet reached" },
          { key: "reachRate", label: "Reach %" },
        ],
        rows: matrix.slice(0, 12).map((row) => ({
          name: row.name,
          Eligible: row.eligible,
          Registered: row.registered,
          Reached: row.reached,
          "Not reached": row.notReached,
          reachRate: row.reachRate,
        })),
      },
    ]);
  } else {
    downloadTablePdf(
      base,
      "Student coverage matrix",
      "Annexure F · coverage metrics and group matrix for the counsellor caseload.",
      matrixCols,
      matrixRows,
      meta,
    );
  }

  return { filename: `${base}.${format === "excel" ? "xls" : format}`, count: matrixRows.length };
}

export function CoveragePanel({
  caseload = [],
}: {
  caseload?: any[];
}) {
  const [groupBy, setGroupBy] = useState<GroupByKey>("institution");

  const summary = useMemo(() => coverageSummary(caseload), [caseload]);
  const matrix = useMemo(() => buildCoverageMatrix(caseload, groupBy), [caseload, groupBy]);
  const groupLabel = GROUP_BY.find((g) => g.key === groupBy)?.label || "Group";

  const chartData = useMemo(
    () =>
      matrix.slice(0, 12).map((row) => ({
        name: row.chartLabel,
        fullName: row.name,
        Eligible: row.eligible,
        Registered: row.registered,
        Reached: row.reached,
        "Not reached": row.notReached,
        reachRate: row.reachRate,
      })),
    [matrix],
  );

  return (
    <Panel
      dense
      title="Coverage matrix"
      description={`Reached = assessment done or guidance underway · ${summary.reachRate}% overall`}
      action={<Chip tone="info">{summary.eligible} · {summary.reached} reached · {summary.notReached} pending</Chip>}
      bodyClassName="space-y-2.5 px-3 py-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10.5px] text-muted-foreground">Group by {groupLabel.toLowerCase()}</p>
        <div className="inline-flex flex-wrap gap-1 rounded-full border border-primary/15 bg-primary/[0.07] p-1">
          {GROUP_BY.map((option) => {
            const active = groupBy === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => setGroupBy(option.key)}
                aria-pressed={active}
                className={
                  active
                    ? "rounded-full px-3 py-1 text-[11px] font-semibold text-primary-foreground bg-primary shadow-[var(--surface-shadow-sm)]"
                    : "rounded-full px-3 py-1 text-[11px] font-medium text-foreground/80 hover:bg-card/70 hover:text-foreground"
                }
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-2.5 xl:grid-cols-[1.15fr_1fr]">
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="min-w-full border-collapse text-left text-[11px]">
            <thead className="bg-secondary/50 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <tr>
                <th className="px-2.5 py-1.5">{groupLabel}</th>
                <th className="px-2.5 py-1.5 text-right" title="Eligible">
                  Elig <InfoDot text="Students in your assigned cohorts and institutions." />
                </th>
                <th className="px-2.5 py-1.5 text-right" title="Registered">
                  Reg <InfoDot text="Platform registration with a student reference." />
                </th>
                <th className="px-2.5 py-1.5 text-right" title="Reached">
                  Reach <InfoDot text="Assessment completed or further counselling steps recorded." />
                </th>
                <th className="px-2.5 py-1.5 text-right" title="Not reached">
                  Gap
                </th>
                <th className="px-2.5 py-1.5 text-right">%</th>
              </tr>
            </thead>
            <tbody>
              {matrix.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-2.5 py-6 text-center text-muted-foreground">
                    No students match the current filters.
                  </td>
                </tr>
              )}
              {matrix.map((row) => (
                <tr key={row.name} className="border-t border-border/70">
                  <td className="max-w-[200px] truncate px-2.5 py-1.5 font-medium" title={row.name}>
                    {row.name}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">{row.eligible}</td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">{row.registered}</td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums text-[hsl(var(--chart-4))]">{row.reached}</td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums text-[hsl(var(--chart-1))]">{row.notReached}</td>
                  <td className="px-2.5 py-1.5 text-right">
                    <span
                      className={`inline-flex min-w-[2.75rem] justify-center rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums ${heatTone(row.reachRate)}`}
                    >
                      {row.reachRate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-md border border-border bg-card px-2.5 py-2">
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Reach chart</p>
            <p className="text-[10px] tabular-nums text-muted-foreground">
              top {Math.min(12, chartData.length)}
            </p>
          </div>
          <div className="h-[220px] w-full">
            {chartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-[11px] text-muted-foreground">
                No chart data for the current scope.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART.grid} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 9, fill: CHART.axis }}
                    interval={0}
                    angle={-22}
                    textAnchor="end"
                    height={48}
                    stroke={CHART.grid}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: CHART.axis }} stroke={CHART.grid} />
                  <Tooltip
                    formatter={(value: number, name: string) => [value, name]}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ""}
                    contentStyle={{
                      fontSize: 11,
                      borderRadius: 8,
                      border: `1px solid ${CHART.grid}`,
                      background: "hsl(var(--card))",
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 10, color: CHART.axis }}
                    formatter={(value) => <span className="text-muted-foreground">{value}</span>}
                  />
                  <Bar dataKey="Eligible" fill={CHART.eligible} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Reached" fill={CHART.reached} radius={[3, 3, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.fullName} fill={reachBarFill(entry.reachRate)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}
