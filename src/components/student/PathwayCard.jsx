import { StatusPill } from "@/components/common/StatusPill";

export function PathwayCard({ pathway }) {
  return (
    <article className="flex h-full flex-col rounded-xl border border-border bg-background/60 p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold leading-snug">{pathway.title}</h3>
        <StatusPill value={pathway.demand} />
      </div>
      <p className="mt-2 flex-1 text-[12px] leading-relaxed text-muted-foreground">{pathway.summary}</p>
      <div className="mt-3 space-y-1 border-t border-border/70 pt-3 text-[11.5px] leading-snug text-muted-foreground">
        {pathway.subjects && (
          <p>
            <span className="font-medium text-foreground">Keep open:</span> {pathway.subjects}
          </p>
        )}
        {pathway.entrance_exams && (
          <p>
            <span className="font-medium text-foreground">Entrance:</span> {pathway.entrance_exams}
          </p>
        )}
      </div>
    </article>
  );
}