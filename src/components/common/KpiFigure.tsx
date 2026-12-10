import { cn } from "@/lib/utils";
import { resolveKpiTone } from "@/lib/kpi-tones";

/** Compact KPI tile for page-level figure strips (client / M&E / counsellor boards). */
export function KpiFigure({ label, value, hint, tone = "ember", children, className, size = "md" }: any) {
  const surface = resolveKpiTone(tone);
  const valueSize = size === "sm" ? "text-[0.95rem]" : size === "lg" ? "text-[1.2rem]" : "text-[1.1rem]";

  return (
    <div
      className={cn(
        "relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border px-3 py-3 pl-3.5 sm:px-3.5",
        "transition-shadow duration-200 hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]",
        surface.card,
        className,
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-2", surface.bar)} aria-hidden="true" />
      <p className={cn("break-words text-[0.62rem] font-semibold uppercase leading-tight tracking-[0.11em]", surface.label)}>
        {label}
      </p>
      <p className={cn("mt-1.5 break-words font-heading font-semibold leading-none tracking-tight text-foreground tabular-nums", valueSize)}>
        {value}
      </p>
      {children ? <div className="mt-1.5 min-w-0">{children}</div> : null}
      {hint ? <p className="mt-1 break-words text-[0.65rem] font-medium leading-snug text-foreground/65">{hint}</p> : null}
    </div>
  );
}
