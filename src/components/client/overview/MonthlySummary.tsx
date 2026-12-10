import { useState } from "react";
import { useClient } from "@/components/client/ClientProvider";
import { TrendChart } from "@/components/client/charts";
import { Card, CardBody, CardHead, Chip, Empty } from "@/components/client/ui";
import { monthLabel, num } from "@/lib/client-model";

const MEASURES = [
  { key: "registrations", label: "Registrations" },
  { key: "verifications", label: "Verifications" },
  { key: "assessments", label: "Assessments completed" },
  { key: "groups", label: "Group sessions" },
  { key: "requests", label: "Guidance requests" },
  { key: "plans", label: "Pathway plans" },
  { key: "attendance", label: "Student attendances" },
];

export function MonthlySummary() {
  const { model } = useClient();
  const rows = model.monthly;
  const [selected, setSelected] = useState("");
  const current = rows.find((row) => row.key === selected) || rows[rows.length - 1];
  const index = current ? rows.findIndex((row) => row.key === current.key) : -1;
  const previous = index > 0 ? rows[index - 1] : null;

  return (
    <Card>
      <CardHead
        title="Reporting month and comparison"
        description="Month-by-month activity across the programme. Comparisons appear only where a previous month has recorded data."
        action={
          rows.length > 0 && (
            <select
              value={current?.key || ""}
              onChange={(event) => setSelected(event.target.value)}
              className="h-8 rounded-md border border-input bg-card px-2 text-[11.5px] focus:outline-none focus:ring-2 focus:ring-ring/30"
              aria-label="Select reporting month"
            >
              {rows.map((row) => (
                <option key={row.key} value={row.key}>
                  {monthLabel(row.key)}
                </option>
              ))}
            </select>
          )
        }
      />

      <CardBody>
        {rows.length === 0 ? (
          <Empty title="No monthly data available" description="No programme activity is recorded for the selected filters." />
        ) : (
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {MEASURES.map((measure) => {
                const value = current?.[measure.key] || 0;
                const before = previous ? previous[measure.key] : null;
                const change = before == null ? null : value - before;
                return (
                  <div key={measure.key} className="avenues-inset-card px-3 py-2.5">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-[#4A2410]/70">{measure.label}</p>
                    <p className="mt-1 font-heading text-[19px] font-semibold leading-none tabular-nums">{num(value)}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {change == null ? (
                        "No prior month data"
                      ) : (
                        <>
                          <span className={change > 0 ? "font-semibold text-emerald-600" : change < 0 ? "font-semibold text-rose-600" : "font-semibold"}>
                            {change > 0 ? `+${change}` : change}
                          </span>{" "}
                          vs {monthLabel(previous.key)}
                        </>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[#B35D2D]/20 pt-3">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  Last {rows.length} reporting months
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Chip tone="ember">Registrations</Chip>
                  <Chip tone="info">Assessments</Chip>
                  <Chip tone="violet">Group sessions</Chip>
                  <Chip tone="positive">Pathway plans</Chip>
                </div>
              </div>
              <TrendChart
                data={rows}
                height={210}
                series={[
                  { key: "registrations", label: "Registrations" },
                  { key: "assessments", label: "Assessments completed" },
                  { key: "groups", label: "Group sessions" },
                  { key: "plans", label: "Pathway plans" },
                ]}
              />
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}