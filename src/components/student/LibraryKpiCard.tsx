"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { resolveKpiTone, type KpiCardTone } from "@/lib/kpi-tones";
import { libraryVisualFor } from "@/lib/libraryVisuals";

export function dash(value?: string | number | null) {
  if (value === null || value === undefined) return "—";
  const text = String(value).trim();
  return text ? text : "—";
}

const TONE_CYCLE: KpiCardTone[] = ["ember", "info", "positive", "violet", "caution", "neutral"];

export function libraryToneAt(index: number): KpiCardTone {
  return TONE_CYCLE[index % TONE_CYCLE.length];
}

/** Library listing card — dashboard KPI tones + CMC-style image header. */
export function LibraryKpiCard({
  tone = "ember",
  icon: Icon,
  badges,
  title,
  subtitle,
  children,
  footer,
  className,
  onClick,
  expanded,
  mediaKey,
  mediaIndex = 0,
  showMedia = true,
}: {
  tone?: KpiCardTone | "default" | "emerald" | "sky" | "amber" | "rose";
  icon?: any;
  badges?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  onClick?: () => void;
  expanded?: boolean;
  /** Stable key for picking a photo/gradient (cluster, exam name, …). */
  mediaKey?: string;
  mediaIndex?: number;
  showMedia?: boolean;
}) {
  const styles = resolveKpiTone(tone);
  const interactive = typeof onClick === "function";
  const visual = libraryVisualFor(String(mediaKey || title || "library"), mediaIndex);

  return (
    <article
      className={cn(
        "relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border transition-all duration-200",
        "hover:-translate-y-0.5 hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.08)]",
        styles.card,
        interactive && "cursor-pointer",
        expanded && "ring-1 ring-primary/30",
        className,
      )}
      onClick={onClick}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      <span className={cn("absolute inset-y-0 left-0 z-10 w-1.5", styles.bar)} aria-hidden="true" />

      {showMedia ? (
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <img
            src={visual.image}
            alt=""
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            draggable={false}
          />
          <div className={cn("absolute inset-0 bg-gradient-to-br opacity-55", visual.gradient)} aria-hidden="true" />
          {Icon ? (
            <span
              className={cn(
                "absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-xl border border-white/30 bg-white/90 shadow-sm backdrop-blur-sm",
                styles.icon,
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-1 flex-col p-4 pl-[1.125rem]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {badges ? <div className="flex flex-wrap items-center gap-1.5">{badges}</div> : null}
            <h2 className={cn("font-heading text-base font-semibold leading-snug text-foreground", badges ? "mt-2" : "")}>
              {title}
            </h2>
            {subtitle ? <div className="mt-1 text-xs text-muted-foreground">{subtitle}</div> : null}
          </div>
          {!showMedia && Icon ? (
            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border", styles.icon)}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          ) : null}
        </div>
        {children ? <div className="mt-3 min-w-0 flex-1">{children}</div> : null}
        {footer ? <div className="mt-4 border-t border-border/60 pt-3">{footer}</div> : null}
      </div>
    </article>
  );
}

export function LibraryMetaGrid({
  items,
}: {
  items: Array<{ label: string; value?: string | number | null }>;
}) {
  return (
    <dl className="grid gap-2 rounded-xl border border-border/50 bg-card/70 p-3 text-xs sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{item.label}</dt>
          <dd className="mt-0.5 break-words font-medium text-foreground">{dash(item.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
