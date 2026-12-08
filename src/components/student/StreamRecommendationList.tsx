"use client";

import type { StreamRecommendation } from "@/lib/careerReport";
import { cn } from "@/lib/utils";

const statusStyles = {
  primary: "border-emerald-500/40 bg-emerald-50/80",
  backup: "border-orange-400/50 bg-orange-50/80",
  not_recommended: "border-border bg-card",
} as const;

const badgeStyles = {
  primary: "bg-emerald-700 text-white",
  backup: "bg-orange-500 text-white",
  not_recommended: "bg-muted text-muted-foreground",
} as const;

export function StreamRecommendationList({ items }: { items: StreamRecommendation[] }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <article
          key={item.key}
          className={cn("flex gap-3 rounded-2xl border p-3.5", statusStyles[item.status])}
        >
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-background/80 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {item.title.slice(0, 4)}
          </div>
          <div className="min-w-0 flex-1">
            <span
              className={cn(
                "inline-flex rounded-full px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.08em]",
                badgeStyles[item.status],
              )}
            >
              {item.statusLabel}
            </span>
            <h3 className="mt-1.5 font-heading text-[15px] font-semibold tracking-tight">{item.title}</h3>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{item.subjects.join(" · ")}</p>
            {item.careers && <p className="mt-2 text-[12px] leading-relaxed text-foreground/80">{item.careers}</p>}
          </div>
        </article>
      ))}
    </div>
  );
}
