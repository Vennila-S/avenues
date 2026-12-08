import { Link } from "@/lib/router";
import { Chip } from "@/components/counsellor/ui";
import { JOURNEY_STAGES, cohortShort, journeyIndex } from "@/lib/counsellor";

// Every student's journey stage, so nobody is silently left behind.
export function JourneyBoard({ students }) {
  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-[980px] gap-2.5">
        {JOURNEY_STAGES.map((stage) => {
          const inStage = students.filter((student) => journeyIndex(student.journey_stage) === journeyIndex(stage.key));
          return (
            <div key={stage.key} className="w-[168px] shrink-0">
              <div className="rounded-t-lg border border-b-0 border-border bg-secondary/50 px-2.5 py-2">
                <p className="text-[10.5px] font-semibold leading-tight">{stage.label}</p>
                <p className="mt-0.5 text-[9.5px] tabular-nums text-muted-foreground">{inStage.length} students</p>
              </div>
              <div className="min-h-[180px] space-y-1.5 rounded-b-lg border border-border bg-card p-1.5">
                {inStage.length === 0 && (
                  <p className="px-1 py-2 text-[10px] text-muted-foreground/70">No student at this stage</p>
                )}
                {inStage.map((student) => (
                  <Link
                    key={student.id}
                    to="/counsellor/students/$studentRef"
                    params={{ studentRef: student.student_ref || student.id }}
                    className="block rounded-md border border-border/80 px-2 py-1.5 transition-colors hover:border-primary/40 hover:bg-secondary/40"
                  >
                    <p className="truncate text-[11px] font-medium">{student.full_name}</p>
                    <p className="truncate text-[9.5px] text-muted-foreground">{cohortShort(student.cohort)}</p>
                    {student.profile_mixed && (
                      <Chip tone="violet" className="mt-1">
                        Mixed profile
                      </Chip>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}