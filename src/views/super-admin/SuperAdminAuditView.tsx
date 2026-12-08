"use client";

import { useMemo, useState } from "react";
import { Download, FileClock, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf, type ExportColumn } from "@/lib/reportExports";
import { formatDateTime } from "@/lib/format";

type GovernanceReportKey =
  | "audit_logs"
  | "user_activity"
  | "permission_changes"
  | "programme_report"
  | "assessment_report"
  | "admin_activity";

const GOV_REPORTS: Array<{ key: GovernanceReportKey; label: string; desc: string }> = [
  { key: "audit_logs", label: "Platform Audit Logs", desc: "Complete filtered audit trail across all roles" },
  { key: "user_activity", label: "User Activity Report", desc: "Account status, assigned roles and recent activity" },
  { key: "permission_changes", label: "Role & Permission History", desc: "RBAC updates and role reassignments" },
  { key: "programme_report", label: "Programme Summary Report", desc: "Registration Base vs Programme Base by student" },
  { key: "assessment_report", label: "Assessment Statistics Report", desc: "106-question test scores, MBTI & RIASEC profiles" },
  { key: "admin_activity", label: "Administrative Activity Report", desc: "Super Admin & Admin configuration & data actions" },
];

export default function SuperAdminAuditView() {
  const { sa, students, assessments, search: globalSearch } = useSuperAdmin();
  const [reportKey, setReportKey] = useState<GovernanceReportKey>("audit_logs");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [actionTypeFilter, setActionTypeFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [instFilter, setInstFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const auditTrail = sa.auditTrail || [];
  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const roles = [...new Set(auditTrail.map((a: any) => a.role).filter(Boolean))] as string[];
  const actionTypes = [...new Set(auditTrail.map((a: any) => a.action_type).filter(Boolean))] as string[];
  const districts = [...new Set(students.map((s) => s.district).filter(Boolean))] as string[];
  const institutions = [...new Set(students.map((s) => s.school).filter(Boolean))] as string[];

  const filteredAudit = useMemo(() => {
    return [...auditTrail]
      .filter((entry: any) => {
        const d = String(entry.timestamp || "").slice(0, 10);
        const qOk =
          !effectiveQuery ||
          `${entry.actor} ${entry.action} ${entry.target} ${entry.detail} ${entry.district || ""} ${entry.institution || ""}`
            .toLowerCase()
            .includes(effectiveQuery);
        const rOk = roleFilter === "all" || entry.role === roleFilter;
        const atOk = actionTypeFilter === "all" || (entry.action_type || "student_update") === actionTypeFilter;
        const dOk = districtFilter === "all" || (entry.district || "East Khasi Hills") === districtFilter;
        const iOk = instFilter === "all" || (entry.institution || "") === instFilter;
        const fOk = !dateFrom || d >= dateFrom;
        const tOk = !dateTo || d <= dateTo;
        return qOk && rOk && atOk && dOk && iOk && fOk && tOk;
      })
      .sort((a: any, b: any) => {
        const factor = sortDir === "asc" ? 1 : -1;
        return String(a.timestamp || "").localeCompare(String(b.timestamp || "")) * factor;
      });
  }, [auditTrail, effectiveQuery, roleFilter, actionTypeFilter, districtFilter, instFilter, dateFrom, dateTo, sortDir]);

  const pagedAudit = filteredAudit.slice((page - 1) * pageSize, page * pageSize);

  function buildReportExport(): { title: string; columns: ExportColumn[]; rows: Record<string, any>[] } {
    if (reportKey === "user_activity") {
      return {
        title: "Super Admin — User Activity Report",
        columns: [
          { key: "full_name", label: "User Name" },
          { key: "email", label: "Email" },
          { key: "workspace", label: "Role" },
          { key: "scope", label: "Scope / Area" },
          { key: "status", label: "Account Status" },
          { key: "last_login", label: "Last Activity" },
        ],
        rows: (sa.accounts || []).map((a: any) => ({
          ...a,
          status: a.active ? "Active" : "Deactivated",
        })),
      };
    }
    if (reportKey === "permission_changes") {
      const rows = filteredAudit.filter(
        (e: any) => e.action_type === "permission_change" || e.action_type === "user_management",
      );
      return {
        title: "Super Admin — Role & Permission Change History",
        columns: [
          { key: "timestamp", label: "Date & Time" },
          { key: "actor", label: "Performed By" },
          { key: "action", label: "Action" },
          { key: "target", label: "Target" },
          { key: "detail", label: "Detail" },
        ],
        rows: rows.map((r: any) => ({ ...r, timestamp: formatDateTime(r.timestamp) })),
      };
    }
    if (reportKey === "programme_report") {
      const rows = students.filter(
        (s) => (districtFilter === "all" || s.district === districtFilter) && (instFilter === "all" || s.school === instFilter),
      );
      return {
        title: "Super Admin — Programme Base Summary Report",
        columns: [
          { key: "student_ref", label: "Reg Ref" },
          { key: "full_name", label: "Student" },
          { key: "school", label: "Institution" },
          { key: "district", label: "District" },
          { key: "grade", label: "Class" },
          { key: "registration_status", label: "Verification Status" },
          { key: "assessment_status", label: "Assessment Status" },
        ],
        rows,
      };
    }
    if (reportKey === "assessment_report") {
      return {
        title: "Super Admin — Assessment Statistics Report",
        columns: [
          { key: "student_ref", label: "Student Ref" },
          { key: "title", label: "Module" },
          { key: "completed_on", label: "Date" },
          { key: "score", label: "Readiness Score" },
          { key: "mbti_type", label: "MBTI" },
          { key: "interest_primary", label: "Primary RIASEC" },
        ],
        rows: assessments,
      };
    }
    if (reportKey === "admin_activity") {
      const rows = filteredAudit.filter((e: any) => e.role === "Super Admin" || e.role === "Admin");
      return {
        title: "Super Admin — Administrative Activity Report",
        columns: [
          { key: "timestamp", label: "Date & Time" },
          { key: "actor", label: "Actor" },
          { key: "role", label: "Role" },
          { key: "action", label: "Action" },
          { key: "target", label: "Target" },
          { key: "detail", label: "Details" },
        ],
        rows: rows.map((r: any) => ({ ...r, timestamp: formatDateTime(r.timestamp) })),
      };
    }
    return {
      title: "Super Admin — Platform Audit Trail",
      columns: [
        { key: "timestamp", label: "Date & Time" },
        { key: "actor", label: "Performed By" },
        { key: "role", label: "Role" },
        { key: "action", label: "Action" },
        { key: "target", label: "Record Reference" },
        { key: "status", label: "Status" },
        { key: "detail", label: "Relevant Details" },
      ],
      rows: filteredAudit.map((r: any) => ({
        ...r,
        timestamp: formatDateTime(r.timestamp),
        status: r.status || "recorded",
      })),
    };
  }

  function handleExport(kind: "csv" | "excel" | "pdf") {
    const { title, columns, rows } = buildReportExport();
    const slug = `avenues-super-admin-${reportKey}`;
    const meta: Array<[string, string]> = [
      ["Report", title],
      ["Role Filter", roleFilter],
      ["Action Type Filter", actionTypeFilter],
      ["District Filter", districtFilter],
      ["Total Records", String(rows.length)],
    ];
    if (kind === "csv") {
      downloadTableCsv(slug, columns, rows, meta);
      toast.success(`Exported ${title} (CSV)`);
    } else if (kind === "excel") {
      downloadTableExcel(slug, title, columns, rows, meta);
      toast.success(`Exported ${title} (Excel .xls)`);
    } else {
      downloadTablePdf(slug, title, "Generated with active Super Admin governance filters", columns, rows, meta);
      toast.success(`Exported ${title} (PDF)`);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Audit trail & governance reports"
        title="Platform audit logs & reports"
        description="Inspect who changed what and when across all six user roles, and download filtered PDF, Excel and CSV governance reports."
        actions={
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="outline" onClick={() => handleExport("csv")}>
              <Download className="mr-1 h-3.5 w-3.5" /> CSV
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleExport("excel")}>
              <FileSpreadsheet className="mr-1 h-3.5 w-3.5" /> Excel
            </Button>
            <Button size="sm" onClick={() => handleExport("pdf")}>
              <FileText className="mr-1 h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        }
      />

      {/* Governance Report Selector */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {GOV_REPORTS.map((rep) => {
          const active = rep.key === reportKey;
          return (
            <button
              key={rep.key}
              type="button"
              onClick={() => setReportKey(rep.key)}
              className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                active ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <p className="font-semibold">{rep.label}</p>
              <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">{rep.desc}</p>
            </button>
          );
        })}
      </div>

      <SectionCard
        title={`Audit entries (${filteredAudit.length})`}
        description="Captures Student, M&E, Counsellor, Admin and Super Admin mutations with date, actor, action, status & details"
      >
        <div className="space-y-4">
          <FilterBar
            searchValue={query}
            onSearchChange={(v) => { setQuery(v); setPage(1); }}
            searchPlaceholder="Search actor, action, student ref or change detail…"
            selects={[
              {
                key: "role",
                label: "Role",
                value: roleFilter,
                onChange: (v) => { setRoleFilter(v); setPage(1); },
                options: roles.map((r) => ({ value: r, label: r })),
              },
              {
                key: "action_type",
                label: "Action Type",
                value: actionTypeFilter,
                onChange: (v) => { setActionTypeFilter(v); setPage(1); },
                options: actionTypes.map((a) => ({ value: a, label: a.replaceAll("_", " ") })),
              },
              {
                key: "district",
                label: "District",
                value: districtFilter,
                onChange: (v) => { setDistrictFilter(v); setPage(1); },
                options: districts.map((d) => ({ value: d, label: d })),
              },
              {
                key: "institution",
                label: "Institution",
                value: instFilter,
                onChange: (v) => { setInstFilter(v); setPage(1); },
                options: institutions.map((i) => ({ value: i, label: i })),
              },
            ]}
            dateRange={{
              from: dateFrom,
              to: dateTo,
              onFromChange: (v) => { setDateFrom(v); setPage(1); },
              onToChange: (v) => { setDateTo(v); setPage(1); },
            }}
            sort={{
              value: "timestamp",
              dir: sortDir,
              options: [{ value: "timestamp", label: "Activity date" }],
              onChange: () => {},
              onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
            }}
            onClearAll={() => {
              setQuery("");
              setRoleFilter("all");
              setActionTypeFilter("all");
              setDistrictFilter("all");
              setInstFilter("all");
              setDateFrom("");
              setDateTo("");
              setPage(1);
            }}
            filteredCount={filteredAudit.length}
            totalCount={auditTrail.length}
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-2.5">Date &amp; time</th>
                  <th>Performed by</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Record ref</th>
                  <th>Status</th>
                  <th>Change detail</th>
                </tr>
              </thead>
              <tbody>
                {pagedAudit.map((entry: any) => (
                  <tr key={entry.id} className="border-b last:border-0">
                    <td className="py-3 text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><FileClock className="h-3 w-3" /> {formatDateTime(entry.timestamp)}</span>
                    </td>
                    <td className="font-medium">{entry.actor}</td>
                    <td><Badge variant="outline">{entry.role}</Badge></td>
                    <td className="font-semibold">{entry.action}</td>
                    <td>{entry.target}</td>
                    <td><Badge variant="secondary">{entry.status || "recorded"}</Badge></td>
                    <td className="text-muted-foreground">{entry.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={filteredAudit.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </SectionCard>
    </div>
  );
}
