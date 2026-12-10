import { cn } from "@/lib/utils";
import { resolveKpiTone } from "@/lib/kpi-tones";

const TONE = {
  neutral: "border-slate-300 bg-slate-100 text-slate-800",
  ember: "border-orange-300 bg-orange-100 text-orange-900",
  positive: "border-emerald-300 bg-emerald-100 text-emerald-900",
  caution: "border-amber-300 bg-amber-100 text-amber-950",
  critical: "border-rose-300 bg-rose-100 text-rose-900",
  info: "border-sky-300 bg-sky-100 text-sky-900",
  violet: "border-violet-300 bg-violet-100 text-violet-900",
};

const DOT = {
  neutral: "bg-muted-foreground/60",
  ember: "bg-primary",
  positive: "bg-emerald-500",
  caution: "bg-amber-500",
  critical: "bg-rose-500",
  info: "bg-sky-500",
  violet: "bg-violet-500",
};

export function Chip({ children, tone = "neutral", dot = false, className = undefined }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10.5px] font-medium",
        TONE[tone] || TONE.neutral,
        className,
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", DOT[tone] || DOT.neutral)} aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Panel({
  title,
  description = undefined,
  action = undefined,
  eyebrow = undefined,
  children,
  className = undefined,
  bodyClassName = undefined,
  dense = undefined,
}) {
  return (
    <section className={cn("avenues-surface relative min-w-0 overflow-hidden", className)}>
      <span className="absolute inset-y-0 left-0 w-1 bg-primary/80" aria-hidden="true" />
      {(title || action) && (
        <div className="avenues-card-head flex-col items-stretch gap-2.5 pl-5 sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:pl-6">
          <div className="min-w-0 flex-1 basis-full sm:basis-auto sm:min-w-[11rem]">
            {eyebrow && (
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
            )}
            {title && (
              <h2 className="mt-0.5 break-words font-heading text-[15px] font-semibold tracking-tight text-foreground">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 max-w-xl break-words text-[11.5px] font-medium leading-relaxed text-foreground/68">
                {description}
              </p>
            )}
          </div>
          {action && <div className="min-w-0 w-full shrink sm:w-auto sm:max-w-[55%]">{action}</div>}
        </div>
      )}
      <div className={cn("avenues-inset-canvas min-w-0", dense ? "" : "px-3 py-3.5 pl-4 sm:px-5 sm:py-4 sm:pl-6", bodyClassName)}>
        {children}
      </div>
    </section>
  );
}

export function Metric({ label, value, hint, icon: Icon, tone = "ember", progress, footnote }) {
  const surface = resolveKpiTone(tone);
  return (
    <div
      className={cn(
        "relative flex h-full min-w-0 flex-col overflow-hidden rounded-[1.05rem] border px-3.5 py-3.5 pl-4 transition-shadow duration-200 sm:px-4",
        "hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]",
        surface.card,
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1.5", surface.bar)} aria-hidden="true" />
      <div className="flex items-start justify-between gap-2">
        <p className={cn("min-w-0 break-words text-[9.5px] font-semibold uppercase tracking-[0.14em]", surface.label)}>
          {label}
        </p>
        {Icon && (
          <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border", surface.icon)}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-2.5 break-words font-heading text-[22px] font-semibold leading-none tracking-tight text-foreground tabular-nums sm:text-[25px]">
        {value}
      </p>
      {typeof progress === "number" && <Bar value={progress} tone={tone} className="mt-2.5" />}
      {hint && <p className="mt-1.5 break-words text-[10.5px] font-medium leading-snug text-foreground/65">{hint}</p>}
      {footnote && <p className="mt-1 break-words text-[10px] font-medium text-foreground/75">{footnote}</p>}
    </div>
  );
}

export function Bar({ value = 0, tone = "ember", className = undefined }) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-secondary", className)}>
      <div
        className={cn(
          "h-full rounded-full",
          tone === "positive" && "bg-emerald-500",
          tone === "caution" && "bg-amber-500",
          tone === "critical" && "bg-rose-500",
          tone === "info" && "bg-sky-500",
          tone === "violet" && "bg-violet-500",
          tone === "ember" && "bg-primary",
          tone === "neutral" && "bg-muted-foreground/50",
        )}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

export function Detail({ label, children = undefined, value = undefined, className = undefined }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <div className="mt-1 text-[12.5px] leading-relaxed text-foreground">{children ?? value ?? "—"}</div>
    </div>
  );
}

/** Pill segmented control — peach track, orange active pill (shared across the app). */
export function Segmented({ options, value, onChange, className = undefined }) {
  return (
    <div
      className={cn(
        "inline-flex flex-wrap gap-1 rounded-full border border-primary/15 bg-primary/[0.07] p-1",
        className,
      )}
    >
      {options.map((option) => {
        const active = value === option.key;
        return (
          <button
            key={option.key}
            type="button"
            onClick={() => onChange(option.key)}
            aria-pressed={active}
            className={cn(
              "rounded-full px-3 py-1.5 text-[12px] font-medium tracking-tight transition-all duration-200",
              active
                ? "bg-primary font-semibold text-primary-foreground shadow-[var(--surface-shadow-sm)]"
                : "text-foreground/80 hover:bg-card/70 hover:text-foreground",
            )}
          >
            {option.label}
            {typeof option.count === "number" && (
              <span
                className={cn(
                  "ml-1.5 tabular-nums text-[10.5px]",
                  active ? "font-bold text-primary-foreground/90" : "font-semibold text-primary",
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Nested controls under Profile / Reports — labeled so they read as subsessions, not peer tabs. */
export function SubsessionBar({
  options,
  value,
  onChange,
  label = "Subsessions",
  trailing = undefined,
  className = undefined,
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-2", className)}>
      <div className="min-w-0 space-y-1">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <Segmented options={options} value={value} onChange={onChange} />
      </div>
      {trailing ? <div className="flex flex-wrap items-center gap-1.5">{trailing}</div> : null}
    </div>
  );
}

export function EmptyRow({ title, description = undefined, action = undefined }) {
  return (
    <div className="rounded-[1.05rem] border border-dashed border-border bg-secondary/40 px-4 py-10 text-center">
      <p className="font-heading text-[13px] font-semibold tracking-tight text-foreground">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-sm text-[11.5px] font-medium leading-relaxed text-foreground/68">{description}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, hint = undefined }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{children}</h3>
      {hint && <span className="text-[10.5px] text-muted-foreground">{hint}</span>}
    </div>
  );
}

export const inputCls =
  "h-9 w-full rounded-xl border border-input/90 bg-card px-3 text-[12.5px] text-foreground shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 placeholder:text-muted-foreground/80 focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-primary/40";
export const textareaCls =
  "min-h-[80px] w-full rounded-xl border border-input/90 bg-card px-3 py-2.5 text-[12.5px] leading-relaxed text-foreground shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 placeholder:text-muted-foreground/80 focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-primary/40";
export const selectCls =
  "h-9 w-full rounded-xl border border-input/90 bg-card px-2.5 text-[12.5px] text-foreground shadow-[var(--surface-shadow-sm)] transition-[border-color,box-shadow] duration-200 focus:outline-none focus:ring-2 focus:ring-ring/25 focus:border-primary/40";

export function Field({ label, hint = undefined, children, className = undefined, reserveHint = false }) {
  return (
    <label className={cn("flex h-full min-w-0 flex-col", className)}>
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </span>
      <div className="min-w-0">{children}</div>
      {(hint || reserveHint) && (
        <span className="mt-1 block min-h-[2.6rem] text-[10.5px] leading-snug text-muted-foreground">
          {hint || "\u00a0"}
        </span>
      )}
    </label>
  );
}

export function Btn({ children, variant = "default", className = undefined, ...props }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[11.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variant === "default" && "bg-primary text-primary-foreground hover:bg-primary/90",
        variant === "outline" && "border border-border bg-card text-foreground hover:border-primary/50 hover:text-primary",
        variant === "ghost" && "text-muted-foreground hover:bg-secondary hover:text-foreground",
        variant === "danger" && "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}