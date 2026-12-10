import { Link } from "@/lib/router";
import { cn } from "@/lib/utils";

/** Nested navigation / tool tile used inside SectionCard / Panel bodies. */
export function InsetNavCard({
  to,
  title,
  description,
  icon: Icon,
  size = "default",
  className,
  search,
}: any) {
  const large = size === "lg";

  return (
    <Link
      to={to}
      search={search}
      className={cn(
        "avenues-inset-card group relative flex h-full min-w-0 items-start overflow-hidden transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-[var(--surface-shadow)]",
        large
          ? "min-h-[8.25rem] gap-3.5 p-4 pl-4.5 sm:min-h-[8.75rem] sm:p-5 sm:pl-5"
          : "min-h-[5.75rem] gap-2.5 p-3 pl-3.5 sm:p-3.5 sm:pl-4",
        className,
      )}
    >
      <span className="absolute inset-y-0 left-0 w-1 bg-primary/70" aria-hidden="true" />
      {Icon && (
        <span
          className={cn(
            "mt-0.5 flex shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/60 text-foreground",
            large ? "h-11 w-11" : "h-8 w-8",
          )}
        >
          <Icon className={large ? "h-5 w-5" : "h-3.5 w-3.5"} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "break-words font-semibold leading-snug text-foreground group-hover:text-primary",
            large ? "text-sm" : "text-[11.5px]",
          )}
        >
          {title}
        </p>
        {description && (
          <p
            className={cn(
              "mt-1.5 line-clamp-3 break-words font-medium leading-snug text-foreground/70",
              large ? "text-xs" : "text-[10.5px]",
            )}
          >
            {description}
          </p>
        )}
      </div>
    </Link>
  );
}

/** Nested metric tile inside section bodies — white fill, orange border (not peach KPI). */
export function InsetTile({ label, value, hint, className, children }: any) {
  return (
    <div className={cn("avenues-inset-card relative h-full min-w-0 overflow-hidden p-3 pl-3.5", className)}>
      <span className="absolute inset-y-0 left-0 w-1.5 bg-[#B35D2D]" aria-hidden="true" />
      {label && (
        <p className="break-words text-[0.62rem] font-semibold uppercase tracking-[0.11em] text-[#4A2410]">{label}</p>
      )}
      {value != null && (
        <p className="mt-1 break-words font-heading text-[1.05rem] font-semibold leading-none tabular-nums text-foreground">
          {value}
        </p>
      )}
      {hint && <p className="mt-1 break-words text-[0.65rem] font-medium text-foreground/65">{hint}</p>}
      {children}
    </div>
  );
}
