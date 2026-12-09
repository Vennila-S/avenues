export function PageHeader({ eyebrow, title, description, actions = undefined }) {
  return (
    <div className="flex flex-col gap-3 border-b border-border/70 pb-5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4 sm:pb-6">
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="type-label text-primary">{eyebrow}</p>}
        <h1 className="type-title mt-1.5 break-words">{title}</h1>
        {description && (
          <p className="type-body mt-2 max-w-2xl break-words text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          {actions}
        </div>
      )}
    </div>
  );
}
