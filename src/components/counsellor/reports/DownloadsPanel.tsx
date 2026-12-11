"use client";

import { useMemo, useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  EMPTY_REPORT_FILTERS,
  ReportScopeFilters,
} from "@/components/counsellor/reports/ReportExportBar";
import { FormatDownloadGroup } from "@/components/counsellor/reports/FormatDownloadGroup";
import {

  buildFilterOptions,
  buildMacroMentorshipRows,
  buildSessionRows,
  exportAnswersWithQuestionsPack,
  exportAssessmentCompletionPack,
  exportAssessmentReportsPack,
  exportCaseloadInFormat,
  exportIndividualReportsPack,
  exportMacroMentorshipPack,
  exportSessionReportsPack,
  filterStudentsByGeo,
  shouldWarnBulkPdf,
  type ExportFormat,
  type ReportGeoFilters,
} from "@/lib/counsellorReportExports";
import { InsetList, InsetListItem } from "@/components/common/InsetList";
import { labelFor } from "@/lib/counsellor";
import { hasRbacPermission } from "@/lib/rbac";
import { cn } from "@/lib/utils";

type PackKey =
  | "caseload"
  | "assessment"
  | "assessment_report"
  | "answers"
  | "macro"
  | "sessions"
  | "individual";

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
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <p className="text-[11px] font-semibold text-[#4A2410]">
          {label}{" "}
          <span className="font-normal tabular-nums text-muted-foreground">
            · {rows.length}
            {selected.length ? ` · ${selected.length} selected` : ""}
          </span>
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={onSelectAll} className="text-[10.5px] font-semibold text-primary hover:underline">
            Select all
          </button>
          <span className="text-[10.5px] text-[#B35D2D]/50">|</span>
          <button type="button" onClick={onClear} className="text-[10.5px] font-semibold text-primary hover:underline">
            Clear
          </button>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="avenues-empty-inset py-8 text-[11.5px] text-muted-foreground">
          No records match the current filters for this tab.
        </div>
      ) : (
        <InsetList className="max-h-72 overflow-y-auto">
          {rows.map((row) => (
            <InsetListItem key={row.value} className="!p-0">
              <label className="flex cursor-pointer items-start gap-2.5 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={selected.includes(row.value)}
                  onChange={() => onToggle(row.value)}
                  className="mt-0.5 accent-[#B35D2D]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-semibold text-[#4A2410]">{row.title}</span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-muted-foreground">{row.meta}</span>
                </span>
                {row.status ? (
                  <span className="shrink-0 text-[10px] font-medium text-muted-foreground">{row.status}</span>
                ) : null}
              </label>
            </InsetListItem>
          ))}
        </InsetList>
      )}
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
  macroSessions = [],
  beforeContent = null,
}: {
  students: any[];
  groups: any[];
  requests: any[];
  guidance: any[];
  followups: any[];
  participants?: any[];
  assessments?: any[];
  macroSessions?: any[];
  /** Rendered after filters/download (outside content card) — e.g. page tabs */
  beforeContent?: ReactNode;
}) {
  const [filters, setFilters] = useState<ReportGeoFilters>({ ...EMPTY_REPORT_FILTERS });
  const [pack, setPack] = useState<PackKey>("caseload");
  const [selected, setSelected] = useState<string[]>([]);
  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);

  const options = useMemo(() => buildFilterOptions(students), [students]);

  const scopedStudents = useMemo(() => filterStudentsByGeo(students, { ...filters, q: "", studentRef: "" }), [students, filters]);
  const sessionRows = useMemo(
    () => buildSessionRows({ groups, requests, students, filters }),
    [groups, requests, students, filters],
  );
  const macroRows = useMemo(
    () => buildMacroMentorshipRows({ sessions: macroSessions, students, filters }),
    [macroSessions, students, filters],
  );
  const assessedInScope = useMemo(
    () => scopedStudents.filter((s) => ["completed", "reviewed"].includes(s.assessment_status)),
    [scopedStudents],
  );
  const assignedInScope = useMemo(
    () => scopedStudents.filter((s) => s.assessment_status && s.assessment_status !== "not_assigned"),
    [scopedStudents],
  );

  const tabs = [
    { key: "caseload", label: "Full caseload", count: scopedStudents.length },
    { key: "assessment", label: "Assessment completion", count: assignedInScope.length },
    { key: "assessment_report", label: "Assessment report", count: assessedInScope.length },
    { key: "answers", label: "Answers with questions", count: assessedInScope.length },
    { key: "macro", label: "Macro Mentorship", count: macroRows.length },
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
    if (pack === "macro") {
      return macroRows.map((row) => ({
        value: row.session_key,
        title: row.title || row.ref,
        meta: `${row.domain || "Macro Mentorship"} · ${row.ref} · ${row.date || "—"} · ${row.members} students`,
        status: row.status || undefined,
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
  }, [pack, sessionRows, macroRows, assignedInScope, assessedInScope, scopedStudents]);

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
    if (pack === "macro") return selected.length || macroRows.length;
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
        result = await exportCaseloadInFormat({ students: studentsForExport, filters: scope, format });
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
      } else if (pack === "macro") {
        result = await exportMacroMentorshipPack({
          sessions: macroSessions,
          students,
          filters: scope,
          format,
        });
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
      : pack === "macro"
        ? "Macro Mentorship sessions"
        : pack === "assessment_report"
          ? "Students with assessment reports"
          : pack === "answers"
            ? "Students — answers with questions"
            : pack === "assessment"
              ? "Students with assessments assigned"
              : "Students";

  return (
    <div className="space-y-6">
      <ReportScopeFilters
        compact
        hideSearch
        hideStudent
        filters={filters}
        onChange={(next) => {
          setFilters({ ...next, q: "", studentRef: "" });
          setSelected([]);
        }}
        options={options}
        matchingCount={scopedStudents.length}
        title="Filters"
        description=""
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FormatDownloadGroup
              onDownload={download}
              busyFormat={busyFormat}
              disabled={effectiveCount === 0}
              hint={`${activeTab.label} · ${effectiveCount} selected/in scope`}
              labelFor={(format, defaultLabel) =>
                format === "pdf" && (pack === "assessment_report" || pack === "answers") && pdfEstimate > 1
                  ? "PDF ZIP"
                  : defaultLabel
              }
            />
            <button
              type="button"
              onClick={resetFilters}
              disabled={!activeFilterCount}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#B35D2D]/35 bg-[#FFF8F0] px-2.5 text-[11px] font-semibold text-[#4A2410] hover:border-[#B35D2D] disabled:opacity-40"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
            </button>
          </div>
        }
      />

      {beforeContent}

      <section className="avenues-surface relative space-y-3 overflow-hidden p-3 sm:p-4">
        <span className="absolute inset-y-0 left-0 w-1.5 bg-[#B35D2D]" aria-hidden="true" />
        <div className="pl-2 sm:pl-3">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4A2410]/70">
            Report type
          </p>
          <div
            role="tablist"
            aria-label="Report download packs"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#B35D2D]/25 bg-gradient-to-br from-[#FFE4C8] via-[#FFF1E1] to-[#FFF8F0] p-1.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7"
          >
            {tabs.map((tab) => {
              const active = pack === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => chooseTab(tab.key as PackKey)}
                  className={cn(
                    "flex min-h-10 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[11.5px] font-medium transition-colors",
                    active
                      ? "bg-[#B35D2D] font-semibold text-white shadow-[var(--surface-shadow-sm)]"
                      : "text-[#4A2410]/85 hover:bg-white/70 hover:text-[#4A2410]",
                  )}
                >
                  <span className="min-w-0 flex-1 leading-snug">{tab.label}</span>
                  <span
                    className={cn(
                      "shrink-0 tabular-nums text-[11px]",
                      active ? "font-bold text-white/90" : "font-semibold text-[#B35D2D]",
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {listUsesSelection && (
          <div className="pl-2 sm:pl-3">
            <StudentList
              label={listLabel}
              rows={listRows}
              selected={selected}
              onToggle={toggleSelected}
              onSelectAll={() => setSelected(listRows.map((row) => row.value))}
              onClear={() => setSelected([])}
            />
          </div>
        )}
      </section>
    </div>
  );
}
