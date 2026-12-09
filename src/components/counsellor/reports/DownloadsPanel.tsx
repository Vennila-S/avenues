"use client";

import { useMemo, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  EMPTY_REPORT_FILTERS,
  ReportScopeFilters,
} from "@/components/counsellor/reports/ReportExportBar";
import { Segmented } from "@/components/counsellor/ui";
import {
  buildFilterOptions,
  buildSessionRows,
  exportAnswersWithQuestionsPack,
  exportAssessmentCompletionPack,
  exportAssessmentReportsPack,
  exportCaseloadInFormat,
  exportEditReportsPack,
  exportIndividualReportsPack,
  exportSessionReportsPack,
  filterStudentsByGeo,
  shouldWarnBulkPdf,
  type ExportFormat,
  type ReportGeoFilters,
} from "@/lib/counsellorReportExports";
import { hasEditedCareerReport } from "@/lib/editReportPlan";
import { labelFor } from "@/lib/counsellor";
import { hasRbacPermission } from "@/lib/rbac";
import { cn } from "@/lib/utils";

type PackKey =
  | "caseload"
  | "assessment"
  | "assessment_report"
  | "answers"
  | "edit"
  | "sessions"
  | "individual";

const FORMAT_BUTTONS: Array<{
  format: ExportFormat;
  label: string;
  icon: typeof FileSpreadsheet;
}> = [
  { format: "excel", label: "Excel", icon: FileSpreadsheet },
  { format: "csv", label: "CSV", icon: Download },
  { format: "pdf", label: "PDF", icon: FileText },
];

type ListRow = {
  value: string;
  title: string;
  meta: string;
  status?: string;
};

function StudentList({
  label,
  rows,
  selected,
  onToggle,
  onSelectAll,
  onClear,
}: {
  label: string;
  rows: ListRow[];
  selected: string[];
  onToggle: (value: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5">
        <p className="text-[11px] font-semibold text-foreground">
          {label}{" "}
          <span className="font-normal tabular-nums text-muted-foreground">
            · {rows.length}
            {selected.length ? ` · ${selected.length} selected` : ""}
          </span>
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={onSelectAll} className="text-[10.5px] font-medium text-primary hover:underline">
            Select all
          </button>
          <button type="button" onClick={onClear} className="text-[10.5px] font-medium text-muted-foreground hover:underline">
            Clear
          </button>
        </div>
      </div>
      <div className="max-h-72 overflow-y-auto">
        {rows.length === 0 ? (
          <p className="px-3 py-8 text-center text-[11.5px] text-muted-foreground">
            No records match the current filters for this tab.
          </p>
        ) : (
          <ul className="divide-y divide-border/70">
            {rows.map((row) => (
              <li key={row.value}>
                <label className="flex cursor-pointer items-start gap-2.5 px-3 py-2.5 hover:bg-secondary/40">
                  <input
                    type="checkbox"
                    checked={selected.includes(row.value)}
                    onChange={() => onToggle(row.value)}
                    className="mt-0.5"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium text-foreground">{row.title}</span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">{row.meta}</span>
                  </span>
                  {row.status ? (
                    <span className="shrink-0 text-[10px] font-medium text-muted-foreground">{row.status}</span>
                  ) : null}
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function DownloadsPanel({
  students,
  groups,
  requests,
  guidance,
  followups,
  participants = [],
  assessments = [],
}: {
  students: any[];
  groups: any[];
  requests: any[];
  guidance: any[];
  followups: any[];
  participants?: any[];
  assessments?: any[];
}) {
  const [filters, setFilters] = useState<ReportGeoFilters>({ ...EMPTY_REPORT_FILTERS });
  const [pack, setPack] = useState<PackKey>("caseload");
  const [selected, setSelected] = useState<string[]>([]);
  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);

  const options = useMemo(() => buildFilterOptions(students), [students]);

  const geoScopedStudents = useMemo(
    () =>
      filterStudentsByGeo(students, {
        ...filters,
        studentRef: "",
        selectedRefs: undefined,
      }),
    [students, filters],
  );

  const scopedStudents = useMemo(() => filterStudentsByGeo(students, filters), [students, filters]);
  const editedStudents = useMemo(() => students.filter(hasEditedCareerReport), [students]);
  const scopedEdited = useMemo(() => filterStudentsByGeo(editedStudents, filters), [editedStudents, filters]);
  const sessionRows = useMemo(
    () => buildSessionRows({ groups, requests, students, filters }),
    [groups, requests, students, filters],
  );
  const assessedInScope = useMemo(
    () => scopedStudents.filter((s) => ["completed", "reviewed"].includes(s.assessment_status)),
    [scopedStudents],
  );
  const assignedInScope = useMemo(
    () => scopedStudents.filter((s) => s.assessment_status && s.assessment_status !== "not_assigned"),
    [scopedStudents],
  );

  const studentFilterOptions = useMemo(
    () =>
      geoScopedStudents.map((s) => ({
        value: s.student_ref,
        label: `${s.full_name || "Student"} · ${s.student_ref || ""}`,
      })),
    [geoScopedStudents],
  );

  const tabs = [
    { key: "caseload", label: "Full caseload", count: scopedStudents.length },
    { key: "assessment", label: "Assessment completion", count: assignedInScope.length },
    { key: "assessment_report", label: "Assessment report", count: assessedInScope.length },
    { key: "answers", label: "Answers with questions", count: assessedInScope.length },
    { key: "edit", label: "Edited reports", count: scopedEdited.length },
    { key: "sessions", label: "Session reports", count: sessionRows.length },
    { key: "individual", label: "Individual history", count: scopedStudents.length },
  ];

  const listRows: ListRow[] = useMemo(() => {
    if (pack === "sessions") {
      return sessionRows.map((row) => ({
        value: row.session_key,
        title: row.title || row.ref,
        meta: `${row.type} · ${row.ref} · ${row.date || "—"}`,
        status: row.status || undefined,
      }));
    }
    if (pack === "edit") {
      return scopedEdited.map((s) => ({
        value: s.student_ref,
        title: s.full_name || "Student",
        meta: `${s.student_ref || ""} · ${s.school || "—"} · ${s.grade || "—"}`,
        status: "Edited",
      }));
    }
    if (pack === "assessment") {
      return assignedInScope.map((s) => ({
        value: s.student_ref,
        title: s.full_name || "Student",
        meta: `${s.student_ref || ""} · ${s.school || "—"} · ${s.grade || "—"}`,
        status: labelFor(s.assessment_status),
      }));
    }
    if (pack === "assessment_report" || pack === "answers") {
      return assessedInScope.map((s) => ({
        value: s.student_ref,
        title: s.full_name || "Student",
        meta: `${s.student_ref || ""} · ${s.school || "—"} · ${s.grade || "—"}`,
        status: labelFor(s.assessment_status),
      }));
    }
    return scopedStudents.map((s) => ({
      value: s.student_ref,
      title: s.full_name || "Student",
      meta: `${s.student_ref || ""} · ${s.school || "—"} · ${s.grade || "—"}`,
      status: labelFor(s.assessment_status),
    }));
  }, [pack, sessionRows, scopedEdited, assignedInScope, assessedInScope, scopedStudents]);

  const activeTab = tabs.find((item) => item.key === pack) || tabs[0];
  const listUsesSelection = true;

  const effectiveCount = selected.length ? selected.length : listRows.length;

  const pdfEstimate = (() => {
    if (pack === "assessment_report" || pack === "answers") {
      return selected.length || assessedInScope.length;
    }
    if (pack === "assessment") {
      return selected.length
        ? assessedInScope.filter((s) => selected.includes(s.student_ref)).length
        : assessedInScope.length;
    }
    if (pack === "sessions") return selected.length || sessionRows.length;
    if (pack === "edit") return selected.length || scopedEdited.length;
    if (pack === "individual") {
      return selected.length
        ? scopedStudents.filter(
            (s) => selected.includes(s.student_ref) && ["completed", "reviewed"].includes(s.assessment_status),
          ).length
        : assessedInScope.length;
    }
    return selected.length || scopedStudents.length;
  })();

  function chooseTab(next: PackKey) {
    setPack(next);
    setSelected([]);
  }

  function toggleSelected(value: string) {
    setSelected((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  }

  function resetFilters() {
    setFilters({ ...EMPTY_REPORT_FILTERS });
    setSelected([]);
  }

  async function download(format: ExportFormat) {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    if (busyFormat) return;
    if (effectiveCount === 0) {
      toast.error("Nothing matches the current filters.");
      return;
    }
    if (format === "pdf" && shouldWarnBulkPdf(pdfEstimate)) {
      const ok = window.confirm(`This will package about ${pdfEstimate} PDF files into a ZIP. Continue?`);
      if (!ok) return;
    }

    const scope: ReportGeoFilters = {
      ...filters,
      selectedRefs: selected.length ? selected : undefined,
    };

    setBusyFormat(format);
    try {
      let result: { count: number; filename: string } | void;
      if (pack === "caseload") {
        const studentsForExport = selected.length
          ? scopedStudents.filter((s) => selected.includes(s.student_ref))
          : scopedStudents;
        result = exportCaseloadInFormat({ students: studentsForExport, filters: scope, format });
      } else if (pack === "assessment") {
        result = await exportAssessmentCompletionPack({ students, filters: scope, format });
      } else if (pack === "assessment_report") {
        result = await exportAssessmentReportsPack({
          students,
          assessments,
          guidance,
          filters: scope,
          format,
        });
      } else if (pack === "answers") {
        result = await exportAnswersWithQuestionsPack({
          students,
          assessments,
          filters: scope,
          format,
        });
      } else if (pack === "edit") {
        result = await exportEditReportsPack({ students, filters: scope, format });
      } else if (pack === "sessions") {
        result = await exportSessionReportsPack({
          groups,
          requests,
          students,
          participants,
          filters: scope,
          format,
        });
      } else {
        result = await exportIndividualReportsPack({
          students,
          requests,
          groups,
          guidance,
          followups,
          filters: scope,
          format,
        });
      }

      if (result?.filename) {
        toast.success(`Downloaded ${result.filename}${result.count != null ? ` · ${result.count} record(s)` : ""}`);
      } else {
        toast.success("Download ready");
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || "Could not generate the download. Try again.");
    } finally {
      setBusyFormat(null);
    }
  }

  const activeFilterCount = Object.entries(filters).filter(([key, value]) => key !== "selectedRefs" && value).length;

  const listLabel =
    pack === "sessions"
      ? "Sessions"
      : pack === "assessment_report"
        ? "Students with assessment reports"
        : pack === "answers"
          ? "Students — answers with questions"
          : pack === "edit"
            ? "Students with edited reports"
            : pack === "assessment"
              ? "Students with assessments assigned"
              : "Students";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {FORMAT_BUTTONS.map((button) => {
            const Icon = button.icon;
            const busy = busyFormat === button.format;
            const empty = effectiveCount === 0;
            const pdfLabel =
              button.format === "pdf" && (pack === "assessment_report" || pack === "answers") && pdfEstimate > 1
                ? "PDF ZIP"
                : button.label;
            return (
              <button
                key={button.format}
                type="button"
                disabled={Boolean(busyFormat) || empty}
                onClick={() => download(button.format)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[11.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                  button.format === "excel"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-400"
                    : button.format === "csv"
                      ? "border-sky-200 bg-sky-50 text-sky-900 hover:border-sky-400"
                      : "border-violet-200 bg-violet-50 text-violet-900 hover:border-violet-400",
                )}
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {busy ? "Preparing…" : pdfLabel}
              </button>
            );
          })}
          <span className="text-[10.5px] tabular-nums text-muted-foreground">
            {activeTab.label} · {effectiveCount} selected/in scope
          </span>
        </div>
        <button
          type="button"
          onClick={resetFilters}
          disabled={!activeFilterCount}
          className="inline-flex items-center gap-1 text-[10.5px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-40"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset filters
        </button>
      </div>

      <ReportScopeFilters
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setSelected([]);
        }}
        options={options}
        studentOptions={studentFilterOptions}
        matchingCount={scopedStudents.length}
        title="Filters"
        description=""
      />

      <Segmented
        options={tabs}
        value={pack}
        onChange={(key) => chooseTab(key as PackKey)}
        className="w-full"
      />

      {listUsesSelection && (
        <StudentList
          label={listLabel}
          rows={listRows}
          selected={selected}
          onToggle={toggleSelected}
          onSelectAll={() => setSelected(listRows.map((row) => row.value))}
          onClear={() => setSelected([])}
        />
      )}
    </div>
  );
}
