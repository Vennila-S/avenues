import { StatusPill } from "@/components/common/StatusPill";

type PathwayCardProps = {
  pathway: {
    title: string;
    summary?: string;
    subjects?: string;
    courses?: string;
    institutions?: string;
    vocational?: string;
    entrance_exams?: string;
    demand?: string;
    score?: number;
    clusterLabel?: string;
    source?: string;
  };
};

export function PathwayCard({ pathway }: PathwayCardProps) {
  return (
    <article className="flex h-full flex-col rounded-xl border border-border bg-background/60 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {pathway.source === "assessment_report" ? "From assessment" : pathway.clusterLabel || "Pathway"}
          </p>
          <h3 className="font-heading text-sm font-semibold leading-snug">{pathway.title}</h3>
        </div>
        <div className="flex flex-col items-end gap-1">
          {typeof pathway.score === "number" && (
            <span className="text-[12px] font-semibold tabular-nums text-foreground">{pathway.score}%</span>
          )}
          {pathway.demand && <StatusPill value={pathway.demand} />}
        </div>
      </div>
      <p className="mt-2 flex-1 text-[12px] leading-relaxed text-muted-foreground">{pathway.summary}</p>
      <div className="mt-3 space-y-1 border-t border-border/70 pt-3 text-[11.5px] leading-snug text-muted-foreground">
        {pathway.subjects && (
          <p>
            <span className="font-medium text-foreground">Keep open:</span> {pathway.subjects}
          </p>
        )}
        {pathway.courses && (
          <p>
            <span className="font-medium text-foreground">Courses:</span> {pathway.courses}
          </p>
        )}
        {pathway.institutions && (
          <p>
            <span className="font-medium text-foreground">Institutions:</span> {pathway.institutions}
          </p>
        )}
        {pathway.vocational && (
          <p>
            <span className="font-medium text-foreground">Skills / vocational:</span> {pathway.vocational}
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
