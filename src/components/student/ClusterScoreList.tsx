"use client";

import type { CareerClusterKey } from "@/lib/careerReport";
import { cn } from "@/lib/utils";

type Item = { key: CareerClusterKey | string; label: string; score: number };

export function ClusterScoreList({ items, highlightTop = 5 }: { items: Item[]; highlightTop?: number }) {
  const sorted = [...items].sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-2.5">
      {sorted.map((item, index) => {
        const highlighted = index < highlightTop;
        return (
          <div
            key={item.key}
            className={cn(
              "rounded-xl px-3 py-2.5",
              highlighted ? "border border-emerald-400/50 bg-card shadow-sm" : "bg-transparent",
            )}
          >
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold text-foreground">{item.label}</p>
              <p className="text-[13px] tabular-nums text-muted-foreground">{item.score}%</p>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-slate-700 to-teal-500"
                style={{ width: `${Math.max(4, Math.min(100, item.score))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
