import { SectionCard } from "@/components/common/SectionCard";
import { StatusPill } from "@/components/common/StatusPill";
import { Loading } from "@/components/common/Loading";
import { EmptyState } from "@/components/common/EmptyState";

const LABELS = {
  aptitude: "Aptitude",
  interest: "Interest",
  personality: "Personality",
  learning: "Learning style",
};

export function AssessmentSnapshot({ items, loading }) {
  const latest = items.slice(0, 3);

  return (
    <SectionCard title="Assessment snapshot" description="Your latest psychometric results">
      {loading ? (
        <Loading label="Loading results…" />
      ) : latest.length === 0 ? (
        <EmptyState
          title="No assessments yet"
          description="Your counsellor will record your first psychometric assessment here."
        />
      ) : (
        <div className="space-y-5">
          {latest.map((assessment) => (
            <div key={assessment.id}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[13px] font-medium">{LABELS[assessment.type] || assessment.type}</p>
                <div className="flex items-center gap-2">
                  <span className="font-heading text-sm font-semibold">{assessment.score ?? "—"}</span>
                  <StatusPill value={assessment.band} />
                </div>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(4, Math.min(100, assessment.score || 0))}%` }}
                />
              </div>
              {assessment.summary && (
                <p className="mt-1.5 text-[11.5px] leading-snug text-muted-foreground">
                  {assessment.summary}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}