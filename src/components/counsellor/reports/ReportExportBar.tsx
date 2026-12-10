"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Field, inputCls, selectCls } from "@/components/counsellor/ui";
import { DownloadMenu, type DownloadFormat } from "@/components/counsellor/DownloadMenu";
import { COHORTS } from "@/lib/counsellor";
import {
  filterStudentsByGeo,
  shouldWarnBulkPdf,
  type ExportFormat,
  type FilterOptions,
  type ReportGeoFilters,
} from "@/lib/counsellorReportExports";
import { hasRbacPermission } from "@/lib/rbac";
import { cn } from "@/lib/utils";

export const EMPTY_REPORT_FILTERS: ReportGeoFilters = {
  q: "",
  district: "",
  block: "",
  institution: "",
  cohort: "",
  grade: "",
  studentRef: "",
};

type SelectionOption = { value: string; label: string };

type ReportScopeFiltersProps = {
  filters: ReportGeoFilters;
  onChange: (next: ReportGeoFilters) => void;
  options: FilterOptions;
  /** Students available for the Student list filter (usually already geo-scoped). */
  studentOptions?: Array<{ value: string; label: string }>;
  /** Optional label override for the shared section */
  title?: string;
  description?: string;
  matchingCount?: number;
  /** Dense toolbar layout for dashboard pages */
  compact?: boolean;
  /** Hide the Student dropdown (overview KPIs rarely need it) */
  hideStudent?: boolean;
  /** Hide the student name / search field */
  hideSearch?: boolean;
};

const compactSelectCls =
  "h-7 w-full rounded-md border border-input/90 bg-card px-2 text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-ring/30 focus:border-primary/40";
const compactInputCls =
  "h-7 w-full rounded-md border border-input/90 bg-card px-2 text-[11px] text-foreground placeholder:text-muted-foreground/80 focus:outline-none focus:ring-1 focus:ring-ring/30 focus:border-primary/40";

/** One shared district / block / institution / class filter bar for all download packs. */
export function ReportScopeFilters({
  filters,
  onChange,
  options,
  studentOptions = [],
  title = "Filters",
  description = "",
  matchingCount,
  compact = false,
  hideStudent = false,
  hideSearch = false,
}: ReportScopeFiltersProps) {
  const blockOptions = useMemo(() => {
    if (!filters.district || !options.districtBlocks[filters.district]) return options.blocks;
    return options.districtBlocks[filters.district];
  }, [filters.district, options]);

  const institutionOptions = useMemo(() => {
    return options.institutions.filter((institution) => {
      const meta = options.institutionMeta[institution];
      if (filters.district && meta?.district && meta.district !== filters.district) return false;
      if (filters.block && meta?.block && meta.block !== filters.block) return false;
      return true;
    });
  }, [options, filters.district, filters.block]);

  const setFilter = (key: keyof ReportGeoFilters) => (event: { target: { value: string } }) => {
    const value = event.target.value;
    if (key === "district") {
      onChange({ ...filters, district: value, block: "", institution: "" });
      return;
    }
    if (key === "block") {
      onChange({ ...filters, block: value, institution: "" });
      return;
    }
    onChange({ ...filters, [key]: value });
  };

  const fieldCls = compact ? compactSelectCls : selectCls;
  const textCls = compact ? compactInputCls : inputCls;
  const showStudent = !hideStudent;
  const showSearch = !hideSearch;

  return (
    <div className={compact ? "rounded-md border border-border/80 bg-card px-2.5 py-2" : "rounded-lg border border-border bg-card px-3 py-3"}>
      {(title || typeof matchingCount === "number") && (
        <div className={cn("flex flex-wrap items-center justify-between gap-2", compact ? "mb-1.5" : "")}>
          {title ? (
            <p className={compact ? "text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground" : "text-[12px] font-semibold text-foreground"}>
              {title}
            </p>
          ) : (
            <span />
          )}
          {typeof matchingCount === "number" && (
            <p className="text-[10.5px] tabular-nums text-muted-foreground">{matchingCount} in scope</p>
          )}
        </div>
      )}
      {description && !compact ? (
        <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{description}</p>
      ) : null}

      <div
        className={
          compact
            ? cn(
                "grid gap-1.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
                showSearch || showStudent ? "xl:grid-cols-6" : "xl:grid-cols-5",
              )
            : "mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
        }
      >
        {showSearch && (
          <Field label={compact ? "Student name" : "Search"}>
            <input
              value={filters.q || ""}
              onChange={setFilter("q")}
              className={textCls}
              placeholder="Name or reference"
              aria-label="Search students"
            />
          </Field>
        )}
        <Field label="District">
          <select value={filters.district || ""} onChange={setFilter("district")} className={fieldCls} aria-label="District">
            <option value="">All districts</option>
            {options.districts.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Block">
          <select value={filters.block || ""} onChange={setFilter("block")} className={fieldCls} aria-label="Block">
            <option value="">All blocks</option>
            {blockOptions.map((block) => (
              <option key={block} value={block}>
                {block}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Institution">
          <select
            value={filters.institution || ""}
            onChange={setFilter("institution")}
            className={fieldCls}
            aria-label="Institution"
          >
            <option value="">All institutions</option>
            {institutionOptions.map((institution) => (
              <option key={institution} value={institution}>
                {institution}
              </option>
            ))}
          </select>
        </Field>
        <Field label={compact ? "Class" : "Class band"}>
          <select value={filters.cohort || ""} onChange={setFilter("cohort")} className={fieldCls} aria-label="Class band">
            <option value="">All class bands</option>
            {COHORTS.map((cohort) => (
              <option key={cohort.key} value={cohort.key}>
                {cohort.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={compact ? "Grade" : "Class / year"}>
          <select value={filters.grade || ""} onChange={setFilter("grade")} className={fieldCls} aria-label="Class">
            <option value="">All classes</option>
            {options.grades.map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>
        </Field>
        {showStudent && (
          <Field label="Student">
            <select
              value={filters.studentRef || ""}
              onChange={setFilter("studentRef")}
              className={fieldCls}
              aria-label="Student"
            >
              <option value="">All students in scope</option>
              {studentOptions.map((student) => (
                <option key={student.value} value={student.value}>
                  {student.label}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
    </div>
  );
}

type ReportExportBarProps = {
  title: string;
  description?: string;
  students: any[];
  /** Shared scope from the page-level filter section */
  filters: ReportGeoFilters;
  /** When true, show multi-select of student refs */
  allowStudentSelection?: boolean;
  /** Optional session/entity selection list (value = session_key or student_ref) */
  selectionOptions?: SelectionOption[];
  selectionLabel?: string;
  countLabel?: (filteredCount: number, selectedCount: number) => string;
  estimatePdfCount?: (filters: ReportGeoFilters) => number;
  onExport: (args: {
    format: ExportFormat;
    filters: ReportGeoFilters;
  }) => Promise<{ count: number; filename: string } | void>;
};

export function ReportExportBar({
  title,
  description,
  students,
  filters,
  allowStudentSelection = false,
  selectionOptions,
  selectionLabel = "Select records",
  countLabel,
  estimatePdfCount,
  onExport,
}: ReportExportBarProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState<DownloadFormat | null>(null);

  const scopedStudents = useMemo(
    () =>
      filterStudentsByGeo(students, {
        ...filters,
        selectedRefs: allowStudentSelection && selected.length ? selected : undefined,
      }),
    [students, filters, allowStudentSelection, selected],
  );

  const toggleSelected = (value: string) => {
    setSelected((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  };

  const selectAllVisible = () => {
    if (selectionOptions?.length) {
      setSelected(selectionOptions.map((o) => o.value));
      return;
    }
    setSelected(scopedStudents.map((s) => s.student_ref).filter(Boolean));
  };

  const clearSelection = () => setSelected([]);

  const effectiveFilters: ReportGeoFilters = {
    ...filters,
    selectedRefs:
      (allowStudentSelection || selectionOptions?.length) && selected.length ? selected : undefined,
  };

  const filteredCount = scopedStudents.length;
  const packCount =
    estimatePdfCount?.(effectiveFilters) ??
    (selectionOptions?.length && selected.length ? selected.length : filteredCount);

  async function handleDownload(format: DownloadFormat) {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    if (busy) return;
    if (format === "pdf" && shouldWarnBulkPdf(packCount)) {
      const ok = window.confirm(
        `This will package about ${packCount} PDF files into a ZIP. Large packs can take a while. Continue?`,
      );
      if (!ok) return;
    }

    setBusy(format);
    try {
      const result = await onExport({ format: format as ExportFormat, filters: effectiveFilters });
      if (result?.filename) {
        toast.success(`Downloaded ${result.filename}${result.count != null ? ` · ${result.count} record(s)` : ""}`);
      } else {
        toast.success("Download ready");
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || "Could not generate the download. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const empty = packCount === 0;

  return (
    <div className="rounded-lg border border-border bg-card/60 px-3 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-foreground">{title}</p>
          {description && <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{description}</p>}
        </div>
        <p className="text-[10.5px] tabular-nums text-muted-foreground">
          {countLabel
            ? countLabel(filteredCount, selected.length)
            : `${filteredCount} matching student(s)${selected.length ? ` · ${selected.length} selected` : ""}`}
        </p>
      </div>

      {(allowStudentSelection || selectionOptions?.length) && (
        <div className="mt-3 rounded-md border border-border/70 bg-secondary/30 px-2.5 py-2">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{selectionLabel}</p>
            <div className="flex gap-2">
              <button type="button" onClick={selectAllVisible} className="text-[10.5px] font-medium text-primary hover:underline">
                Select all matching
              </button>
              <button type="button" onClick={clearSelection} className="text-[10.5px] font-medium text-muted-foreground hover:underline">
                Clear
              </button>
            </div>
          </div>
          <div className="max-h-36 space-y-1 overflow-y-auto">
            {(selectionOptions ||
              scopedStudents.map((s) => ({
                value: s.student_ref,
                label: `${s.full_name || "Student"} · ${s.student_ref || ""} · ${s.school || ""}`,
              }))).map((option) => (
              <label key={option.value} className="flex cursor-pointer items-start gap-2 text-[11px]">
                <input
                  type="checkbox"
                  checked={selected.includes(option.value)}
                  onChange={() => toggleSelected(option.value)}
                  className="mt-0.5"
                />
                <span className="leading-snug">{option.label}</span>
              </label>
            ))}
            {!selectionOptions?.length && scopedStudents.length === 0 && (
              <p className="text-[10.5px] text-muted-foreground">No students match the current filters.</p>
            )}
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <DownloadMenu onDownload={handleDownload} busy={busy} disabled={empty} />
        {empty && <p className="text-[10.5px] text-muted-foreground">Nothing to download for the current filters.</p>}
      </div>
    </div>
  );
}
