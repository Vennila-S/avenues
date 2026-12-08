import { cn } from "@/lib/utils";

export function SectionCard({ title, description, action, children, className, bodyClassName }) {
  return (
    <section className={cn("avenues-surface overflow-hidden", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 bg-secondary/20 px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2 className="type-section">{title}</h2>
            {description && <p className="type-muted mt-0.5">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn("px-4 py-4 text-sm font-normal sm:px-5", bodyClassName)}>{children}</div>
    </section>
  );
}
