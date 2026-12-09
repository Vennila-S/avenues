"use client";

import { Crown, Download, History, LockKeyhole, RotateCcw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { formatDateTime } from "@/lib/format";

type RoleColKey = "student" | "me" | "counsellor" | "admin" | "super_admin" | "client";
type OptDef = { value: string; label: string };

const ROLE_COLUMNS: Array<{ key: RoleColKey; label: string; subtitle: string }> = [
  { key: "student", label: "Student", subtitle: "Self-service learner" },
  { key: "me", label: "M&E", subtitle: "ID verification & data QA" },
  { key: "counsellor", label: "Counsellor", subtitle: "Guidance & sessions" },
  { key: "admin", label: "Admin", subtitle: "Operations helper" },
  { key: "super_admin", label: "Super Admin", subtitle: "Platform owner (locked)" },
  { key: "client", label: "Client", subtitle: "Read-only sponsor" },
];

const ROW_METADATA: Record<
  string,
  {
    category: string;
    helper: string;
    defaults: Record<RoleColKey, string>;
    options: Record<Exclude<RoleColKey, "super_admin">, OptDef[]>;
  }
> = {
  student_records_view: {
    category: "Student data",
    helper: "Controls who can open student profiles and see demographic / academic details.",
    defaults: { student: "Own", me: "All", counsellor: "Assigned", admin: "Assigned scope", super_admin: "All", client: "Aggregate only" },
    options: {
      student: [
        { value: "Own", label: "Own profile only" },
        { value: "—", label: "No access" },
      ],
      me: [
        { value: "All", label: "All students (Full)" },
        { value: "Assigned scope", label: "Assigned district only" },
        { value: "View only", label: "View only" },
        { value: "—", label: "No access" },
      ],
      counsellor: [
        { value: "Assigned", label: "Assigned students only" },
        { value: "All", label: "All students" },
        { value: "—", label: "No access" },
      ],
      admin: [
        { value: "Assigned scope", label: "Assigned schools / district" },
        { value: "All", label: "All students (Same as Super Admin)" },
        { value: "View only", label: "View only" },
        { value: "Restricted", label: "Blocked" },
      ],
      client: [
        { value: "Aggregate only", label: "Totals & counts only (No names)" },
        { value: "Restricted", label: "Blocked" },
      ],
    },
  },
  student_records_create: {
    category: "Student data",
    helper: "Controls who can register a new student profile into the Registration Base.",
    defaults: { student: "Self signup", me: "On behalf", counsellor: "—", admin: "Permitted", super_admin: "Full control", client: "—" },
    options: {
      student: [
        { value: "Self signup", label: "Self sign-up allowed" },
        { value: "—", label: "Disabled" },
      ],
      me: [
        { value: "On behalf", label: "Register on student's behalf" },
        { value: "—", label: "No access" },
      ],
      counsellor: [
        { value: "—", label: "No access" },
        { value: "Permitted", label: "Allowed" },
      ],
      admin: [
        { value: "Permitted", label: "Allowed (Assigned scope)" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
        { value: "Restricted", label: "Blocked" },
      ],
      client: [{ value: "—", label: "No access (Read-only role)" }],
    },
  },
  student_records_correct: {
    category: "Student data",
    helper: "Controls who can edit spelling mistakes, school/block details, or fix returned registrations.",
    defaults: { student: "Own profile", me: "Permitted edits", counsellor: "—", admin: "Permitted", super_admin: "Full control", client: "—" },
    options: {
      student: [
        { value: "Own profile", label: "Edit own details / resubmit" },
        { value: "View only", label: "View only (Cannot edit)" },
        { value: "—", label: "No access" },
      ],
      me: [
        { value: "Permitted edits", label: "Edit permitted student fields" },
        { value: "View only", label: "View only (Cannot edit)" },
        { value: "Restricted", label: "Blocked" },
      ],
      counsellor: [
        { value: "—", label: "No access" },
        { value: "View only", label: "View only" },
      ],
      admin: [
        { value: "Permitted", label: "Allowed (Fix typos & details)" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
        { value: "View only", label: "View only (Cannot edit)" },
        { value: "Restricted", label: "Blocked" },
      ],
      client: [{ value: "—", label: "No access (Read-only role)" }],
    },
  },
  student_records_delete: {
    category: "Student data",
    helper: "Controls who can clean up duplicate records or archive invalid entries.",
    defaults: { student: "—", me: "Duplicates", counsellor: "—", admin: "Permitted", super_admin: "Full control", client: "—" },
    options: {
      student: [{ value: "—", label: "No access" }],
      me: [
        { value: "Duplicates", label: "Merge / archive duplicates" },
        { value: "View only", label: "Flag duplicates only" },
        { value: "Restricted", label: "Blocked" },
      ],
      counsellor: [{ value: "—", label: "No access" }],
      admin: [
        { value: "Permitted", label: "Archive duplicates (Scope)" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
        { value: "View only", label: "View only" },
        { value: "Restricted", label: "Blocked" },
      ],
      client: [{ value: "—", label: "No access" }],
    },
  },
  me_verification: {
    category: "Verification & retakes",
    helper: "Controls who can upload student ID documents and verify students into Programme Base.",
    defaults: { student: "—", me: "Approve", counsellor: "—", admin: "View only", super_admin: "Full control", client: "Count only" },
    options: {
      student: [{ value: "—", label: "No access (Handled by M&E)" }],
      me: [
        { value: "Approve", label: "Upload IDs, verify & approve" },
        { value: "Return", label: "Upload & return only (No approve)" },
        { value: "View only", label: "View status only" },
        { value: "Restricted", label: "Blocked" },
      ],
      counsellor: [
        { value: "—", label: "No access" },
        { value: "View status", label: "View verified status only" },
      ],
      admin: [
        { value: "View only", label: "View verification status only" },
        { value: "Approve", label: "Upload IDs & verify (M&E power)" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
        { value: "Restricted", label: "Blocked" },
      ],
      client: [
        { value: "Count only", label: "Verification counts only" },
        { value: "Restricted", label: "Blocked" },
      ],
    },
  },
  retake_manage: {
    category: "Verification & retakes",
    helper: "Controls who can request, review, approve or reject a 2nd assessment attempt.",
    defaults: { student: "Request only", me: "Approve", counsellor: "—", admin: "View status", super_admin: "Full control", client: "Count only" },
    options: {
      student: [
        { value: "Request only", label: "Submit retake request only" },
        { value: "—", label: "Disabled" },
      ],
      me: [
        { value: "Approve", label: "Review & approve / reject retakes" },
        { value: "View status", label: "View requests only" },
        { value: "Restricted", label: "Blocked" },
      ],
      counsellor: [
        { value: "—", label: "No access" },
        { value: "View status", label: "View status only" },
      ],
      admin: [
        { value: "View status", label: "View retake status only" },
        { value: "Approve", label: "Approve / reject retakes (M&E power)" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
        { value: "Restricted", label: "Blocked" },
      ],
      client: [
        { value: "Count only", label: "Retake counts only" },
        { value: "Restricted", label: "Blocked" },
      ],
    },
  },
  bulk_import: {
    category: "Student data",
    helper: "Controls who can upload Excel/CSV student rosters and bulk ID document batches.",
    defaults: { student: "—", me: "Import", counsellor: "—", admin: "Permitted", super_admin: "Full control", client: "—" },
    options: {
      student: [{ value: "—", label: "No access" }],
      me: [
        { value: "Import", label: "Allowed (CSV/Excel + IDs)" },
        { value: "View only", label: "View import history only" },
        { value: "Restricted", label: "Blocked" },
      ],
      counsellor: [{ value: "—", label: "No access" }],
      admin: [
        { value: "Permitted", label: "Allowed (Spreadsheet rosters)" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
        { value: "View only", label: "View upload logs only" },
        { value: "Restricted", label: "Blocked" },
      ],
      client: [{ value: "—", label: "No access" }],
    },
  },
  assessments_manage: {
    category: "Assessments & counselling",
    helper: "Controls taking the 106-question assessment, issuing test codes, and viewing psychometric results.",
    defaults: { student: "Take assigned", me: "Issue codes", counsellor: "View results", admin: "View status", super_admin: "Full control", client: "Aggregate" },
    options: {
      student: [
        { value: "Take assigned", label: "Take 106Q test & view own report" },
        { value: "View only", label: "View past reports only" },
        { value: "—", label: "Blocked" },
      ],
      me: [
        { value: "Issue codes", label: "Auto-issue codes on verification" },
        { value: "View status", label: "View completion status only" },
        { value: "Restricted", label: "Blocked" },
      ],
      counsellor: [
        { value: "View results", label: "View student psychometric results" },
        { value: "—", label: "No access" },
      ],
      admin: [
        { value: "View status", label: "View completion status only" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
        { value: "Restricted", label: "Blocked" },
      ],
      client: [
        { value: "Aggregate", label: "Cohort charts & counts only" },
        { value: "Restricted", label: "Blocked" },
      ],
    },
  },
  counselling_notes: {
    category: "Assessments & counselling",
    helper: "Protects confidential counsellor session notes while sharing career action plans with students.",
    defaults: { student: "Permitted summary", me: "—", counsellor: "Assigned", admin: "Restricted", super_admin: "Authorised audit", client: "Restricted" },
    options: {
      student: [
        { value: "Permitted summary", label: "Shared summaries & plans only" },
        { value: "—", label: "Hidden" },
      ],
      me: [
        { value: "—", label: "No access (Privacy protected)" },
      ],
      counsellor: [
        { value: "Assigned", label: "Full access (Assigned students)" },
        { value: "View only", label: "View notes only (Cannot edit)" },
        { value: "Restricted", label: "Blocked" },
      ],
      admin: [
        { value: "Restricted", label: "Blocked (Privacy protected)" },
        { value: "View status", label: "Session counts only" },
        { value: "Full control", label: "Full control (Authorised audit)" },
      ],
      client: [
        { value: "Restricted", label: "Blocked (Privacy protected)" },
        { value: "Count only", label: "Session counts only" },
      ],
    },
  },
  counsellor_assign: {
    category: "Governance & admin",
    helper: "Controls creating counsellor accounts and assigning / reassigning student cohorts.",
    defaults: { student: "—", me: "—", counsellor: "View assigned", admin: "Restricted", super_admin: "Full control", client: "—" },
    options: {
      student: [{ value: "—", label: "No access" }],
      me: [
        { value: "—", label: "No access" },
        { value: "View only", label: "View assignments only" },
      ],
      counsellor: [
        { value: "View assigned", label: "View assigned caseload" },
        { value: "—", label: "Restricted" },
      ],
      admin: [
        { value: "Restricted", label: "Blocked (Super Admin only)" },
        { value: "View only", label: "View assignments only" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
      ],
      client: [{ value: "—", label: "No access" }],
    },
  },
  content_library: {
    category: "Governance & admin",
    helper: "Controls uploading/editing Career Library, College Library, Entrance Exams, Scholarships & Language Questions.",
    defaults: { student: "View only", me: "View only", counsellor: "View only", admin: "Restricted", super_admin: "Full control", client: "—" },
    options: {
      student: [
        { value: "View only", label: "Browse & explore libraries" },
        { value: "—", label: "Blocked" },
      ],
      me: [
        { value: "View only", label: "View only" },
        { value: "—", label: "No access" },
      ],
      counsellor: [
        { value: "View only", label: "Browse & recommend libraries" },
        { value: "Permitted", label: "Allowed to add/update items" },
        { value: "—", label: "Blocked" },
      ],
      admin: [
        { value: "Restricted", label: "Blocked (Super Admin only)" },
        { value: "View only", label: "View libraries only" },
        { value: "Permitted", label: "Allowed (Upload CSVs)" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
      ],
      client: [{ value: "—", label: "No access" }],
    },
  },
  accounts_roles: {
    category: "Governance & admin",
    helper: "Controls creating staff/student accounts and assigning or revoking platform roles.",
    defaults: { student: "—", me: "—", counsellor: "—", admin: "Restricted", super_admin: "Full control", client: "—" },
    options: {
      student: [{ value: "—", label: "No access" }],
      me: [
        { value: "—", label: "No access" },
        { value: "View only", label: "View accounts only" },
      ],
      counsellor: [{ value: "—", label: "No access" }],
      admin: [
        { value: "Restricted", label: "Blocked (Super Admin only)" },
        { value: "View only", label: "View account list only" },
        { value: "Permitted", label: "Create & edit user accounts" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
      ],
      client: [{ value: "—", label: "No access" }],
    },
  },
  master_data: {
    category: "Governance & admin",
    helper: "Controls adding or editing Districts, Blocks, Institutions, Categories & Academic Years.",
    defaults: { student: "—", me: "View", counsellor: "View", admin: "Restricted", super_admin: "Full control", client: "Filter" },
    options: {
      student: [{ value: "—", label: "No access" }],
      me: [
        { value: "View", label: "Read-only dropdowns" },
        { value: "—", label: "No access" },
      ],
      counsellor: [
        { value: "View", label: "Read-only dropdowns" },
        { value: "—", label: "No access" },
      ],
      admin: [
        { value: "Restricted", label: "Blocked (Super Admin only)" },
        { value: "View only", label: "View master lists only" },
        { value: "Full control", label: "Full control (Same as Super Admin)" },
      ],
      client: [
        { value: "Filter", label: "Use as report filters only" },
        { value: "—", label: "No access" },
      ],
    },
  },
  programme_settings: {
    category: "Governance & admin",
    helper: "Controls exporting reports (CSV/Excel/PDF), viewing audit logs, and changing platform settings.",
    defaults: { student: "Own PDF", me: "M&E exports", counsellor: "Case reports", admin: "Permitted reports", super_admin: "Full control", client: "Impact & annexures" },
    options: {
      student: [
        { value: "Own PDF", label: "Download own assessment & session PDFs" },
        { value: "View only", label: "View on screen only (No download)" },
        { value: "—", label: "Blocked" },
      ],
      me: [
        { value: "M&E exports", label: "Download M&E & verification reports" },
        { value: "View only", label: "View on screen only (No download)" },
        { value: "Restricted", label: "Blocked" },
      ],
      counsellor: [
        { value: "Case reports", label: "Download assigned student reports" },
        { value: "View only", label: "View on screen only (No download)" },
        { value: "Restricted", label: "Blocked" },
      ],
      admin: [
        { value: "Permitted reports", label: "Download permitted Admin reports" },
        { value: "Full control", label: "Full control (Same as Super Admin: Settings, Audit & Reports)" },
        { value: "View only", label: "View on screen only (No download)" },
        { value: "Restricted", label: "Blocked" },
      ],
      client: [
        { value: "Impact & annexures", label: "Download Impact summary & annexures" },
        { value: "View only", label: "View dashboards only (No download)" },
        { value: "Restricted", label: "Blocked" },
      ],
    },
  },
};

function toneForValue(val: string) {
  const lower = val.trim().toLowerCase();
  if (!lower || lower === "—" || lower === "none" || lower === "no access" || lower === "restricted" || lower === "blocked") {
    return "border-rose-200 bg-rose-50/70 text-rose-800";
  }
  if (
    lower.includes("view") ||
    lower.includes("count") ||
    lower.includes("aggregate") ||
    lower.includes("filter") ||
    lower.includes("request") ||
    lower.includes("summary") ||
    lower === "return"
  ) {
    return "border-amber-200 bg-amber-50/70 text-amber-900";
  }
  return "border-emerald-200 bg-emerald-50/70 text-emerald-900";
}

export default function SuperAdminPermissionsView() {
  const { sa, mutate } = useSuperAdmin();
  const matrix = sa.rbacMatrix || [];
  const permHistory = (sa.auditTrail || []).filter(
    (e: any) =>
      e.action_type === "permission_change" ||
      String(e.action || "").toLowerCase().includes("permission") ||
      String(e.action || "").toLowerCase().includes("rbac"),
  );

  function labelForOption(rowKey: string, roleKey: Exclude<RoleColKey, "super_admin">, val: string) {
    const meta = ROW_METADATA[rowKey];
    const match = meta?.options?.[roleKey]?.find((o) => o.value === val);
    return match ? match.label : val;
  }

  function changeCell(rowKey: string, roleKey: Exclude<RoleColKey, "super_admin">, nextVal: string) {
    const row = matrix.find((r: any) => r.key === rowKey);
    const prevLabel = labelForOption(rowKey, roleKey, row?.[roleKey] || "—");
    const nextLabel = labelForOption(rowKey, roleKey, nextVal);
    mutate(
      "Updated RBAC permission",
      `${row?.label} · ${roleKey}`,
      `Changed "${prevLabel}" → "${nextLabel}"`,
      (state) => {
        state.rbacMatrix = state.rbacMatrix.map((r: any) =>
          r.key === rowKey ? { ...r, [roleKey]: nextVal } : r,
        );
      },
    );
    toast.success(`Updated ${row?.label} for ${roleKey}`);
  }

  function handleResetDefaults() {
    mutate(
      "Reset RBAC matrix defaults",
      "Platform RBAC Matrix",
      "Restored recommended role permissions across all 6 roles",
      (state) => {
        state.rbacMatrix = (state.rbacMatrix || []).map((r: any) => {
          const def = ROW_METADATA[r.key]?.defaults;
          return def ? { ...r, ...def } : r;
        });
      },
    );
    toast.success("Restored recommended default permissions");
  }

  function handleGrantAdminFullPower() {
    mutate(
      "Granted Admin full Super-Admin RBAC power",
      "Admin Role Permissions",
      "Delegated Full control / All access to Admin across every capability in RBAC Matrix",
      (state) => {
        state.rbacMatrix = (state.rbacMatrix || []).map((r: any) => ({
          ...r,
          admin: r.key === "student_records_view" ? "All" : "Full control",
        }));
      },
    );
    toast.success("Admin now has full Super Admin-level permissions across all modules!");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Access governance"
        title="Roles & RBAC permission matrix"
        description="Super Admin holds complete platform authority and can grant any power (including full Super Admin capabilities) to Admin or any role. Green = Allowed, Amber = View-only, Red = Blocked."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="default" onClick={handleGrantAdminFullPower}>
              <Crown className="mr-1.5 h-3.5 w-3.5" /> Grant Admin full Super-Admin power
            </Button>
            <Button size="sm" variant="outline" onClick={handleResetDefaults}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset recommended defaults
            </Button>
          </div>
        }
      />

      {/* Quick Visual Guide */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs">
        <span className="font-semibold text-foreground">Quick guide:</span>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-emerald-900">
          Allowed / Action permitted
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900">
          View-only / Counts / Request-only
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-rose-800">
          Blocked / No access
        </span>
      </div>

      <SectionCard
        title="Interactive RBAC matrix (Enforced across all 6 roles)"
        description="Every row shows only the choices relevant to that capability. Changes take effect immediately across all portals."
        action={<Badge className="gap-1"><LockKeyhole className="h-3 w-3" /> Super Admin only</Badge>}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="w-[260px] py-3 pr-3">Capability / What it controls</th>
                {ROLE_COLUMNS.map((col) => (
                  <th key={col.key} className="py-3 pr-2">
                    <div>{col.label}</div>
                    <div className="text-[10.5px] font-normal text-muted-foreground">{col.subtitle}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row: any) => {
                const rowMeta = ROW_METADATA[row.key];
                return (
                  <tr key={row.key} className="border-b align-top last:border-0">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-foreground">{row.label}</p>
                      {rowMeta && (
                        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{rowMeta.helper}</p>
                      )}
                    </td>
                    {ROLE_COLUMNS.map((col) => {
                      const current = row[col.key] || "—";
                      const lockedSuperAdmin = col.key === "super_admin";
                      if (lockedSuperAdmin) {
                        return (
                          <td key={col.key} className="py-3 pr-2">
                            <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1.5 font-semibold text-primary">
                              <ShieldCheck className="h-3 w-3" /> {current}
                            </span>
                          </td>
                        );
                      }
                      const roleKey = col.key as Exclude<RoleColKey, "super_admin">;
                      const baseOpts: OptDef[] = rowMeta?.options?.[roleKey] || [{ value: current, label: current }];
                      const opts = baseOpts.some((o) => o.value === current)
                        ? baseOpts
                        : [{ value: current, label: current }, ...baseOpts];
                      return (
                        <td key={col.key} className="py-3 pr-2">
                          <select
                            aria-label={`${row.label} permission for ${col.label}`}
                            value={current}
                            onChange={(e) => changeCell(row.key, roleKey, e.target.value)}
                            className={`h-9 w-full min-w-[140px] rounded-md border px-2 text-xs font-medium ${toneForValue(current)}`}
                          >
                            {opts.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        title={`Role & permission change history (${permHistory.length})`}
        description="Every RBAC matrix update or role reassignment is logged with actor and timestamp"
        action={
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadTableCsv(
                  "permission-change-history",
                  [
                    { key: "timestamp", label: "Date & Time" },
                    { key: "actor", label: "Performed By" },
                    { key: "action", label: "Action" },
                    { key: "target", label: "Target" },
                    { key: "detail", label: "Details" },
                  ],
                  permHistory,
                )
              }
            >
              <Download className="mr-1 h-3.5 w-3.5" /> CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadTableExcel(
                  "permission-change-history",
                  "Permission Changes",
                  [
                    { key: "timestamp", label: "Date & Time" },
                    { key: "actor", label: "Performed By" },
                    { key: "action", label: "Action" },
                    { key: "target", label: "Target" },
                    { key: "detail", label: "Details" },
                  ],
                  permHistory,
                )
              }
            >
              Excel
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                downloadTablePdf(
                  "permission-change-history",
                  "Role & Permission Change History",
                  "Audit trail of RBAC matrix changes",
                  [
                    { key: "timestamp", label: "Date & Time" },
                    { key: "actor", label: "Actor" },
                    { key: "target", label: "Target" },
                    { key: "detail", label: "Change Detail" },
                  ],
                  permHistory.map((p: any) => ({ ...p, timestamp: formatDateTime(p.timestamp) })),
                )
              }
            >
              PDF
            </Button>
          </div>
        }
      >
        {permHistory.length === 0 ? (
          <p className="py-4 text-xs text-muted-foreground">No permission changes recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-2">Date &amp; time</th>
                  <th>Performed by</th>
                  <th>Action</th>
                  <th>Target</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {permHistory.map((item: any) => (
                  <tr key={item.id} className="border-b last:border-0">
                    <td className="py-2.5 text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><History className="h-3 w-3" /> {formatDateTime(item.timestamp)}</span>
                    </td>
                    <td className="font-medium">{item.actor}</td>
                    <td><Badge variant="outline">{item.action}</Badge></td>
                    <td>{item.target}</td>
                    <td className="text-muted-foreground">{item.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
