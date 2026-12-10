import { Link } from "@/lib/router";
import { ArrowUpRight } from "lucide-react";
import { Chip } from "@/components/counsellor/ui";
import { cohortShort, fmtDate, journeyLabel, labelFor, toneFor } from "@/lib/counsellor";
import { effectiveMacroOf } from "@/lib/macroProfiling";

const TH = "px-2.5 py-1.5 text-left text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

function StatusCell({ value, fallback = "—" }) {
  if (!value) return <span className="text-[10.5px] text-muted-foreground">{fallback}</span>;
  return (
    <Chip tone={toneFor(value)} dot className="px-1.5 py-0 text-[10px]">
      {labelFor(value)}
    </Chip>
  );
}

export function StudentTable({ students }) {
  if (students.length === 0) {
    return (
      <div className="px-4 py-8 text-center">
        <p className="font-heading text-[13px] font-semibold">No students match</p>
        <p className="mx-auto mt-1 max-w-sm text-[11px] text-muted-foreground">Clear a filter to widen the list.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#B35D2D]/20 bg-[#FFF1E1]/70">
            <th className={TH}>Student</th>
            <th className={TH}>Institution</th>
            <th className={TH}>Profile</th>
            <th className={TH}>Assessment</th>
            <th className={TH}>Group</th>
            <th className={TH}>1:1</th>
            <th className={TH}>Guidance</th>
            <th className={TH}>Follow-up</th>
            <th className={TH}>Last act.</th>
            <th className={TH} aria-label="Open" />
          </tr>
        </thead>
        <tbody className="divide-y divide-[#B35D2D]/15 bg-white">
          {students.map((student) => {
            const macro = effectiveMacroOf(student);
            return (
              <tr key={student.id} className="group bg-white transition-colors hover:bg-[#FFF8F0]">
                <td className="px-2.5 py-2">
                  <Link
                    to="/counsellor/students/$studentRef"
                    params={{ studentRef: student.student_ref || student.id }}
                    className="block text-[11.5px] font-semibold text-[#4A2410] hover:text-primary"
                  >
                    {student.full_name}
                  </Link>
                  <p className="mt-0.5 text-[10px] tabular-nums text-muted-foreground">
                    {student.student_ref || "—"} · {cohortShort(student.cohort)}
                  </p>
                </td>
                <td className="px-2.5 py-2">
                  <p className="max-w-[160px] truncate text-[11px]">{student.school || "—"}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {student.grade || "—"}
                    {student.block ? ` · ${student.block}` : ""}
                  </p>
                </td>
                <td className="px-2.5 py-2">
                  <p className="max-w-[140px] truncate text-[11px] font-medium">
                    {macro?.label || "—"}
                  </p>
                  <p className="max-w-[140px] truncate text-[10px] text-muted-foreground">
                    {student.interest_cluster || journeyLabel(student.journey_stage)}
                  </p>
                </td>
                <td className="px-2.5 py-2">
                  <StatusCell value={student.assessment_status} />
                </td>
                <td className="px-2.5 py-2">
                  <StatusCell value={student.group_status} />
                </td>
                <td className="px-2.5 py-2">
                  <StatusCell value={student.referral_status === "none" ? "" : student.referral_status} fallback="—" />
                </td>
                <td className="px-2.5 py-2">
                  {student.cohort === "ix_x" ? (
                    <Chip tone="info" className="px-1.5 py-0 text-[10px]">
                      Stream
                    </Chip>
                  ) : (
                    <StatusCell value={student.pathway_status} />
                  )}
                </td>
                <td className="px-2.5 py-2">
                  <StatusCell value={student.follow_up_status === "none" ? "" : student.follow_up_status} fallback="—" />
                </td>
                <td className="px-2.5 py-2 text-[10px] tabular-nums text-muted-foreground">
                  {student.last_activity ? fmtDate(student.last_activity) : "—"}
                </td>
                <td className="px-2.5 py-2 text-right">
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
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
