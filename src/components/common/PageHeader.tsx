export function PageHeader({ eyebrow, title, description, actions = undefined }) {
  return (
    <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4 sm:pb-6">
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="type-label text-primary">{eyebrow}</p>}
        <h1 className="type-title mt-1.5 break-words">{title}</h1>
        {description && <p className="type-muted mt-2 max-w-3xl break-words">{description}</p>}
      </div>
      {actions && (
        <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          {actions}
        </div>
      )}
    </div>
  );
}
