export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-[1.05rem] border border-dashed border-border/90 bg-secondary/15 px-5 py-12 text-center">
      <p className="font-heading text-sm font-semibold tracking-tight text-foreground">{title}</p>
      {description && (
        <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
