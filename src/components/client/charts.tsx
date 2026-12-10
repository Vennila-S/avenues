import {
  Area,
  AreaChart,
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
import { num } from "@/lib/client-model";
import { AVENUES_CHART } from "@/lib/avenuesChartTheme";

/** Warm theme series — terracotta / amber / gold / tan (shared across roles). */
export const PALETTE = [...AVENUES_CHART.series];

const AXIS = { fontSize: 10, fill: AVENUES_CHART.axis };

function TipBox({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-lg">
      {label && <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>}
      {payload.map((item) => (
        <p key={item.dataKey || item.name} className="flex items-center gap-2 text-[11.5px]">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: item.color || item.fill }} />
          <span className="text-muted-foreground">{item.name}</span>
          <span className="ml-auto font-semibold tabular-nums">{num(item.value)}</span>
        </p>
      ))}
    </div>
  );
}

export function TrendChart({ data, series, height = 200 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -18 }}>
          <defs>
            {series.map((item, index) => (
              <linearGradient key={item.key} id={`grad-${item.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={PALETTE[index % PALETTE.length]} stopOpacity={0.28} />
                <stop offset="100%" stopColor={PALETTE[index % PALETTE.length]} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={AVENUES_CHART.grid} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip content={<TipBox />} cursor={{ stroke: "hsl(var(--border))" }} />
          {series.map((item, index) => (
            <Area
              key={item.key}
              type="monotone"
              dataKey={item.key}
              name={item.label}
              stroke={PALETTE[index % PALETTE.length]}
              strokeWidth={2}
              fill={`url(#grad-${item.key})`}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart({ data, dataKey = "value", height = 200, color }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -18 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={AVENUES_CHART.grid} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval={0} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip content={<TipBox />} cursor={{ fill: "hsl(var(--secondary))" }} />
          <Bar dataKey={dataKey} name="Count" radius={[4, 4, 0, 0]} fill={color || PALETTE[0]}>
            {data.map((entry, index) => (
              <Cell key={entry.key || index} fill={color || PALETTE[index % PALETTE.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data, centerValue, centerLabel, height = 190 }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!total) {
    return (
      <div className="flex h-[190px] items-center justify-center text-[11.5px] text-muted-foreground">
        No records for the selected filters.
      </div>
    );
  }
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="88%" paddingAngle={2} stroke="none">
            {data.map((entry, index) => (
              <Cell key={entry.key || index} fill={PALETTE[index % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip content={<TipBox />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-[22px] font-semibold tabular-nums">{num(centerValue ?? total)}</span>
        {centerLabel && <span className="mt-0.5 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">{centerLabel}</span>}
      </div>
    </div>
  );
}

export function Legend({ data }) {
  return (
    <ul className="mt-1 space-y-1.5">
      {data.map((item, index) => (
        <li key={item.key || item.label} className="flex items-center gap-2 text-[11.5px]">
          <span className="h-2 w-2 shrink-0 rounded-sm" style={{ background: PALETTE[index % PALETTE.length] }} />
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{item.label}</span>
          <span className="font-semibold tabular-nums">{item.display ?? num(item.value)}</span>
          {typeof item.percent === "number" && (
            <span className="w-11 text-right tabular-nums text-muted-foreground">{item.percent}%</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function BarList({ data, tone = "ember", showPercent = true }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  if (!data.length) return <p className="py-6 text-center text-[11.5px] text-muted-foreground">No records for the selected filters.</p>;
  return (
    <ul className="space-y-2.5">
      {data.map((item) => (
        <li key={item.key || item.label}>
          <div className="flex items-baseline justify-between gap-3 text-[11.5px]">
            <span className="min-w-0 truncate text-muted-foreground">{item.label}</span>
            <span className="shrink-0 tabular-nums">
              <span className="font-semibold text-foreground">{item.display ?? num(item.value)}</span>
              {showPercent && typeof item.percent === "number" && (
                <span className="ml-1.5 text-muted-foreground">{item.percent}%</span>
              )}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div
              className={
                tone === "positive"
                  ? "h-full rounded-full bg-emerald-500"
                  : tone === "info"
                    ? "h-full rounded-full bg-sky-500"
                    : tone === "violet"
                      ? "h-full rounded-full bg-violet-500"
                      : "h-full rounded-full bg-primary"
              }
              style={{ width: `${Math.round((item.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}