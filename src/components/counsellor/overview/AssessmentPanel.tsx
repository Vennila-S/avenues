import { Link } from "@/lib/router";
import { ArrowRight } from "lucide-react";
import { Panel, Chip } from "@/components/counsellor/ui";
import { InsetList, insetListRowClass } from "@/components/common/InsetList";
import { cn } from "@/lib/utils";

/** Compact exceptions strip — counts live in the KPI row, not repeated here. */
export function AssessmentPanel({ assessment }) {
  const exceptionCount = assessment.exceptions?.length || 0;
  const unopened = assessment.reportsUnopened?.length || 0;

  return (
    <Panel
      dense
      title="Assessment follow-ups"
      description="Exceptions only — completion counts are in the KPI strip above."
      action={
        <Link
          to="/counsellor/students"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Caseload <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      }
      bodyClassName="space-y-2.5 px-3 py-2.5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={exceptionCount ? "caution" : "positive"}>{exceptionCount} overdue start</Chip>
        <Chip tone={unopened ? "info" : "neutral"}>{unopened} report not opened</Chip>
      </div>

      {exceptionCount === 0 ? (
        <p className="text-[11.5px] leading-snug text-muted-foreground">
          No assessment sitting unstarted beyond its window.
        </p>
      ) : (
        <InsetList>
          {assessment.exceptions.slice(0, 4).map((student) => (
            <li key={student.id}>
              <Link
                to="/counsellor/students/$studentRef"
                params={{ studentRef: student.student_ref || student.id }}
                className={cn(insetListRowClass, "justify-between")}
              >
                <span className="truncate text-[12px] font-semibold text-[#4A2410]">{student.full_name}</span>
                <span className="shrink-0 text-[10px] font-medium text-[#B35D2D]">assigned →</span>
              </Link>
            </li>
          ))}
        </InsetList>
      )}

      {unopened > 0 && (
        <p className="text-[10.5px] leading-snug text-muted-foreground">
          Walk {unopened} student(s) through their report in the next session.
        </p>
      )}
    </Panel>
  );
}
