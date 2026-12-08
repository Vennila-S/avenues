import { Link } from "@/lib/router";
import { ArrowRight } from "lucide-react";
import { Panel, Bar, Chip } from "@/components/counsellor/ui";
import { pct } from "@/lib/counsellor";

export function AssessmentPanel({ assessment }) {
  const rows = [
    { label: "Assigned", value: assessment.assigned, tone: "info" },
    { label: "Completed", value: assessment.completed, tone: "positive" },
    { label: "Pending", value: assessment.pending, tone: "caution" },
    { label: "Reports reviewed", value: assessment.reviewed, tone: "ember" },
  ];

  return (
    <Panel
      eyebrow="Assessment"
      title="Assessment progress"
      description="Completion, review and the exceptions that need a follow-up call."
      action={
        <Link
          to="/counsellor/students"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
        >
          Open caseload <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        {rows.map((row) => (
          <div key={row.label}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{row.label}</p>
            <p className="mt-0.5 font-heading text-[19px] font-semibold tabular-nums">{row.value}</p>
            <Bar value={pct(row.value, Math.max(assessment.assigned, 1))} tone={row.tone} className="mt-1.5" />
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-2 border-t border-border pt-3">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11.5px] font-medium">Completion exceptions</p>
          <Chip tone={assessment.exceptions.length ? "caution" : "positive"}>
            {assessment.exceptions.length}
          </Chip>
        </div>
        {assessment.exceptions.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">
            No assessment has been sitting unstarted beyond its window.
          </p>
        ) : (
          <ul className="space-y-1">
            {assessment.exceptions.slice(0, 3).map((student) => (
              <li key={student.id}>
                <Link
                  to="/counsellor/students/$studentRef"
                  params={{ studentRef: student.student_ref || student.id }}
                  className="flex items-center justify-between gap-2 text-[11.5px] hover:text-primary"
                >
                  <span className="truncate">{student.full_name}</span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">assigned</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[10.5px] leading-snug text-muted-foreground">
          {assessment.reportsUnopened.length} student(s) have not opened their report — consider walking them through it in
          the next session.
        </p>
      </div>
    </Panel>
  );
}