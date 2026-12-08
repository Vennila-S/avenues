import { SectionCard } from "@/components/common/SectionCard";
import { StatusPill } from "@/components/common/StatusPill";
import { EmptyState } from "@/components/common/EmptyState";
import { formatDate } from "@/lib/format";

const LABELS = { aptitude: "Aptitude", interest: "Interest", personality: "Personality", learning: "Learning" };

export function RecentAssessments({ items }) {
  const recent = items.slice(0, 6);

  return (
    <SectionCard title="Latest assessments" description="Most recently recorded results" bodyClassName="px-0 py-0">
      {recent.length === 0 ? (
        <div className="px-5 py-5">
          <EmptyState title="Nothing recorded" description="New assessments appear here as counsellors log them." />
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {recent.map((assessment) => (
            <li key={assessment.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{assessment.student_name}</p>
                <p className="text-[11.5px] text-muted-foreground">
                  {LABELS[assessment.type] || assessment.type} · {formatDate(assessment.taken_date, "d MMM")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-heading text-[13px] font-semibold tabular-nums">
                  {assessment.score ?? "—"}
                </span>
                <StatusPill value={assessment.band} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}