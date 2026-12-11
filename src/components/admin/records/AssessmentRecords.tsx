import { useAdmin } from "@/components/admin/AdminProvider";
import { CardTable } from "@/components/common/CardTable";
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
    <div className="px-1 py-1 sm:px-2">
      <CardTable minWidth={900}>
        <thead>
          <tr>
            {HEAD.map((label) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <td className="font-semibold text-[#4A2410]">{student.student_ref || student.ref}</td>
              <td className="font-semibold text-[#4A2410]">{student.full_name || student.name}</td>
              <td>{student.institution}</td>
              <td>{COHORT_LABEL[student.cohort] || "—"}</td>
              <td className="capitalize">{String(student.assessment_status).replace(/_/g, " ")}</td>
              <td>{student.assessment_completed_on ? formatDate(student.assessment_completed_on, "d MMM yyyy") : "—"}</td>
              <td>{student.report_available ? "Generated" : "Not generated"}</td>
              <td>{student.profile || student.interest_cluster || "Not recorded"}</td>
            </tr>
          ))}
        </tbody>
      </CardTable>
    </div>
  );
}
