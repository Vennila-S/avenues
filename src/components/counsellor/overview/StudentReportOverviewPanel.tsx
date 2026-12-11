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

import { AVENUES_CHART } from "@/lib/avenuesChartTheme";

/** Warm theme series only — no green accents on this overview. */
const CHART_COLORS = ["#B35D2D", "#E57A1F", "#C9A227", "#8C7B6B", "#D4B896", "#9A5B3C", "#5B7C99", "#A67C52"];

type ChartCardProps = {
  title: string;
  subtitle: string;
  data: NamedShare[];
  mode?: "share" | "score";
  variant?: "pie" | "bar" | "hbar";
  emptyHint?: string;
  taxonomyCount: number;
};

function shortLabel(text: string, max = 16) {
  const value = String(text || "").trim();
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1)}…`;
}

function ChartCard({
  title,
  subtitle,
  data,
  mode = "share",
  variant = "bar",
  emptyHint,
  taxonomyCount,
}: ChartCardProps) {
  const chartData = data.map((row, index) => {
    const raw = mode === "score" ? row.avgScore ?? row.pct : row.pct;
    const value = Number(raw);
    return {
      id: row.key || `row-${index}`,
      label: row.name,
      tick: shortLabel(row.name, 10),
      count: row.count,
      pct: row.pct,
      avgScore: row.avgScore,
      value: Number.isFinite(value) ? value : 0,
    };
  });
  const topped = chartData.filter((row) => (mode === "score" ? row.value > 0 : row.count > 0));
  const lead = topped[0] || chartData[0];
  const chartHeight = 240;

  return (
    <div className="overflow-hidden rounded-xl border border-[#B35D2D]/65 bg-white shadow-[var(--surface-shadow-sm)]">
      <div className="flex items-start justify-between gap-2 border-b border-[#B35D2D]/25 bg-[#FFF1E1]/80 px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4A2410]/70">{title}</p>
          <p className="mt-0.5 text-[12px] font-medium text-[#4A2410]">{subtitle}</p>
        </div>
        <div className="shrink-0 text-right">
          <span className="inline-flex min-w-0 items-center justify-center rounded-md bg-[#B35D2D] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-white">
            {taxonomyCount} types
          </span>
          {lead ? (
            <p className="mt-1 max-w-[9.5rem] truncate text-[10px] text-[#4A2410]/80">
              Lead · {lead.label}{" "}
              <span className="font-semibold tabular-nums">
                {mode === "score" ? `${lead.avgScore ?? lead.pct}%` : `${lead.pct}%`}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="px-2.5 pb-2 pt-2">
        {chartData.length === 0 ? (
          <div className="flex h-[220px] items-center justify-center text-[11px] text-muted-foreground">
            {emptyHint || "No data"}
          </div>
        ) : variant === "hbar" ? (
          /* Native rows — Recharts layout="vertical" only paints 1–2 bars in this grid. */
          <ul
            className={cn(
              "space-y-1.5 pr-1",
              chartData.length > 10 ? "max-h-[320px] overflow-y-auto" : "",
            )}
          >
            {chartData.map((row, index) => {
              const widthPct = Math.max(0, Math.min(100, row.value));
              const metric =
                mode === "score"
                  ? `${row.avgScore ?? row.pct}% avg`
                  : `${row.count} · ${row.pct}%`;
              return (
                <li key={row.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2">
                  <span className="truncate text-[10.5px] font-medium text-[#4A2410]" title={row.label}>
                    {row.label}
                  </span>
                  <div
                    className="h-2.5 overflow-hidden rounded-sm bg-[#B35D2D]/12"
                    role="img"
                    aria-label={`${row.label}: ${metric}`}
                  >
                    <div
                      className="h-full rounded-sm transition-[width] duration-300"
                      style={{
                        width: `${widthPct}%`,
                        background: CHART_COLORS[index % CHART_COLORS.length],
                        opacity: widthPct > 0 ? 1 : 0.25,
                      }}
                    />
                  </div>
                  <span className="w-14 shrink-0 text-right text-[10px] tabular-nums text-[#4A2410]/85">
                    {mode === "score" ? `${row.value}%` : `${row.pct}%`}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : variant === "pie" ? (
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={mode === "score" ? chartData : chartData.filter((row) => row.value > 0)}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {(mode === "score" ? chartData : chartData.filter((row) => row.value > 0)).map((entry, index) => (
                    <Cell key={entry.id} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, _name, item) => [
                    mode === "score"
                      ? `${value}% avg`
                      : `${value}% · ${item?.payload?.count || 0} student${item?.payload?.count === 1 ? "" : "s"}`,
                    item?.payload?.label || "",
                  ]}
                  contentStyle={{ fontSize: 11, borderRadius: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div style={{ width: "100%", height: chartHeight }}>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 12, left: 0, bottom: 36 }}
                barCategoryGap="18%"
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={AVENUES_CHART.grid} />
                <XAxis
                  dataKey="tick"
                  tick={{ fontSize: 9, fill: "#4A2410" }}
                  interval={0}
                  angle={-24}
                  textAnchor="end"
                  height={52}
                />
                <YAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: "#4A2410" }}
                  tickFormatter={(v) => `${v}%`}
                  width={36}
                />
                <Tooltip
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.label || ""}
                  formatter={(value: number, _name, item) => [
                    mode === "score"
                      ? `${value}% avg score`
                      : `${value}% · ${item?.payload?.count || 0} student${item?.payload?.count === 1 ? "" : "s"}`,
                    "",
                  ]}
                  contentStyle={{
                    fontSize: 11,
                    borderRadius: 8,
                    border: "1px solid rgba(179,93,45,0.35)",
                    background: "#FFF8F0",
                  }}
                />
                <Bar dataKey="value" name="Score" isAnimationActive={false} radius={[4, 4, 0, 0]} maxBarSize={28}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={entry.id}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                      fillOpacity={entry.value > 0 ? 1 : 0.22}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {chartData.length > 0 && variant !== "hbar" ? (
        <ul
          className={cn(
            "grid gap-x-3 gap-y-1 border-t border-[#B35D2D]/15 bg-[#FFF8F0]/50 px-3 py-2.5 sm:grid-cols-2",
            chartData.length > 10 ? "max-h-44 overflow-y-auto" : "",
          )}
        >
          {chartData.map((row, index) => (
            <li key={row.id} className="flex min-w-0 items-center gap-1.5 text-[10.5px] text-muted-foreground">
              <span
                className="h-2 w-2 shrink-0 rounded-full ring-1 ring-[#B35D2D]/20"
                style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate font-medium text-[#4A2410]">{row.label}</span>
              {mode === "score" ? (
                <span className="shrink-0 tabular-nums">{row.avgScore ?? row.pct}% avg</span>
              ) : (
                <span className="shrink-0 tabular-nums">
                  {row.count} · {row.pct}%
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : null}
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
              subtitle="Average suitability across all 21 career clusters"
              data={model.cluster}
              mode="score"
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
              subtitle="Average RIASEC score · all 6 types"
              data={model.interest}
              mode="score"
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
              subtitle="Average VARK score · all 4 types"
              data={model.learning}
              mode="score"
              variant="pie"
              taxonomyCount={model.learning.length}
            />
            <ChartCard
              title="Motivation"
              subtitle="Average motivation driver score · all 8 types"
              data={model.motivation}
              mode="score"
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
