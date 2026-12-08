import { cn } from "@/lib/utils";

export function SectionCard({ title, description, action, children, className, bodyClassName }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 px-5 py-4">
          <div>
            <h2 className="font-heading text-[15px] font-semibold tracking-tight">{title}</h2>
            {description && (
              <p className="mt-1 text-[12px] leading-snug text-muted-foreground">{description}</p>
            )}
          </div>
          {action}
        </header>
      )}
      <div className={cn("px-5 py-4", bodyClassName)}>{children}</div>
    </section>
  );
}