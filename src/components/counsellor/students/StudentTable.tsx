import { Link } from "@/lib/router";
import { ArrowUpRight } from "lucide-react";
import { Chip } from "@/components/counsellor/ui";
import { cohortShort, fmtDate, journeyLabel, labelFor, toneFor } from "@/lib/counsellor";
import { effectiveMacroOf } from "@/lib/macroProfiling";

const TH = "px-3 py-2 text-left text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground";

function StatusCell({ value, fallback = "—" }) {
  if (!value) return <span className="text-[11px] text-muted-foreground">{fallback}</span>;
  return (
    <Chip tone={toneFor(value)} dot>
      {labelFor(value)}
    </Chip>
  );
}

export function StudentTable({ students }) {
  if (students.length === 0) {
    return (
      <div className="px-4 py-8 text-center">
        <p className="font-heading text-[13px] font-semibold">No students match these filters</p>
        <p className="mx-auto mt-1 max-w-sm text-[11.5px] text-muted-foreground">
          Clear a filter to widen the caseload, or check the institution and cohort selections.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1080px] border-collapse text-left">
        <thead>
          <tr className="border-b border-border bg-secondary/40">
            <th className={TH}>Student</th>
            <th className={TH}>Institution</th>
            <th className={TH}>Profile</th>
            <th className={TH}>Assessment</th>
            <th className={TH}>Group</th>
            <th className={TH}>Referral</th>
            <th className={TH}>Guidance</th>
            <th className={TH}>Follow-up</th>
            <th className={TH}>Last activity</th>
            <th className={TH} aria-label="Open" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {students.map((student) => (
            <tr key={student.id} className="group transition-colors hover:bg-secondary/30">
              <td className="px-3 py-2.5">
                <Link
                  to="/counsellor/students/$studentRef"
                  params={{ studentRef: student.student_ref || student.id }}
                  className="block text-[12px] font-medium hover:text-primary"
                >
                  {student.full_name}
                </Link>
                <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className="tabular-nums">{student.student_ref || "No reference"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{cohortShort(student.cohort)}</span>
                </p>
                <p className="mt-0.5 text-[9.5px] text-muted-foreground/80">{journeyLabel(student.journey_stage)}</p>
              </td>
              <td className="px-3 py-2.5">
                <p className="max-w-[180px] truncate text-[11.5px]">{student.school || "—"}</p>
                <p className="text-[10px] text-muted-foreground">
                  {student.grade || "—"} · {student.block || "—"}
                </p>
              </td>
              <td className="px-3 py-2.5">
                {(() => {
                  const macro = effectiveMacroOf(student);
                  return (
                    <>
                      <p className="text-[11.5px] font-medium">{macro ? macro.shortLabel : "—"}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {student.interest_cluster || "Cluster not classified"}
                      </p>
                    </>
                  );
                })()}
              </td>
              <td className="px-3 py-2.5">
                <StatusCell value={student.assessment_status} />
              </td>
              <td className="px-3 py-2.5">
                <StatusCell value={student.group_status} />
              </td>
              <td className="px-3 py-2.5">
                <StatusCell value={student.referral_status === "none" ? "" : student.referral_status} fallback="None" />
              </td>
              <td className="px-3 py-2.5">
                {student.cohort === "ix_x" ? (
                  <Chip tone="info">Stream exploration</Chip>
                ) : (
                  <StatusCell value={student.pathway_status} />
                )}
              </td>
              <td className="px-3 py-2.5">
                <StatusCell value={student.follow_up_status === "none" ? "" : student.follow_up_status} fallback="None" />
              </td>
              <td className="px-3 py-2.5 text-[10.5px] tabular-nums text-muted-foreground">
                {student.last_activity ? fmtDate(student.last_activity) : "—"}
              </td>
              <td className="px-3 py-2.5 text-right">
                <Link
                  to="/counsellor/students/$studentRef"
                  params={{ studentRef: student.student_ref || student.id }}
                  aria-label={`Open ${student.full_name}`}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors group-hover:border-primary/50 group-hover:text-primary"
                >
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}