import { cn } from "@/lib/utils";
import { resolveKpiTone, type KpiCardTone } from "@/lib/kpi-tones";

export type StatCardTone = KpiCardTone | "default" | "emerald" | "sky" | "amber" | "rose";

export function StatCard({ label, value, hint, icon: Icon, className, tone = "ember" }: any) {
  const styles = resolveKpiTone(tone as StatCardTone);

  return (
    <div
      className={cn(
        "relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border p-2.5 pl-3 transition-shadow duration-200 sm:rounded-2xl sm:p-4 sm:pl-[1.125rem]",
        "hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]",
        styles.card,
        className,
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1 sm:w-1.5", styles.bar)} aria-hidden="true" />
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <p className={cn("min-w-0 break-words text-[0.65rem] font-semibold uppercase tracking-[0.1em] sm:text-[0.75rem] sm:tracking-[0.12em]", styles.label)}>
          {label}
        </p>
        {Icon && (
          <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border sm:h-8 sm:w-8 sm:rounded-xl", styles.icon)}>
            <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-2 break-words font-heading text-[1.1rem] font-semibold leading-none tracking-tight text-foreground tabular-nums sm:mt-3 sm:text-[1.55rem]">
        {value}
      </p>
      {hint && (
        <p className="mt-1.5 line-clamp-2 break-words text-[0.7rem] font-medium leading-snug text-foreground/65 sm:mt-2 sm:text-[0.8125rem]">
          {hint}
        </p>
      )}
    </div>
  );
}
