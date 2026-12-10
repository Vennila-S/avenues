import { Link } from "@/lib/router";
import { Chip } from "@/components/counsellor/ui";
import { JOURNEY_STAGES, cohortShort, journeyIndex } from "@/lib/counsellor";
import { cn } from "@/lib/utils";

// Tracking audit — every student lands in exactly one stage so nobody is silently left behind.
export function JourneyBoard({ students }) {
  const stageBuckets = JOURNEY_STAGES.map((stage, index) => ({
    stage,
    index,
    students: students
      .filter((student) => journeyIndex(student.journey_stage) === journeyIndex(stage.key))
      .slice()
      .sort((a, b) => String(a.full_name || "").localeCompare(String(b.full_name || ""))),
  }));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h3 className="font-heading text-[14px] font-semibold tracking-tight">Journey stages</h3>
        <Chip tone="info" dot className="text-[10px]">
          {students.length}
        </Chip>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-[1280px] gap-2.5">
          {stageBuckets.map(({ stage, index, students: inStage }) => {
            const step = String(index + 1).padStart(2, "0");
            const empty = inStage.length === 0;
            return (
              <article
                key={stage.key}
                className="flex w-[188px] shrink-0 flex-col overflow-hidden rounded-[1.05rem] border border-border/90 bg-card shadow-[var(--surface-shadow-sm)]"
              >
                <header className="border-b border-border/70 bg-secondary/25 px-2.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {stage.phase} · {step}
                    </span>
                    <Chip tone={stage.tone || "neutral"} className="px-1.5 py-0">
                      <span className="tabular-nums">{inStage.length}</span>
                    </Chip>
                  </div>
                  <h4 className="mt-1.5 font-heading text-[12.5px] font-semibold leading-snug tracking-tight">
                    {stage.label}
                  </h4>
                  <p className="mt-1 min-h-[2.4rem] text-[10px] leading-snug text-muted-foreground">{stage.hint}</p>
                </header>

                <div
                  className={cn(
                    "flex min-h-[220px] flex-1 flex-col gap-1.5 p-2",
                    empty && "items-center justify-center",
                  )}
                >
                  {empty ? (
                    <p className="px-2 text-center text-[10.5px] leading-snug text-muted-foreground/80">
                      No students at this stage
                    </p>
                  ) : (
                    inStage.map((student) => (
                      <Link
                        key={student.id}
                        to="/counsellor/students/$studentRef"
                        params={{ studentRef: student.student_ref || student.id }}
                        className="block rounded-xl border border-border/80 bg-card px-2 py-1.5 shadow-[var(--surface-shadow-sm)] transition-colors hover:border-primary/40 hover:bg-secondary/35"
                      >
                        <p className="truncate text-[11.5px] font-medium leading-snug">{student.full_name}</p>
                        <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                          {cohortShort(student.cohort)}
                          {student.student_ref ? ` · ${student.student_ref}` : ""}
                        </p>
                      </Link>
                    ))
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
