import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/EmptyState";

export const ASSESSMENT_TYPE_LABELS = {
  aptitude: "Aptitude",
  interest: "Interest",
  personality: "Personality",
  learning: "Learning style",
};

const TYPES = Object.keys(ASSESSMENT_TYPE_LABELS);

// One row per assessment category, scored from the student's latest result of that type.
export function AssessmentProfile({ items }) {
  const rows = TYPES.map((type) => ({
    type,
    label: ASSESSMENT_TYPE_LABELS[type],
    result: items.find((item) => item.type === type),
  }));
  const latestSummary = items[0]?.summary;

  return (
    <SectionCard title="Assessment profile" description="Your latest score in each category">
      {rows.every((row) => !row.result) ? (
        <EmptyState
          title="No assessments yet"
          description="Your counsellor will record your first psychometric assessment here."
        />
      ) : (
        <div className="space-y-4">
          {rows.map(({ type, label, result }) => (
            <div key={type} className="flex items-center gap-3">
              <span className="w-[88px] shrink-0 text-[11.5px] text-muted-foreground">{label}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${result ? Math.max(4, Math.min(100, result.score || 0)) : 0}%` }}
                />
              </span>
              <span className="w-8 shrink-0 text-right font-heading text-[13px] font-semibold">
                {result?.score ?? "—"}
              </span>
            </div>
          ))}
        </div>
      )}
      {latestSummary && (
        <p className="mt-4 border-t border-border/70 pt-3 text-[11.5px] leading-relaxed text-muted-foreground">
          {latestSummary}
        </p>
      )}
    </SectionCard>
  );
}