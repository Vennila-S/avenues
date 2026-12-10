"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Chip, EmptyRow, Panel } from "@/components/counsellor/ui";
import {
  buildStudentReportOverview,
  type NamedShare,
  type StudentReportOverviewModel,
} from "@/components/counsellor/overview/reportOverviewModel";
import { cn } from "@/lib/utils";

/** Same brand chart tokens as client dashboards (globals.css --chart-1…5). */
const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-5))",
  "hsl(var(--chart-2))",
  "hsl(var(--ember))",
  "hsl(var(--chart-1) / 0.75)",
  "hsl(var(--chart-4) / 0.75)",
  "hsl(var(--chart-3) / 0.8)",
  "hsl(var(--chart-5) / 0.8)",
  "hsl(var(--chart-2) / 0.7)",
  "hsl(var(--primary) / 0.65)",
];

type ChartCardProps = {
  title: string;
  subtitle: string;
  data: NamedShare[];
  mode?: "share" | "score";
  variant?: "pie" | "bar" | "hbar";
  emptyHint?: string;
  taxonomyCount: number;
};

function ChartCard({
  title,
  subtitle,
  data,
  mode = "share",
  variant = "bar",
  emptyHint,
  taxonomyCount,
}: ChartCardProps) {
  const chartData = data.map((row) => ({
    ...row,
    value: mode === "score" ? row.avgScore ?? row.pct : row.pct,
  }));
  const topped = chartData.filter((row) => (mode === "score" ? (row.avgScore ?? 0) > 0 : row.count > 0));
  const lead = topped[0] || chartData[0];
  const chartHeight = variant === "hbar" ? Math.max(220, Math.min(420, chartData.length * 18 + 48)) : 220;
  const legendMax = variant === "pie" ? 12 : 16;

  return (
    <div className="overflow-hidden rounded-xl border border-teal-200/70 bg-gradient-to-b from-white via-white to-teal-50/40 shadow-[0_10px_28px_-18px_rgba(15,118,110,0.55)] ring-1 ring-teal-900/5">
      <div className="flex items-start justify-between gap-2 border-b border-teal-100/80 bg-teal-50/50 px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-800/70">{title}</p>
          <p className="mt-0.5 text-[12px] font-medium text-slate-700">{subtitle}</p>
        </div>
        <div className="shrink-0 text-right">
          <span className="inline-flex rounded-md bg-teal-700 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white">
            {taxonomyCount} types
          </span>
          {lead ? (
            <p className="mt-1 max-w-[9.5rem] truncate text-[10px] text-teal-900/80">
              Lead · {lead.name}{" "}
              <span className="font-semibold tabular-nums">
                {mode === "score" ? `${lead.avgScore ?? lead.pct}%` : `${lead.pct}%`}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="px-2.5 pb-2 pt-2" style={{ height: chartHeight }}>
        {chartData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-[11px] text-muted-foreground">
            {emptyHint || "No data"}
          </div>
        ) : variant === "pie" ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData.filter((row) => row.value > 0)}
                dataKey="value"
                nameKey="name"
                innerRadius={48}
                outerRadius={78}
                paddingAngle={2}
              >
                {chartData
                  .filter((row) => row.value > 0)
                  .map((entry, index) => (
                    <Cell key={entry.key} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
              </Pie>
              <Tooltip
                formatter={(value: number, _name, item) => [
                  mode === "score"
                    ? `${value}% avg`
                    : `${value}% · ${item?.payload?.count || 0} student${item?.payload?.count === 1 ? "" : "s"}`,
                  item?.payload?.name || "",
                ]}
                contentStyle={{ fontSize: 11, borderRadius: 8 }}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout={variant === "hbar" ? "vertical" : "horizontal"}
              margin={{
                top: 6,
                right: 10,
                left: variant === "hbar" ? 4 : -8,
                bottom: variant === "hbar" ? 4 : 28,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d9ebe8" />
              {variant === "hbar" ? (
                <>
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={118}
                    tick={{ fontSize: 9 }}
                    interval={0}
                  />
                </>
              ) : (
                <>
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 9 }}
                    interval={0}
                    angle={-28}
                    textAnchor="end"
                    height={56}
                  />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                </>
              )}
              <Tooltip
                formatter={(value: number, _name, item) => [
                  mode === "score"
                    ? `${value}% avg score`
                    : `${value}% · ${item?.payload?.count || 0} student${item?.payload?.count === 1 ? "" : "s"}`,
                  item?.payload?.name || "",
                ]}
                contentStyle={{ fontSize: 11, borderRadius: 8 }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={variant === "hbar" ? 11 : 16}>
                {chartData.map((entry, index) => (
                  <Cell
                    key={entry.key}
                    fill={CHART_COLORS[index % CHART_COLORS.length]}
                    fillOpacity={entry.value > 0 ? 1 : 0.18}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {chartData.length > 0 && (
        <ul
          className={cn(
            "grid gap-x-3 gap-y-1 border-t border-teal-100/80 bg-white/70 px-3 py-2.5",
            chartData.length > 8 ? "max-h-40 overflow-y-auto sm:grid-cols-2" : "sm:grid-cols-2",
          )}
        >
          {chartData.slice(0, Math.max(legendMax, chartData.length)).map((row, index) => (
            <li key={row.key} className="flex min-w-0 items-center gap-1.5 text-[10.5px] text-slate-600">
              <span
                className="h-2 w-2 shrink-0 rounded-full ring-1 ring-black/5"
                style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate font-medium text-slate-700">{row.name}</span>
              {mode === "score" ? (
                <span className="shrink-0 tabular-nums text-slate-500">{row.avgScore ?? row.pct}% avg</span>
              ) : (
                <span className="shrink-0 tabular-nums text-slate-500">
                  {row.count} · {row.pct}%
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StudentReportOverviewPanel({
  caseload = [],
}: {
  caseload?: any[];
}) {
  const model: StudentReportOverviewModel = useMemo(
    () => buildStudentReportOverview(caseload),
    [caseload],
  );

  return (
    <Panel
      dense
      title="Student report overview"
      action={
        <Chip tone="info">
          {model.completedCount} of {model.totalInScope} completed · {model.completionPct}%
        </Chip>
      }
      bodyClassName="space-y-3 px-3 py-3"
    >
      {model.completedCount === 0 ? (
        <EmptyRow
          title="No completed assessments in this scope"
          description="Adjust filters or wait for students to finish the assessment. Charts appear once reports exist."
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <ChartCard
              title="Macro"
              subtitle="Student share across all 5 macro profiles"
              data={model.macro}
              variant="pie"
              taxonomyCount={model.macro.length}
            />
            <ChartCard
              title="Cluster"
              subtitle="Student share across all 21 career clusters"
              data={model.cluster}
              variant="hbar"
              taxonomyCount={model.cluster.length}
            />
            <ChartCard
              title="Stream"
              subtitle="Primary stream share · PCM · PCB · PCMB · Commerce · Arts"
              data={model.stream}
              variant="pie"
              taxonomyCount={model.stream.length}
            />
            <ChartCard
              title="Subject"
              subtitle="Average affinity across all 29 subjects"
              data={model.subject}
              mode="score"
              variant="hbar"
              taxonomyCount={model.subject.length}
            />
            <ChartCard
              title="Interest"
              subtitle="Top RIASEC interest share · all 6 types"
              data={model.interest}
              variant="bar"
              taxonomyCount={model.interest.length}
            />
            <ChartCard
              title="Personality"
              subtitle="16 personas / MBTI type share · all types"
              data={model.personality}
              variant="hbar"
              taxonomyCount={model.personality.length}
            />
            <ChartCard
              title="Learning style"
              subtitle="VARK preferred style share · all 4 types"
              data={model.learning}
              variant="pie"
              taxonomyCount={model.learning.length}
            />
            <ChartCard
              title="Motivation"
              subtitle="Top motivation driver share · all 8 types"
              data={model.motivation}
              variant="bar"
              taxonomyCount={model.motivation.length}
            />
            <ChartCard
              title="Aptitude"
              subtitle="DBDA average ability · all 8 types"
              data={model.aptitude}
              mode="score"
              variant="hbar"
              taxonomyCount={model.aptitude.length}
            />
          </div>
        </>
      )}
    </Panel>
  );
}

export { buildStudentReportOverview };
