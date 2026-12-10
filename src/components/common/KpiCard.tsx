import { cn } from "@/lib/utils";
import { resolveKpiTone, type KpiCardTone } from "@/lib/kpi-tones";

type KpiCardAs = "div" | "button" | "li" | "article";

type KpiCardProps = {
  tone?: KpiCardTone | string;
  className?: string;
  children: React.ReactNode;
  as?: KpiCardAs;
} & Record<string, unknown>;

/**
 * Shared KPI card surface for Avenues — left accent bar, tinted border/fill, soft shadow.
 * Prefer this (or Panel / StatCard / KpiFigure / InsetNavCard) for every new card.
 */
export function KpiCard({ tone = "ember", className, children, as: Comp = "div", ...props }: KpiCardProps) {
  const styles = resolveKpiTone(tone);
  return (
    <Comp
      className={cn(
        "relative min-w-0 overflow-hidden rounded-xl border px-3.5 py-3 pl-4 text-left transition-shadow duration-200",
        "hover:shadow-[0_2px_8px_rgba(15,18,28,0.06),0_14px_32px_rgba(15,18,28,0.05)]",
        styles.card,
        className,
      )}
      {...props}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1.5", styles.bar)} aria-hidden="true" />
      {children}
    </Comp>
  );
}

export { resolveKpiTone };
export type { KpiCardTone };
