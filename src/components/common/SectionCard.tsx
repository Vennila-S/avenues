import { cn } from "@/lib/utils";
import { resolveKpiTone } from "@/lib/kpi-tones";

export function SectionCard({ title, description, action, children, className, bodyClassName, tone }) {
  const styles = tone ? resolveKpiTone(tone) : null;
  const bar = styles?.bar || "bg-primary/80";

  return (
    <section
      className={cn(
        "avenues-surface relative min-w-0 overflow-hidden",
        styles?.card,
        className,
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1.5", bar)} aria-hidden="true" />
      {(title || action) && (
        <header className={cn("avenues-card-head pl-5 sm:pl-6", styles && "border-b border-black/5 bg-transparent")}>
          <div className="min-w-0 flex-1">
            <h2 className={cn("type-section break-words", styles?.label)}>{title}</h2>
            {description && <p className="type-muted mt-0.5 break-words">{description}</p>}
          </div>
          {action ? <div className="w-full shrink-0 sm:w-auto">{action}</div> : null}
        </header>
      )}
      <div className={cn("avenues-inset-canvas min-w-0 px-3 py-3.5 pl-4 text-sm font-normal sm:px-5 sm:py-4 sm:pl-6", bodyClassName)}>
        {children}
      </div>
    </section>
  );
}
