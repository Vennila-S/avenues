import { useAdmin } from "@/components/admin/AdminProvider";
import { Empty } from "@/components/client/ui";
import { COHORT_LABEL } from "@/lib/admin-model";

const HEAD = [
  "Reference",
  "Student",
  "Institution",
  "Cohort",
  "Counsellor reference",
  "Individual status",
  "Group participation",
  "Guidance",
  "Pathway plan",
  "Follow-up",
];

export function CounsellingRecords() {
  const { students } = useAdmin();
  if (students.length === 0) {
    return <Empty title="No student records match the selected filters." description="Adjust the filters to see counselling records." />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left" style={{ minWidth: 1080 }}>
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
              <td className="border-b border-border/60 px-3 py-2 text-[11px] font-medium">{student.ref}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.name}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.institution}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">{COHORT_LABEL[student.cohort] || "—"}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px]">{student.counsellor_ref || "Not assigned"}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.counselling_status).replace(/_/g, " ")}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.group_status).replace(/_/g, " ")}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.guidance_status).replace(/_/g, " ")}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.pathway_status).replace(/_/g, " ")}</td>
              <td className="border-b border-border/60 px-3 py-2 text-[11px] capitalize">{String(student.follow_up_status).replace(/_/g, " ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}