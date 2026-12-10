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
        <h3 className="font-heading text-[14px] font-semibold tracking-tight text-[#4A2410]">Journey stages</h3>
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
                className="avenues-surface relative flex w-[188px] shrink-0 flex-col overflow-hidden"
              >
                <span className="absolute inset-y-0 left-0 w-1 bg-[#B35D2D]" aria-hidden="true" />
                <header className="border-b border-[#B35D2D]/20 px-2.5 py-2.5 pl-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#4A2410]/70">
                      {stage.phase} · {step}
                    </span>
                    <Chip tone={stage.tone || "neutral"} className="px-1.5 py-0">
                      <span className="tabular-nums">{inStage.length}</span>
                    </Chip>
                  </div>
                  <h4 className="mt-1.5 font-heading text-[12.5px] font-semibold leading-snug tracking-tight text-[#4A2410]">
                    {stage.label}
                  </h4>
                  <p className="mt-1 min-h-[2.4rem] text-[10px] leading-snug text-muted-foreground">{stage.hint}</p>
                </header>

                <div
                  className={cn(
                    "avenues-inset-canvas flex min-h-[220px] flex-1 flex-col gap-2 p-2 pl-3",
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
                        className="avenues-inset-card block bg-white px-2.5 py-2 transition-shadow hover:shadow-[var(--surface-shadow)]"
                      >
                        <p className="truncate text-[11.5px] font-semibold leading-snug text-[#4A2410]">
                          {student.full_name}
                        </p>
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
