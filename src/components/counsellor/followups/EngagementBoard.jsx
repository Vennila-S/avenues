import { Link } from "@/lib/router";
import { Chip, EmptyRow, Panel } from "@/components/counsellor/ui";
import { cohortShort, fmtDate, labelFor, toneFor } from "@/lib/counsellor";

export function EngagementBoard({ students }) {
  const notOpened = students.filter((student) => student.assessment_status !== "not_assigned" && !student.report_viewed);
  const dormant = students.filter((student) => student.engagement_status === "dormant");

  return (
    <div className="space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Report not opened</p>
          <p className="mt-1 font-heading text-[22px] font-semibold tabular-nums text-amber-700">{notOpened.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Dormant engagement</p>
          <p className="mt-1 font-heading text-[22px] font-semibold tabular-nums text-rose-700">{dormant.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Active students</p>
          <p className="mt-1 font-heading text-[22px] font-semibold tabular-nums text-emerald-700">
            {students.filter((student) => student.engagement_status === "active").length}
          </p>
        </div>
      </div>

      <Panel
        eyebrow="Digital engagement"
        title="Student platform activity"
        description="Only programme-relevant engagement is shown. Personal browsing history is never displayed."
      >
        {students.length === 0 ? (
          <EmptyRow title="No students in your caseload" description="Engagement appears once students are assigned to you." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-border bg-secondary/40 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th className="px-3 py-2 font-semibold">Student</th>
                  <th className="px-3 py-2 font-semibold">Cohort</th>
                  <th className="px-3 py-2 font-semibold">Report opened</th>
                  <th className="px-3 py-2 font-semibold">Last platform activity</th>
                  <th className="px-3 py-2 font-semibold">Last counsellor contact</th>
                  <th className="px-3 py-2 font-semibold">Engagement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-secondary/30">
                    <td className="px-3 py-2">
                      <Link
                        to="/counsellor/students/$studentRef"
                        params={{ studentRef: student.student_ref || student.id }}
                        className="text-[11.5px] font-medium hover:text-primary"
                      >
                        {student.full_name}
                      </Link>
                      <p className="text-[9.5px] text-muted-foreground">{student.student_ref}</p>
                    </td>
                    <td className="px-3 py-2 text-[10.5px]">{cohortShort(student.cohort)}</td>
                    <td className="px-3 py-2 text-[10.5px]">
                      {student.report_viewed ? "Yes" : <span className="text-amber-700">Not yet</span>}
                    </td>
                    <td className="px-3 py-2 text-[10.5px] tabular-nums text-muted-foreground">
                      {fmtDate(student.last_platform_activity)}
                    </td>
                    <td className="px-3 py-2 text-[10.5px] tabular-nums text-muted-foreground">
                      {fmtDate(student.last_activity)}
                    </td>
                    <td className="px-3 py-2">
                      <Chip tone={toneFor(student.engagement_status)} dot>
                        {labelFor(student.engagement_status)}
                      </Chip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-[10px] leading-snug text-muted-foreground">
          Use this to spot students who completed an assessment but have not opened their report — a short walkthrough often
          re-engages them.
        </p>
      </Panel>
    </div>
  );
}