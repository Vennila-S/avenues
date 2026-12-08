"use client";

import { cn } from "@/lib/utils";

type Score = { group: string; subject: string; score: number };

const themeByGroup: Record<string, string> = {
  Science: "border-sky-200 bg-sky-50/60",
  Commerce: "border-orange-200 bg-orange-50/60",
  Humanities: "border-violet-200 bg-violet-50/60",
  "Applied & Electives": "border-emerald-200 bg-emerald-50/60",
};

export function SubjectAffinityPanel({ items }: { items: Score[] }) {
  const groups = [...new Set(items.map((item) => item.group))];

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {groups.map((group) => {
        const rows = items.filter((item) => item.group === group);
        return (
          <section key={group} className={cn("rounded-2xl border p-4", themeByGroup[group] || "border-border bg-card")}>
            <h3 className="font-heading text-sm font-semibold">{group}</h3>
            <div className="mt-3 space-y-2.5">
              {rows.map((row) => (
                <div key={row.subject}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-foreground/90">{row.subject}</span>
                    <span className="tabular-nums text-muted-foreground">{row.score}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/70">
                    <div className="h-full rounded-full bg-foreground/70" style={{ width: `${row.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
