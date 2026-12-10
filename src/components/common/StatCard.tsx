import { cn } from "@/lib/utils";

const TONE_STYLES = {
  default: {
    card: "avenues-surface",
    icon: "bg-primary/8 text-primary ring-primary/10",
    bar: "bg-primary",
  },
  emerald: {
    card: "border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-card shadow-[var(--surface-shadow-sm)]",
    icon: "bg-emerald-500/15 text-emerald-700 ring-emerald-500/20",
    bar: "bg-emerald-500",
  },
  sky: {
    card: "border-sky-200/80 bg-gradient-to-br from-sky-50 to-card shadow-[var(--surface-shadow-sm)]",
    icon: "bg-sky-500/15 text-sky-700 ring-sky-500/20",
    bar: "bg-sky-500",
  },
  amber: {
    card: "border-amber-200/80 bg-gradient-to-br from-amber-50 to-card shadow-[var(--surface-shadow-sm)]",
    icon: "bg-amber-500/15 text-amber-800 ring-amber-500/20",
    bar: "bg-amber-500",
  },
  rose: {
    card: "border-rose-200/80 bg-gradient-to-br from-rose-50 to-card shadow-[var(--surface-shadow-sm)]",
    icon: "bg-rose-500/15 text-rose-700 ring-rose-500/20",
    bar: "bg-rose-500",
  },
} as const;

export type StatCardTone = keyof typeof TONE_STYLES;

export function StatCard({ label, value, hint, icon: Icon, className, tone = "default" }: any) {
  const styles = TONE_STYLES[tone as StatCardTone] || TONE_STYLES.default;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-4 transition-shadow duration-200 hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]",
        styles.card,
        className,
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", styles.bar)} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3 pl-1.5">
        <p className="type-label">{label}</p>
        {Icon && (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-xl ring-1", styles.icon)}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-3 pl-1.5 font-heading text-[1.55rem] font-semibold leading-none tracking-tight text-foreground">
        {value}
      </p>
      {hint && <p className="type-meta mt-2 pl-1.5">{hint}</p>}
    </div>
  );
}
