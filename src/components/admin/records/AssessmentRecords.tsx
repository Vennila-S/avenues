import { useAdmin } from "@/components/admin/AdminProvider";
import { Empty } from "@/components/client/ui";
import { COHORT_LABEL } from "@/lib/admin-model";
import { formatDate } from "@/lib/format";

const HEAD = ["Reference", "Student", "Institution", "Cohort", "Assessment", "Completed", "Report", "Career profile"];

export function AssessmentRecords() {
  const { students } = useAdmin();
  if (students.length === 0) {
    return <Empty title="No student records match the selected filters." description="Adjust the filters to see assessment records." />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left" style={{ minWidth: 900 }}>
        <thead>
          <tr>
            {HEAD.map((label) => (
              <th
                key={label}
                className="whitespace-nowrap border-b border-border px-3 py-2 text-[9.5px] font-semibold uppercase tracking-[0.13em] text-muted-foreground"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id} className="hover:bg-secondary/40">
              <td className="border-b border-border/60 px-3 py-2 text-[11px] font-medium">{student.student_ref || student.ref}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.full_name || student.name}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.institution}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">{COHORT_LABEL[student.cohort] || "—"}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.assessment_status).replace(/_/g, " ")}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">
                {student.assessment_completed_on ? formatDate(student.assessment_completed_on, "d MMM yyyy") : "—"}
              </td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.report_available ? "Generated" : "Not generated"}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.profile || student.interest_cluster || "Not recorded"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}