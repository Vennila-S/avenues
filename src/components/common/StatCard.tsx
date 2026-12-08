import { cn } from "@/lib/utils";

export function StatCard({ label, value, hint, icon: Icon, className }) {
  return (
    <div className={cn("avenues-surface p-4 transition-shadow duration-200 hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="type-label">{label}</p>
        {Icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/8 text-primary ring-1 ring-primary/10">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-3 font-heading text-[1.55rem] font-semibold leading-none tracking-tight text-foreground">
        {value}
      </p>
      {hint && <p className="type-meta mt-2">{hint}</p>}
    </div>
  );
}
