"use client";

import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf, type ExportColumn } from "@/lib/reportExports";

type ReportType =
  | "registration"
  | "verification"
  | "programme_base"
  | "under_review"
  | "pending"
  | "retakes"
  | "district"
  | "institution"
  | "class"
  | "duplicates"
  | "bulk_history";

const REPORT_DEFS: Array<{ key: ReportType; label: string; desc: string }> = [
  { key: "registration", label: "Registration Base Report", desc: "All submitted registrations matching active filters" },
  { key: "verification", label: "Verification Status Report", desc: "Verification decisions, ID docs attached and reviewer notes" },
  { key: "programme_base", label: "Programme Base (Verified) Report", desc: "Only M&E-verified students cleared into Programme Base" },
  { key: "under_review", label: "Under M&E Review Report", desc: "Records currently marked Under M&E Review or Resubmitted" },
  { key: "pending", label: "Pending & Returned Report", desc: "Submitted, under review, resubmitted & returned records" },
  { key: "retakes", label: "Retake Requests Report", desc: "Student assessment retake requests, M&E remarks & issued codes" },
  { key: "district", label: "District-wise Summary Report", desc: "Aggregated Registration Base vs Programme Base per district" },
  { key: "institution", label: "Institution-wise Summary Report", desc: "Aggregated verification coverage per school/college" },
  { key: "class", label: "Class-wise Coverage Report", desc: "Coverage breakdown across Classes IX–XII and College" },
  { key: "duplicates", label: "Duplicate & Discrepancy Report", desc: "Flagged duplicates, returned records and data quality exceptions" },
  { key: "bulk_history", label: "Bulk Upload & Failed Import History", desc: "Spreadsheet import batches, duplicates and error counts" },
];

export default function MeCoverageView() {
  const { students, retakeRequests, batches, counts } = useMe();
  const [reportType, setReportType] = useState<ReportType>("registration");
  const [query, setQuery] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [blockFilter, setBlockFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const districts = [...new Set(students.map((s) => s.district).filter(Boolean))].sort();
  const blocks = [...new Set(students.map((s) => s.block).filter(Boolean))].sort();
  const schools = [...new Set(students.map((s) => s.school).filter(Boolean))].sort();
  const categories = [...new Set(students.map((s) => s.institution_category).filter(Boolean))].sort();
  const grades = [...new Set(students.map((s) => s.grade).filter(Boolean))].sort();

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      const targetDate = String(statusFilter === "verified" ? s.verified_on || s.registered_on : s.registered_on || "").slice(0, 10);
      const qOk = !q || `${s.full_name} ${s.student_ref} ${s.email} ${s.school} ${s.district} ${s.block}`.toLowerCase().includes(q);
      const dOk = districtFilter === "all" || s.district === districtFilter;
      const bOk = blockFilter === "all" || s.block === blockFilter;
      const scOk = schoolFilter === "all" || s.school === schoolFilter;
      const catOk = categoryFilter === "all" || s.institution_category === categoryFilter;
      const gOk = gradeFilter === "all" || s.grade === gradeFilter;
      const stOk = statusFilter === "all" || s.registration_status === statusFilter;
      const fOk = !dateFrom || targetDate >= dateFrom;
      const tOk = !dateTo || targetDate <= dateTo;
      return qOk && dOk && bOk && scOk && catOk && gOk && stOk && fOk && tOk;
    });
  }, [students, query, districtFilter, blockFilter, schoolFilter, categoryFilter, gradeFilter, statusFilter, dateFrom, dateTo]);

  const reportDataset = useMemo<{ columns: ExportColumn[]; rows: Record<string, any>[] }>(() => {
    const buildGrouped = (key: "district" | "school" | "grade", label: string) => {
      const grouped = Object.entries(
        filteredStudents.reduce((acc: Record<string, { reg: number; prog: number; pending: number; returned: number }>, row) => {
          const k = row[key] || "Unspecified";
          if (!acc[k]) acc[k] = { reg: 0, prog: 0, pending: 0, returned: 0 };
          acc[k].reg += 1;
          if (row.registration_status === "verified") acc[k].prog += 1;
          else if (["submitted", "pending_verification"].includes(row.registration_status)) acc[k].pending += 1;
          else acc[k].returned += 1;
          return acc;
        }, {}),
      ).map(([name, val]) => ({
        group: name,
        reg_base: val.reg,
        prog_base: val.prog,
        pending: val.pending,
        returned_exc: val.returned,
        rate: `${val.reg ? Math.round((val.prog / val.reg) * 100) : 0}%`,
      }));
      return {
        columns: [
          { key: "group", label },
          { key: "reg_base", label: "Registration Base" },
          { key: "prog_base", label: "Programme Base" },
          { key: "pending", label: "Pending" },
          { key: "returned_exc", label: "Returned / Exc" },
          { key: "rate", label: "Verification %" },
        ],
        rows: grouped,
      };
    };

    if (reportType === "district") return buildGrouped("district", "District");
    if (reportType === "institution") return buildGrouped("school", "Institution");
    if (reportType === "class") return buildGrouped("grade", "Class / Grade");

    if (reportType === "retakes") {
      const matchedRefs = new Set(filteredStudents.map((s) => s.student_ref));
      const q = query.trim().toLowerCase();
      return {
        columns: [
          { key: "request_ref", label: "Request Ref" },
          { key: "student_ref", label: "Student Ref" },
          { key: "student_name", label: "Student Name" },
          { key: "institution", label: "Institution" },
          { key: "previous_attempt", label: "Prior Attempt" },
          { key: "status", label: "Approval Status" },
          { key: "issued_code", label: "Issued Code" },
          { key: "remarks", label: "M&E Remarks" },
        ],
        rows: retakeRequests.filter((r) => {
          const dt = String(r.requested_at || r.reviewed_at || "").slice(0, 10);
          const refOk = matchedRefs.has(r.student_ref) || !q || `${r.student_name} ${r.student_ref} ${r.request_ref} ${r.remarks || ""}`.toLowerCase().includes(q);
          const fOk = !dateFrom || !dt || dt >= dateFrom;
          const tOk = !dateTo || !dt || dt <= dateTo;
          return matchedRefs.has(r.student_ref) && refOk && fOk && tOk;
        }),
      };
    }

    if (reportType === "bulk_history") {
      const q = query.trim().toLowerCase();
      return {
        columns: [
          { key: "batch_id", label: "Batch ID" },
          { key: "file_name", label: "File Name" },
          { key: "total", label: "Total Rows" },
          { key: "imported", label: "Imported" },
          { key: "duplicates", label: "Duplicates" },
          { key: "failed", label: "Failed" },
          { key: "uploaded_by", label: "Uploaded By" },
          { key: "uploaded_at", label: "Uploaded At" },
        ],
        rows: batches
          .filter((b) => {
            const dt = String(b.uploaded_at || "").slice(0, 10);
            const qOk = !q || `${b.batch_id} ${b.file_name} ${b.uploaded_by}`.toLowerCase().includes(q);
            const fOk = !dateFrom || !dt || dt >= dateFrom;
            const tOk = !dateTo || !dt || dt <= dateTo;
            return qOk && fOk && tOk;
          })
          .map((b) => ({ ...b, uploaded_at: String(b.uploaded_at || "").slice(0, 10) })),
      };
    }

    const baseStudentRows = filteredStudents.filter((s) => {
      if (reportType === "programme_base") return s.registration_status === "verified";
      if (reportType === "under_review") return s.registration_status === "pending_verification" || s.registration_status === "resubmitted";
      if (reportType === "pending") return s.registration_status !== "verified";
      if (reportType === "duplicates") return s.registration_status === "exception" || s.registration_status === "returned" || Boolean(s.duplicate_of);
      return true;
    });

    return {
      columns: [
        { key: "student_ref", label: "Reg Ref" },
        { key: "full_name", label: "Student Name" },
        { key: "school", label: "Institution" },
        { key: "district", label: "District" },
        { key: "grade", label: "Class" },
        { key: "registration_status", label: "Status" },
        { key: "id_doc", label: "ID Document" },
        { key: "registered_on", label: "Registered On" },
      ],
      rows: baseStudentRows.map((s) => ({
        student_ref: s.student_ref,
        full_name: s.full_name,
        school: s.school,
        district: s.district,
        grade: s.grade,
        registration_status: s.registration_status,
        id_doc: s.id_document ? `${s.id_document.type}: ${s.id_document.name}` : "Not uploaded",
        registered_on: s.registered_on,
      })),
    };
  }, [reportType, filteredStudents, batches, retakeRequests, query, dateFrom, dateTo]);

  const currentDef = REPORT_DEFS.find((r) => r.key === reportType)!;
  const pagedRows = reportDataset.rows.slice((page - 1) * pageSize, page * pageSize);

  const exportMeta: Array<[string, string]> = [
    ["Report Type", currentDef.label],
    ["District Filter", districtFilter],
    ["Block Filter", blockFilter],
    ["Institution Filter", schoolFilter],
    ["Class Filter", gradeFilter],
    ["Status Filter", statusFilter],
    ["Total Matching Rows", String(reportDataset.rows.length)],
  ];

  function handleExport(kind: "csv" | "excel" | "pdf") {
    const slug = `avenues-me-${reportType}-report`;
    if (kind === "csv") {
      downloadTableCsv(slug, reportDataset.columns, reportDataset.rows, exportMeta);
      toast.success(`Exported ${currentDef.label} as CSV`);
    } else if (kind === "excel") {
      downloadTableExcel(slug, currentDef.label, reportDataset.columns, reportDataset.rows, exportMeta);
      toast.success(`Exported ${currentDef.label} as Excel (.xls)`);
    } else {
      downloadTablePdf(slug, currentDef.label, currentDef.desc, reportDataset.columns, reportDataset.rows, exportMeta);
      toast.success(`Exported ${currentDef.label} as PDF`);
    }
  }

  const instGrouped = Object.entries(
    filteredStudents.reduce((acc: Record<string, { reg: number; prog: number }>, row) => {
      const k = row.school || "Unspecified";
      if (!acc[k]) acc[k] = { reg: 0, prog: 0 };
      acc[k].reg += 1;
      if (row.registration_status === "verified") acc[k].prog += 1;
      return acc;
    }, {}),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M&E · Coverage, analytics & reports"
        title="M&E reports & coverage downloads"
        description={`Registration Base (${counts.registrationBase}) vs Programme Base (${counts.programmeBase}) — generate filtered PDF, Excel and CSV reports directly from live records.`}
        actions={
          <div className="flex flex-wrap gap-1.5">
            <Button variant="outline" size="sm" onClick={() => handleExport("csv")}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport("excel")}>
              <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" /> Excel
            </Button>
            <Button size="sm" onClick={() => handleExport("pdf")}>
              <FileText className="mr-1.5 h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        }
      />

      <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {REPORT_DEFS.map((def) => {
          const active = def.key === reportType;
          return (
            <button
              key={def.key}
              type="button"
              onClick={() => { setReportType(def.key); setPage(1); }}
              className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                active ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <p className="font-semibold leading-snug">{def.label}</p>
              <p className="mt-1 line-clamp-2 text-[10.5px] font-normal text-muted-foreground">{def.desc}</p>
            </button>
          );
        })}
      </div>

      <SectionCard
        title={`${currentDef.label} (${reportDataset.rows.length})`}
        description="Exports strictly reflect the active filters applied below"
      >
        <div className="space-y-4">
          <FilterBar
            searchValue={query}
            onSearchChange={(v) => { setQuery(v); setPage(1); }}
            searchPlaceholder="Search student, ref, school…"
            selects={[
              {
                key: "district",
                label: "District",
                value: districtFilter,
                onChange: (v) => { setDistrictFilter(v); setPage(1); },
                options: districts.map((d) => ({ value: d, label: d })),
              },
              {
                key: "block",
                label: "Block",
                value: blockFilter,
                onChange: (v) => { setBlockFilter(v); setPage(1); },
                options: blocks.map((b) => ({ value: b, label: b })),
              },
              {
                key: "school",
                label: "Institution",
                value: schoolFilter,
                onChange: (v) => { setSchoolFilter(v); setPage(1); },
                options: schools.map((s) => ({ value: s, label: s })),
              },
              {
                key: "category",
                label: "Inst. Category",
                value: categoryFilter,
                onChange: (v) => { setCategoryFilter(v); setPage(1); },
                options: categories.map((c) => ({ value: c, label: c.replaceAll("_", " ") })),
              },
              {
                key: "grade",
                label: "Class",
                value: gradeFilter,
                onChange: (v) => { setGradeFilter(v); setPage(1); },
                options: grades.map((g) => ({ value: g, label: g })),
              },
              {
                key: "status",
                label: "Status",
                value: statusFilter,
                onChange: (v) => { setStatusFilter(v); setPage(1); },
                options: [
                  { value: "submitted", label: "Submitted" },
                  { value: "pending_verification", label: "Under Review" },
                  { value: "resubmitted", label: "Resubmitted" },
                  { value: "verified", label: "Verified" },
                  { value: "returned", label: "Returned" },
                  { value: "rejected", label: "Rejected" },
                  { value: "exception", label: "Exception" },
                ],
              },
            ]}
            dateRange={{
              from: dateFrom,
              to: dateTo,
              onFromChange: (v) => { setDateFrom(v); setPage(1); },
              onToChange: (v) => { setDateTo(v); setPage(1); },
              label: statusFilter === "verified" ? "Verified:" : "Registered:",
            }}
            onClearAll={() => {
              setQuery("");
              setDistrictFilter("all");
              setBlockFilter("all");
              setSchoolFilter("all");
              setCategoryFilter("all");
              setGradeFilter("all");
              setStatusFilter("all");
              setDateFrom("");
              setDateTo("");
              setPage(1);
            }}
            filteredCount={reportDataset.rows.length}
            totalCount={reportType === "bulk_history" ? batches.length : students.length}
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  {reportDataset.columns.map((c) => (
                    <th key={c.key} className="py-2.5 pr-3">{c.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedRows.map((row, idx) => (
                  <tr key={idx} className="border-b last:border-0">
                    {reportDataset.columns.map((c) => (
                      <td key={c.key} className="py-2.5 pr-3">
                        {c.key === "registration_status" ? (
                          <Badge variant={row[c.key] === "verified" ? "default" : "secondary"}>
                            {String(row[c.key]).replaceAll("_", " ")}
                          </Badge>
                        ) : (
                          String(row[c.key] ?? "—")
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                {pagedRows.length === 0 && (
                  <tr>
                    <td colSpan={reportDataset.columns.length} className="py-6 text-center text-muted-foreground">
                      No records match the active report filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={reportDataset.rows.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </SectionCard>

      <SectionCard title="Institution coverage progress" description="Quick visual progress for filtered institutions">
        <div className="grid gap-3 md:grid-cols-2">
          {instGrouped.map(([name, val]) => {
            const pct = val.reg ? Math.round((val.prog / val.reg) * 100) : 0;
            return (
              <div key={name} className="rounded-xl border p-3.5 text-xs">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">{name}</span>
                  <span className="shrink-0 font-semibold text-primary">{val.prog}/{val.reg} ({pct}%)</span>
                </div>
                <Progress value={pct} className="h-2" />
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
