"use client";

import { useMemo, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Btn, Field, inputCls, selectCls } from "@/components/counsellor/ui";
import { COHORTS } from "@/lib/counsellor";
import {
  filterStudentsByGeo,
  shouldWarnBulkPdf,
  type ExportFormat,
  type FilterOptions,
  type ReportGeoFilters,
} from "@/lib/counsellorReportExports";
import { hasRbacPermission } from "@/lib/rbac";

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
};

/** One shared district / block / institution / class filter bar for all download packs. */
export function ReportScopeFilters({
  filters,
  onChange,
  options,
  studentOptions = [],
  title = "Filters",
  description = "",
  matchingCount,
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

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] font-semibold text-foreground">{title}</p>
        {typeof matchingCount === "number" && (
          <p className="text-[10.5px] tabular-nums text-muted-foreground">{matchingCount} in scope</p>
        )}
      </div>
      {description ? (
        <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">{description}</p>
      ) : null}

      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Field label="Search">
          <input
            value={filters.q || ""}
            onChange={setFilter("q")}
            className={inputCls}
            placeholder="Name or reference"
            aria-label="Search students"
          />
        </Field>
        <Field label="District">
          <select value={filters.district || ""} onChange={setFilter("district")} className={selectCls} aria-label="District">
            <option value="">All districts</option>
            {options.districts.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Block">
          <select value={filters.block || ""} onChange={setFilter("block")} className={selectCls} aria-label="Block">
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
            className={selectCls}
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
        <Field label="Class band">
          <select value={filters.cohort || ""} onChange={setFilter("cohort")} className={selectCls} aria-label="Class band">
            <option value="">All class bands</option>
            {COHORTS.map((cohort) => (
              <option key={cohort.key} value={cohort.key}>
                {cohort.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Class / year">
          <select value={filters.grade || ""} onChange={setFilter("grade")} className={selectCls} aria-label="Class">
            <option value="">All classes</option>
            {options.grades.map((grade) => (
              <option key={grade} value={grade}>
                {grade}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Student">
          <select
            value={filters.studentRef || ""}
            onChange={setFilter("studentRef")}
            className={selectCls}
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
  const [format, setFormat] = useState<ExportFormat>("excel");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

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
  const pdfEstimate = format === "pdf" ? packCount : 0;

  async function handleDownload() {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    if (busy) return;
    if (format === "pdf" && shouldWarnBulkPdf(pdfEstimate)) {
      const ok = window.confirm(
        `This will package about ${pdfEstimate} PDF files into a ZIP. Large packs can take a while. Continue?`,
      );
      if (!ok) return;
    }

    setBusy(true);
    try {
      const result = await onExport({ format, filters: effectiveFilters });
      if (result?.filename) {
        toast.success(`Downloaded ${result.filename}${result.count != null ? ` · ${result.count} record(s)` : ""}`);
      } else {
        toast.success("Download ready");
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || "Could not generate the download. Try again.");
    } finally {
      setBusy(false);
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

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <Field label="Format" className="min-w-[140px]">
          <select
            value={format}
            onChange={(event) => setFormat(event.target.value as ExportFormat)}
            className={selectCls}
            aria-label="Export format"
          >
            <option value="pdf">PDF {pdfEstimate > 1 ? "(ZIP pack)" : ""}</option>
            <option value="excel">Excel</option>
            <option value="csv">CSV</option>
          </select>
        </Field>
        <Btn onClick={handleDownload} disabled={busy || empty}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Download className="h-3.5 w-3.5" aria-hidden="true" />}
          {busy ? "Preparing…" : "Download"}
        </Btn>
        {empty && <p className="text-[10.5px] text-muted-foreground">Nothing to download for the current filters.</p>}
      </div>
    </div>
  );
}
