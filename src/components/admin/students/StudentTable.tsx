import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { CardTable, CardTableShell } from "@/components/common/CardTable";
import { Chip } from "@/components/client/ui";
import { QualityChip, VerificationChip } from "@/components/admin/bits";
import { COHORT_LABEL, needsCorrection, num, REGISTRATION_LABEL } from "@/lib/admin-model";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const REGISTRATION_TONE = {
  verified: "positive",
  submitted: "neutral",
  pending_verification: "info",
  returned: "caution",
  exception: "critical",
};

const COLUMNS = [
  { key: "ref", label: "Reference", sortable: true },
  { key: "name", label: "Student", sortable: true },
  { key: "institution", label: "Institution", sortable: true },
  { key: "block", label: "Block", sortable: true },
  { key: "category", label: "Category" },
  { key: "gender", label: "Gender" },
  { key: "grade", label: "Class / year" },
  { key: "cohort", label: "Cohort" },
  { key: "registration_date", label: "Registered", sortable: true },
  { key: "registration_status", label: "Registration" },
  { key: "verification", label: "Verification" },
  { key: "assessment_status", label: "Assessment" },
  { key: "quality", label: "Data quality", sortable: true },
  { key: "last_updated", label: "Last updated", sortable: true },
  { key: "action", label: "Action" },
];

const PAGE_SIZE = 20;

function sortValue(student, key) {
  if (key === "quality") return student.quality?.status;
  if (key === "ref") return student.student_ref || student.ref;
  if (key === "name") return student.full_name || student.name;
  if (key === "category") return student.institution_category || student.category;
  if (key === "registration_date") return student.registered_on || student.registration_date;
  return student[key];
}

export function StudentTable({ students, onOpen }) {
  const [sort, setSort] = useState({ key: "name", dir: "asc" });
  const [page, setPage] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [students]);

  const sorted = useMemo(() => {
    const rows = [...students];
    const direction = sort.dir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      const left = sortValue(a, sort.key);
      const right = sortValue(b, sort.key);
      return String(left || "").localeCompare(String(right || "")) * direction;
    });
    return rows;
  }, [students, sort]);

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = sorted.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  const toggleSort = (key) =>
    setSort((state) => ({ key, dir: state.key === key && state.dir === "asc" ? "desc" : "asc" }));

  if (sorted.length === 0) {
    return (
      <div className="avenues-empty-inset">
        <p className="font-heading text-[14px] font-semibold text-[#4A2410]">No student records match the selected filters.</p>
        <p className="mx-auto mt-1 max-w-sm text-[11.5px] leading-relaxed text-muted-foreground">
          Clear the filters to return to the full assigned scope, or search by student reference.
        </p>
      </div>
    );
  }

  return (
    <CardTableShell
      toolbar={
        <>
          <p className="text-[11px] text-muted-foreground">
            <span className="font-semibold text-[#4A2410]">{num(sorted.length)}</span> record
            {sorted.length === 1 ? "" : "s"} in scope
            <span className="mx-1.5 text-[#B35D2D]/40">|</span>
            Showing {current * PAGE_SIZE + 1}–{Math.min(sorted.length, (current + 1) * PAGE_SIZE)}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage(Math.max(0, current - 1))}
              disabled={current === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-[#B35D2D]/40 bg-white px-2 py-1 text-[10.5px] font-semibold text-[#4A2410] disabled:opacity-40"
            >
              <ChevronLeft className="h-3 w-3" aria-hidden="true" /> Previous
            </button>
            <span className="text-[10.5px] tabular-nums text-muted-foreground">
              Page {current + 1} of {pages}
            </span>
            <button
              type="button"
              onClick={() => setPage(Math.min(pages - 1, current + 1))}
              disabled={current >= pages - 1}
              className="inline-flex items-center gap-1 rounded-lg border border-[#B35D2D]/40 bg-white px-2 py-1 text-[10.5px] font-semibold text-[#4A2410] disabled:opacity-40"
            >
              Next <ChevronRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </>
      }
      footer={
        <>
          <p>Records are limited to your assigned scope. Click a heading to sort.</p>
          <div className="flex items-center gap-1">
            {sort.dir === "asc" ? <ArrowUp className="h-3 w-3" aria-hidden="true" /> : <ArrowDown className="h-3 w-3" aria-hidden="true" />}
            Sorted by {COLUMNS.find((column) => column.key === sort.key)?.label || "Student"}
          </div>
        </>
      }
    >
      <CardTable minWidth={1320}>
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column.key}>
                {column.sortable ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(column.key)}
                    className={cn(
                      "inline-flex items-center gap-1 uppercase tracking-[0.13em]",
                      sort.key === column.key ? "text-[#4A2410]" : "hover:text-[#4A2410]",
                    )}
                  >
                    {column.label}
                    {sort.key === column.key &&
                      (sort.dir === "asc" ? (
                        <ArrowUp className="h-2.5 w-2.5" aria-hidden="true" />
                      ) : (
                        <ArrowDown className="h-2.5 w-2.5" aria-hidden="true" />
                      ))}
                  </button>
                ) : (
                  column.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((student) => (
            <tr key={student.id}>
              <td className="whitespace-nowrap font-semibold text-[#4A2410]">{student.student_ref || student.ref || "—"}</td>
              <td className="min-w-[170px]">
                <button type="button" onClick={() => onOpen(student)} className="text-left font-semibold text-[#4A2410] hover:text-primary">
                  {student.full_name || student.name || "Unnamed record"}
                </button>
                {student.quality.missing.length > 0 && (
                  <p className="text-[10px] text-amber-700">Missing: {student.quality.missing.join(", ")}</p>
                )}
              </td>
              <td className="min-w-[200px]">{student.institution || "—"}</td>
              <td>{student.block || "—"}</td>
              <td className="whitespace-nowrap capitalize">
                {String(student.institution_category || student.category || "").replace(/_/g, " ") || "—"}
              </td>
              <td className="capitalize">{String(student.gender).replace(/_/g, " ")}</td>
              <td className="whitespace-nowrap">{student.grade || "—"}</td>
              <td className="whitespace-nowrap">{COHORT_LABEL[student.cohort] || "—"}</td>
              <td className="whitespace-nowrap">
                {(student.registered_on || student.registration_date)
                  ? formatDate(student.registered_on || student.registration_date, "d MMM yyyy")
                  : "—"}
              </td>
              <td>
                <Chip tone={REGISTRATION_TONE[student.registration_status] || "neutral"}>
                  {REGISTRATION_LABEL[student.registration_status] || String(student.registration_status).replace(/_/g, " ")}
                </Chip>
              </td>
              <td>
                <VerificationChip student={student} />
              </td>
              <td className="whitespace-nowrap capitalize">{String(student.assessment_status).replace(/_/g, " ")}</td>
              <td>
                <QualityChip status={student.quality.status} />
              </td>
              <td className="whitespace-nowrap">
                {student.last_updated ? formatDate(student.last_updated, "d MMM yyyy") : "—"}
              </td>
              <td>
                <button
                  type="button"
                  onClick={() => onOpen(student)}
                  className={cn(
                    "rounded-lg border px-2 py-1 text-[10.5px] font-semibold",
                    needsCorrection(student)
                      ? "border-amber-300 bg-amber-50 text-amber-950 hover:border-amber-400"
                      : "border-[#B35D2D]/40 bg-[#FFF8F0] text-[#4A2410] hover:border-[#B35D2D]",
                  )}
                >
                  {needsCorrection(student) ? "Correct" : "Review"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </CardTable>
    </CardTableShell>
  );
}
