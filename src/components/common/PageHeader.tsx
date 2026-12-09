export function PageHeader({ eyebrow, title, description, actions = undefined }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-6">
      <div className="min-w-0">
        {eyebrow && <p className="type-label text-primary">{eyebrow}</p>}
        <h1 className="type-title mt-1.5">{title}</h1>
        {description && (
          <p className="type-body mt-2 max-w-2xl text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
