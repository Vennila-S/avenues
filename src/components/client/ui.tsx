import { Link } from "@/lib/router";
import { cn } from "@/lib/utils";
import { resolveKpiTone } from "@/lib/kpi-tones";
import { Info, Loader2, Lock } from "lucide-react";
import { num } from "@/lib/client-model";

const TONE = {
  neutral: "border-slate-300 bg-slate-100 text-slate-800",
  ember: "border-orange-300 bg-orange-100 text-orange-900",
  positive: "border-emerald-300 bg-emerald-100 text-emerald-900",
  caution: "border-amber-300 bg-amber-100 text-amber-950",
  critical: "border-rose-300 bg-rose-100 text-rose-900",
  info: "border-sky-300 bg-sky-100 text-sky-900",
  violet: "border-violet-300 bg-violet-100 text-violet-900",
};

const FILL = {
  ember: "bg-primary",
  positive: "bg-emerald-500",
  caution: "bg-amber-500",
  critical: "bg-rose-500",
  info: "bg-sky-500",
  violet: "bg-violet-500",
  neutral: "bg-muted-foreground/50",
};

export function Card({ className, children }) {
  return (
    <section className={cn("avenues-surface avenues-inset-canvas relative min-w-0 overflow-hidden", className)}>
      <span className="absolute inset-y-0 left-0 w-1 bg-primary/80" aria-hidden="true" />
      {children}
    </section>
  );
}

export function CardHead({ eyebrow, title, description, action, className }) {
  return (
    <div className={cn("avenues-card-head pl-5 sm:pl-6", className)}>
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>}
        {title && (
          <h2 className="mt-0.5 break-words font-heading text-[14.5px] font-semibold tracking-tight text-foreground">
            {title}
          </h2>
        )}
        {description && (
          <p className="mt-1 max-w-2xl break-words text-[11.5px] font-medium leading-relaxed text-foreground/68">
            {description}
          </p>
        )}
      </div>
      {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
    </div>
  );
}

export function Chip({ children, tone = "neutral", className }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10.5px] font-medium", TONE[tone] || TONE.neutral, className)}>
      {children}
    </span>
  );
}

export function InfoDot({ text, className }) {
  if (!text) return null;
  return (
    <span title={text} aria-label={text} className={cn("inline-flex shrink-0 cursor-help items-center text-muted-foreground/70", className)}>
      <Info className="h-3 w-3" aria-hidden="true" />
    </span>
  );
}

export function Bar({ value = 0, tone = "ember", className }) {
  const safe = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-secondary", className)}>
      <div className={cn("h-full rounded-full transition-all", FILL[tone] || FILL.ember)} style={{ width: `${safe}%` }} />
    </div>
  );
}

export function Delta({ delta }) {
  if (!delta) {
    return <span className="text-[10px] text-muted-foreground">No prior-period data</span>;
  }
  const up = delta.value > 0;
  const flat = delta.value === 0;
  return (
    <span className="inline-flex items-center gap-1 text-[10px]">
      <span className={cn("font-semibold tabular-nums", flat ? "text-muted-foreground" : up ? "text-emerald-600" : "text-rose-600")}>
        {flat ? "No change" : `${up ? "+" : ""}${delta.value}`}
      </span>
      <span className="text-muted-foreground">vs {delta.period}</span>
    </span>
  );
}

export function Kpi({ kpi, to, onOpen }) {
  const surface = resolveKpiTone(kpi.tone);
  return (
    <article
      className={cn(
        "relative flex h-full min-w-0 flex-col overflow-hidden rounded-[1.05rem] border p-3.5 pl-4 transition-all duration-200 sm:p-4",
        "hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]",
        surface.card,
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1.5", surface.bar)} aria-hidden="true" />
      <div className="flex items-start justify-between gap-2">
        <p className={cn("min-w-0 break-words text-[9.5px] font-semibold uppercase leading-snug tracking-[0.14em]", surface.label)}>
          {kpi.label}
        </p>
        <InfoDot text={kpi.hint} className="shrink-0" />
      </div>
      <p className="mt-2.5 break-words font-heading text-[22px] font-semibold leading-none tracking-tight text-foreground tabular-nums sm:text-[27px]">
        {num(kpi.value)}
      </p>
      {kpi.percent != null ? (
        <div className="mt-1.5 min-w-0">
          <p className="break-words text-[11px] font-medium text-foreground/65">
            <span className="font-semibold text-foreground">{kpi.percent}%</span> of {num(kpi.denominator)}
          </p>
          <Bar value={kpi.percent} tone={kpi.tone} className="mt-2" />
        </div>
      ) : (
        <p className="mt-1.5 break-words text-[11px] font-medium leading-snug text-foreground/65">{kpi.hint}</p>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        <Delta delta={kpi.delta} />
        {to && (
          <Link to={to} onClick={onOpen} className="shrink-0 text-[10.5px] font-semibold text-primary hover:underline">
            View details
          </Link>
        )}
      </div>
    </article>
  );
}

export function ProgressRow({ label, value, denominator, percent, note, tone = "ember" }) {
  return (
    <div className="py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[12px] font-medium">{label}</p>
        <p className="shrink-0 text-[11.5px] tabular-nums text-muted-foreground">
          <span className="font-semibold text-foreground">{num(value)}</span> / {num(denominator)}
          <span className="ml-1.5 font-semibold text-foreground">{percent}%</span>
        </p>
      </div>
      <Bar value={percent} tone={tone} className="mt-1.5" />
      {note && <p className="mt-1 text-[10.5px] leading-snug text-muted-foreground">{note}</p>}
    </div>
  );
}

export function Note({ title, children, tone = "neutral", icon: Icon }) {
  return (
    <div className={cn("flex gap-2.5 rounded-xl border px-3.5 py-3 shadow-[var(--surface-shadow-sm)]", TONE[tone] || TONE.neutral)}>
      {Icon && <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <div className="min-w-0">
        {title && <p className="text-[11.5px] font-semibold">{title}</p>}
        <div className={cn("text-[11.5px] font-medium leading-relaxed", title && "mt-0.5")}>{children}</div>
      </div>
    </div>
  );
}

export function Table({ head, children, className, minWidth = 620 }) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full border-collapse text-left" style={{ minWidth }}>
        <thead>
          <tr>
            {head.map((cell) => (
              <th
                key={typeof cell === "string" ? cell : cell.key}
                className={cn(
                  "whitespace-nowrap border-b border-border bg-secondary/40 px-3 py-2 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-foreground/70",
                  cell?.align === "right" && "text-right",
                )}
              >
                {typeof cell === "string" ? cell : cell.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className, align }) {
  return (
    <td className={cn("border-b border-border/60 px-3 py-2 text-[11.5px] align-middle", align === "right" && "text-right tabular-nums", className)}>
      {children}
    </td>
  );
}

export function Empty({ title, description, action }) {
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

export function LoadingBlock({ label = "Loading programme data…" }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-16 text-[12px] text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
      {label}
    </div>
  );
}

export function RestrictedBlock({ title = "This information is restricted", message }) {
  return (
    <div className="avenues-surface mx-auto max-w-lg px-6 py-10 text-center">
      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-700">
        <Lock className="h-4 w-4" aria-hidden="true" />
      </span>
      <p className="mt-3 font-heading text-[15px] font-semibold tracking-tight">{title}</p>
      <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
        {message ||
          "This information is restricted and is not available under your current programme access permissions."}
      </p>
    </div>
  );
}

export function PageTitle({ eyebrow, title, description, actions }) {
  return (
    <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4 sm:pb-6">
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">{eyebrow}</p>}
        <h1 className="mt-1.5 break-words font-heading text-[22px] font-semibold tracking-tight text-foreground sm:text-[26px]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-3xl break-words text-[12.5px] font-medium leading-relaxed text-foreground/70">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          {actions}
        </div>
      )}
    </div>
  );
}

export function SectionLabel({ children, hint }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <h3 className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{children}</h3>
      {hint && <span className="text-[10.5px] text-muted-foreground">{hint}</span>}
    </div>
  );
}

/** Pill segmented control — peach track, orange active pill (shared with counsellor reports). */
export function Segmented({ options, value, onChange, className }) {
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

/** Excel / CSV / PDF button colours — same group used on counsellor Reports & monitoring. */
export const downloadBtn = {
  excel:
    "inline-flex items-center justify-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11.5px] font-semibold text-emerald-900 transition-colors hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-50",
  csv:
    "inline-flex items-center justify-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11.5px] font-semibold text-sky-900 transition-colors hover:border-sky-400 disabled:cursor-not-allowed disabled:opacity-50",
  pdf:
    "inline-flex items-center justify-center gap-1.5 rounded-md border border-violet-200 bg-violet-50 px-3 py-1.5 text-[11.5px] font-semibold text-violet-900 transition-colors hover:border-violet-400 disabled:cursor-not-allowed disabled:opacity-50",
};

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50",
  outline:
    "inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50",
  ghost:
    "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
};