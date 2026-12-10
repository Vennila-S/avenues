import { Link } from "@/lib/router";
import { cn } from "@/lib/utils";
import { resolveKpiTone } from "@/lib/kpi-tones";

const TONE_CYCLE = ["ember", "info", "positive", "violet", "caution", "sky", "emerald", "critical", "neutral", "amber"] as const;

/** Nested navigation / tool tile used inside SectionCard / Panel bodies. */
export function InsetNavCard({
  to,
  title,
  description,
  icon: Icon,
  tone,
  index = 0,
  className,
  search,
}: any) {
  const styles = resolveKpiTone(tone || TONE_CYCLE[index % TONE_CYCLE.length]);

  return (
    <Link
      to={to}
      search={search}
      className={cn(
        "avenues-inset-card group relative flex h-full min-h-[5.75rem] min-w-0 items-start gap-2.5 overflow-hidden p-3 pl-3.5 transition-all duration-200 sm:p-3.5 sm:pl-4",
        "hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-[var(--surface-shadow)]",
        styles.card,
        className,
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", styles.bar)} aria-hidden="true" />
      {Icon && (
        <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border", styles.icon)}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={cn("break-words text-[11.5px] font-semibold leading-snug group-hover:text-primary", styles.label)}>
          {title}
        </p>
        {description && (
          <p className="mt-1 line-clamp-3 break-words text-[10.5px] font-medium leading-snug text-foreground/70">
            {description}
          </p>
        )}
      </div>
    </Link>
  );
}

/** Non-link nested content tile (metrics / summary cells inside a section). */
export function InsetTile({ label, value, hint, tone = "neutral", className, children }: any) {
  const styles = resolveKpiTone(tone);
  return (
    <div className={cn("avenues-inset-card relative h-full min-w-0 overflow-hidden p-3 pl-3.5", styles.card, className)}>
      <span className={cn("absolute inset-y-0 left-0 w-1", styles.bar)} aria-hidden="true" />
      {label && (
        <p className={cn("break-words text-[10px] font-semibold uppercase tracking-[0.12em]", styles.label)}>{label}</p>
      )}
      {value != null && (
        <p className="mt-1 break-words font-heading text-lg font-semibold leading-none tabular-nums text-foreground">
          {value}
        </p>
      )}
      {hint && <p className="mt-1 break-words text-[10.5px] font-medium text-foreground/65">{hint}</p>}
      {children}
    </div>
  );
}
