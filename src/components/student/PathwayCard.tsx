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
    <article className="avenues-surface relative flex h-full flex-col overflow-hidden p-4 pl-5">
      <span className="absolute inset-y-0 left-0 w-1 bg-primary/80" aria-hidden="true" />
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground/70">
            {pathway.source === "assessment_report" ? "From assessment" : pathway.clusterLabel || "Pathway"}
          </p>
          <h3 className="font-heading text-sm font-semibold leading-snug text-foreground">{pathway.title}</h3>
        </div>
        <div className="flex flex-col items-end gap-1">
          {typeof pathway.score === "number" && (
            <span className="text-[12px] font-semibold tabular-nums text-foreground">{pathway.score}%</span>
          )}
          {pathway.demand && <StatusPill value={pathway.demand} />}
        </div>
      </div>
      <p className="mt-2 flex-1 text-[12px] font-medium leading-relaxed text-foreground/70">{pathway.summary}</p>
      <div className="mt-3 space-y-1 border-t border-border pt-3 text-[11.5px] font-medium leading-snug text-foreground/68">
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
