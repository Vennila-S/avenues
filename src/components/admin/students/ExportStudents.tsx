import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useAdmin } from "@/components/admin/AdminProvider";
import { downloadBtn } from "@/components/client/ui";
import { downloadCsv, downloadExcel } from "@/lib/client-export";
import { filtersSummary, COHORT_LABEL, GENDER_LABEL, CATEGORY_LABEL } from "@/lib/admin-model";
import { formatDate } from "@/lib/format";
import { downloadTablePdf } from "@/lib/reportExports";

const COLUMNS = [
  { key: "ref", label: "Student reference" },
  { key: "name", label: "Student name" },
  { key: "institution", label: "Institution" },
  { key: "district", label: "District" },
  { key: "block", label: "Block" },
  { key: "category", label: "Institution category" },
  { key: "gender", label: "Gender" },
  { key: "grade", label: "Class / year" },
  { key: "cohort", label: "Cohort" },
  { key: "registered", label: "Registered on" },
  { key: "registration", label: "Registration status" },
  { key: "verification", label: "Verification status" },
  { key: "assessment", label: "Assessment status" },
  { key: "quality", label: "Data quality status" },
  { key: "updated", label: "Last updated" },
];

export function ExportStudents() {
  const { students, filters, dataset } = useAdmin();

  const rows = students.map((student) => {
    const category = student.institution_category || student.category;
    return {
      ref: student.student_ref || student.ref,
      name: student.full_name || student.name,
      institution: student.institution,
      district: student.district,
      block: student.block,
      category: CATEGORY_LABEL[category] || category,
      gender: GENDER_LABEL[student.gender] || student.gender,
      grade: student.grade || "",
      cohort: COHORT_LABEL[student.cohort] || student.cohort,
      registration: String(student.registration_status).replace(/_/g, " "),
      verification: student.verification_label,
      assessment: String(student.assessment_status).replace(/_/g, " "),
      quality: String(student.quality.status).replace(/_/g, " "),
      registered: student.registered_on || student.registration_date
        ? formatDate(student.registered_on || student.registration_date, "d MMM yyyy")
        : "",
      updated: student.last_updated ? formatDate(student.last_updated, "d MMM yyyy") : "",
    };
  });

  const annexure = { name: "Student records", columns: COLUMNS, rows, level: "Student record" };
  const meta = [
    ["Report", "Student records (permitted export)"],
    ["Assigned scope", dataset.scope.label],
    ["Applied filters", filtersSummary(filters)],
    ["Records", String(rows.length)],
    ["Generated", new Date().toLocaleString("en-IN", { hour12: false })],
    ["Confidentiality", "No counselling notes, safeguarding records or assessment responses are included."],
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => downloadExcel("Student records", annexure, meta)} className={downloadBtn.excel}>
        <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
        Excel
      </button>
      <button type="button" onClick={() => downloadCsv("Student records", annexure, meta)} className={downloadBtn.csv}>
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        CSV
      </button>
      <button
        type="button"
        onClick={() =>
          downloadTablePdf(
            "Student records",
            "Student records",
            filtersSummary(filters),
            COLUMNS,
            rows,
            meta,
          )
        }
        className={downloadBtn.pdf}
      >
        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
        PDF
      </button>
    </div>
  );
}

export const studentExportColumns = COLUMNS;
