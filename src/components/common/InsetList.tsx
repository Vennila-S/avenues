import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { pctHeatClass } from "@/lib/avenuesChartTheme";

/** Shared class for white nested rows inside peach SectionCard / Panel. */
export const insetListRowClass =
  "avenues-inset-card flex items-start gap-2.5 px-3 py-2.5 transition-shadow hover:shadow-[var(--surface-shadow)]";

/** Hover row inside a divided white well (Reports / Priority / Schedule). */
export const dividedListRowClass =
  "flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-[#FFF1E1]/55";

export function InsetList({ className, children }: { className?: string; children: ReactNode }) {
  return <ul className={cn("space-y-2.5", className)}>{children}</ul>;
}

export function InsetListItem({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <li className={cn("avenues-inset-card bg-white px-3 py-2.5 shadow-[var(--surface-shadow-sm)]", className)}>
      {children}
    </li>
  );
}

/**
 * White well inside a peach Panel — list rows separated by thin rules
 * (Coverage / Reports student picker / Priority queue reference).
 */
export function DividedInsetList({
  className,
  header,
  children,
  maxHeightClass = "max-h-72",
}: {
  className?: string;
  header?: ReactNode;
  children: ReactNode;
  maxHeightClass?: string;
}) {
  return (
    <div className={cn("avenues-inset-card overflow-hidden", className)}>
      {header ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B35D2D]/20 bg-[#FFF1E1]/55 px-3 py-2.5">
          {header}
        </div>
      ) : null}
      <div className={cn("overflow-y-auto", maxHeightClass)}>
        <ul className="divide-y divide-[#B35D2D]/15">{children}</ul>
      </div>
    </div>
  );
}

/** Terracotta theme % pill used in coverage matrices and tables. */
export function PercentBadge({
  value,
  className,
  heat = true,
}: {
  value: number | string;
  className?: string;
  heat?: boolean;
}) {
  const num = typeof value === "number" ? value : Number(String(value).replace(/%/g, "")) || 0;
  const label = typeof value === "number" ? `${value}%` : String(value).includes("%") ? String(value) : `${value}%`;
  return (
    <span className={cn(heat ? pctHeatClass(num) : "avenues-pct-badge avenues-pct-badge-high", className)}>
      {label}
    </span>
  );
}
