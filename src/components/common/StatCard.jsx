import { cn } from "@/lib/utils";

export function StatCard({ label, value, hint, icon: Icon, className }) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          {label}
        </p>
        {Icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-secondary text-primary">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-3 font-heading text-[1.9rem] font-semibold leading-none tracking-tight">
        {value}
      </p>
      {hint && <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}