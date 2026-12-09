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
import { cohortLabel, journeyIndex, pct } from "@/lib/counsellor";
import {
  downloadMultiSheetExcel,
  downloadTableCsv,
  downloadTablePdf,
  type ExportColumn,
} from "@/lib/reportExports";
import { filtersSummary, type ReportGeoFilters } from "@/lib/counsellorReportExports";

const GROUP_BY = [
  { key: "institution", label: "Institution" },
  { key: "cluster", label: "Cluster / block" },
  { key: "cohort", label: "Class band" },
  { key: "grade", label: "Class / year" },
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
  if (groupBy === "cluster") return student.block || "Unassigned cluster";
  if (groupBy === "cohort") return cohortLabel(student.cohort) || "Unassigned cohort";
  return student.grade || "Class not recorded";
}

function shortLabel(name: string, max = 18) {
  if (!name) return "—";
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

function heatTone(rate: number) {
  if (rate >= 75) return "bg-emerald-500/85 text-white";
  if (rate >= 50) return "bg-sky-500/80 text-white";
  if (rate >= 25) return "bg-amber-400/85 text-amber-950";
  if (rate > 0) return "bg-rose-400/75 text-white";
  return "bg-secondary text-muted-foreground";
}

function barFill(rate: number) {
  if (rate >= 75) return "#059669";
  if (rate >= 50) return "#0284c7";
  if (rate >= 25) return "#d97706";
  return "#e11d48";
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
      eyebrow="Annexure F · coverage"
      title="Student coverage"
      description="Registration is not the same as meaningful engagement. Scope is set at the top of this page — reached means assessment completed or further guidance progress."
      action={<Chip tone="info">{summary.eligible} in view</Chip>}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              key: "eligible",
              label: (
                <span className="inline-flex items-center gap-1">
                  Eligible <InfoDot text="Students in your assigned cohorts and institutions." />
                </span>
              ),
              value: summary.eligible,
              className: "",
            },
            {
              key: "registered",
              label: (
                <span className="inline-flex items-center gap-1">
                  Registered <InfoDot text="Students with a platform registration and unique student reference." />
                </span>
              ),
              value: summary.registered,
              className: "",
            },
            {
              key: "reached",
              label: (
                <span className="inline-flex items-center gap-1">
                  Reached <InfoDot text="Assessment completed or further counselling steps recorded." />
                </span>
              ),
              value: summary.reached,
              className: "text-emerald-700",
            },
            {
              key: "notReached",
              label: (
                <span className="inline-flex items-center gap-1">
                  Not yet reached <InfoDot text="Registered but no meaningful engagement recorded yet." />
                </span>
              ),
              value: summary.notReached,
              className: "text-amber-700",
            },
          ].map((item) => (
            <div key={item.key} className="rounded-lg border border-border/70 bg-card px-3 py-2.5">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{item.label}</p>
              <p className={`mt-1 font-heading text-[22px] font-semibold tabular-nums ${item.className}`}>{item.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Coverage matrix
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Group rows and the chart by {groupLabel.toLowerCase()}. Reach % cells are colour-coded.
            </p>
          </div>
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-border/80 bg-secondary/40 p-1">
            {GROUP_BY.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setGroupBy(option.key)}
                aria-pressed={groupBy === option.key}
                className={
                  groupBy === option.key
                    ? "rounded-lg bg-card px-2.5 py-1 text-[11.5px] font-medium text-foreground shadow-[var(--surface-shadow-sm)]"
                    : "rounded-lg px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground hover:text-foreground"
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]">
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="min-w-full border-collapse text-left text-[11.5px]">
              <thead className="bg-secondary/50 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5">{groupLabel}</th>
                  <th className="px-3 py-2.5 text-right">Eligible</th>
                  <th className="px-3 py-2.5 text-right">Registered</th>
                  <th className="px-3 py-2.5 text-right">Reached</th>
                  <th className="px-3 py-2.5 text-right">Not reached</th>
                  <th className="px-3 py-2.5 text-right">Reach %</th>
                </tr>
              </thead>
              <tbody>
                {matrix.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">
                      No students match the current scope filters.
                    </td>
                  </tr>
                )}
                {matrix.map((row) => (
                  <tr key={row.name} className="border-t border-border/70">
                    <td className="max-w-[220px] truncate px-3 py-2 font-medium" title={row.name}>
                      {row.name}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.eligible}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{row.registered}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-emerald-700">{row.reached}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-amber-700">{row.notReached}</td>
                    <td className="px-3 py-2 text-right">
                      <span
                        className={`inline-flex min-w-[3.25rem] justify-center rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums ${heatTone(row.reachRate)}`}
                      >
                        {row.reachRate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-lg border border-border bg-card px-3 py-3">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Reach matrix chart
              </p>
              <p className="text-[10.5px] tabular-nums text-muted-foreground">
                {summary.reachRate}% overall · top {Math.min(12, chartData.length)}
              </p>
            </div>
            <div className="h-[280px] w-full">
              {chartData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-[11.5px] text-muted-foreground">
                  No chart data for the current scope.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e1d7" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={48} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(value: number, name: string) => [value, name]}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ""}
                      contentStyle={{ fontSize: 11 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="Eligible" fill="#C9B9A6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="Reached" radius={[3, 3, 0, 0]}>
                      {chartData.map((entry) => (
                        <Cell key={entry.fullName} fill={barFill(entry.reachRate)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">
              {summary.notReached > 0
                ? `${summary.notReached} registered student(s) still need a first meaningful contact.`
                : summary.registered > 0
                  ? "Every registered student in view has had a meaningful contact."
                  : "Adjust the overview scope filters above to explore coverage."}
            </p>
          </div>
        </div>
      </div>
    </Panel>
  );
}
