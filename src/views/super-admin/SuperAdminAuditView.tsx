"use client";

import { useMemo, useState } from "react";
import { FileClock, Layers } from "lucide-react";
import { toast } from "sonner";
import { useSuperAdmin } from "@/components/super-admin/SuperAdminProvider";
import { DownloadFormatBar } from "@/components/common/DownloadFormatBar";
import { CardTable } from "@/components/common/CardTable";
import { InsetList, InsetListItem } from "@/components/common/InsetList";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { btn } from "@/components/client/ui";
import { downloadMultiSheetExcel, downloadTableCsv, downloadTableExcel, downloadTablePdf, type ExportColumn } from "@/lib/reportExports";
import { formatDateTime } from "@/lib/format";
import { extractStudentRef } from "@/lib/demoStoreOps";
import { cn } from "@/lib/utils";

type GovernanceReportKey =
  | "student_lifecycle"
  | "impact_report"
  | "audit_logs"
  | "user_activity"
  | "permission_changes"
  | "programme_report"
  | "assessment_report"
  | "retake_report"
  | "admin_activity";

const GOV_REPORTS: Array<{ key: GovernanceReportKey; label: string; desc: string }> = [
  { key: "student_lifecycle", label: "Student Lifecycle Audit", desc: "Who created, verified, corrected, assessed, assigned & counselled each student" },
  { key: "audit_logs", label: "Full Platform Audit Logs", desc: "Complete filtered audit trail across all roles — downloadable CSV/Excel/PDF" },
  { key: "impact_report", label: "Overall Programme Impact Report", desc: "Executive KPIs + underlying annexure sheets across cohorts" },
  { key: "user_activity", label: "User Activity Report", desc: "Account status, assigned roles and recent activity" },
  { key: "permission_changes", label: "Role & Permission History", desc: "RBAC updates and role reassignments" },
  { key: "programme_report", label: "Programme Summary Report", desc: "Registration Base vs Programme Base by student" },
  { key: "assessment_report", label: "Assessment Statistics Report", desc: "106-question attempts, MBTI & RIASEC profiles" },
  { key: "retake_report", label: "Retake Requests Report", desc: "Retake requests, M&E remarks and reissued codes" },
  { key: "admin_activity", label: "Administrative Activity Report", desc: "Super Admin & Admin configuration & data actions" },
];

const LIFECYCLE_TYPES = new Set([
  "student_update",
  "bulk_upload",
  "verification",
  "assessment",
  "counselling",
]);

function entryStudentRef(entry: any) {
  return String(entry.student_ref || extractStudentRef(entry.target) || extractStudentRef(entry.detail) || "").toUpperCase();
}

export default function SuperAdminAuditView() {
  const { sa, students, assessments, sessions, retakeRequests, search: globalSearch, mutate } = useSuperAdmin();
  const [reportKey, setReportKey] = useState<GovernanceReportKey>("student_lifecycle");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [actionTypeFilter, setActionTypeFilter] = useState("all");
  const [studentFilter, setStudentFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [instFilter, setInstFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [reportPage, setReportPage] = useState(1);
  const [reportPageSize, setReportPageSize] = useState(10);

  const auditTrail = sa.auditTrail || [];
  const effectiveQuery = (query || globalSearch).trim().toLowerCase();
  const roles = [...new Set(auditTrail.map((a: any) => a.role).filter(Boolean))] as string[];
  const actionTypes = [...new Set(auditTrail.map((a: any) => a.action_type).filter(Boolean))] as string[];
  const districts = [...new Set(students.map((s) => s.district).filter(Boolean))] as string[];
  const institutions = [...new Set(students.map((s) => s.school).filter(Boolean))] as string[];
  const studentOptions = useMemo(
    () =>
      [...students]
        .map((s) => ({ value: s.student_ref, label: `${s.student_ref} · ${s.full_name}` }))
        .filter((s) => s.value)
        .sort((a, b) => a.value.localeCompare(b.value)),
    [students],
  );

  const filteredAudit = useMemo(() => {
    return [...auditTrail]
      .filter((entry: any) => {
        const d = String(entry.timestamp || "").slice(0, 10);
        const ref = entryStudentRef(entry);
        const qOk =
          !effectiveQuery ||
          `${entry.actor} ${entry.action} ${entry.target} ${entry.detail} ${entry.district || ""} ${entry.institution || ""} ${ref} ${entry.student_name || ""}`
            .toLowerCase()
            .includes(effectiveQuery);
        const rOk = roleFilter === "all" || entry.role === roleFilter;
        const atOk = actionTypeFilter === "all" || (entry.action_type || "student_update") === actionTypeFilter;
        const sOk = studentFilter === "all" || ref === studentFilter;
        const dOk = districtFilter === "all" || (entry.district || "East Khasi Hills") === districtFilter;
        const iOk = instFilter === "all" || (entry.institution || "") === instFilter;
        const fOk = !dateFrom || d >= dateFrom;
        const tOk = !dateTo || d <= dateTo;
        return qOk && rOk && atOk && sOk && dOk && iOk && fOk && tOk;
      })
      .sort((a: any, b: any) => {
        const factor = sortDir === "asc" ? 1 : -1;
        return String(a.timestamp || "").localeCompare(String(b.timestamp || "")) * factor;
      });
  }, [auditTrail, effectiveQuery, roleFilter, actionTypeFilter, studentFilter, districtFilter, instFilter, dateFrom, dateTo, sortDir]);

  const lifecycleAudit = useMemo(
    () =>
      filteredAudit.filter((entry: any) => {
        const type = entry.action_type || inferLifecycleType(entry.action);
        return LIFECYCLE_TYPES.has(type) && Boolean(entryStudentRef(entry) || /student|registration|assessment|counsell|session|verif|correct|assign/i.test(entry.action));
      }),
    [filteredAudit],
  );

  function inferLifecycleType(action: string) {
    const lower = String(action || "").toLowerCase();
    if (lower.includes("verif") || lower.includes("return") || lower.includes("exception")) return "verification";
    if (lower.includes("assessment") || lower.includes("paper") || lower.includes("retake")) return "assessment";
    if (lower.includes("counsell") || lower.includes("session") || lower.includes("assign")) return "counselling";
    if (lower.includes("bulk") || lower.includes("import") || lower.includes("upload") || lower.includes("assisted")) return "bulk_upload";
    return "student_update";
  }

  const pagedAudit = filteredAudit.slice((page - 1) * pageSize, page * pageSize);

  const filteredScopeData = useMemo(() => {
    const filteredStudents = students.filter((s) => {
      const regDate = String(s.registered_on || "").slice(0, 10);
      const qOk =
        !effectiveQuery ||
        `${s.full_name} ${s.student_ref} ${s.school} ${s.district} ${s.grade} ${s.counsellor_name || ""}`
          .toLowerCase()
          .includes(effectiveQuery);
      const dOk = districtFilter === "all" || s.district === districtFilter;
      const iOk = instFilter === "all" || s.school === instFilter;
      const fOk = !dateFrom || !regDate || regDate >= dateFrom;
      const tOk = !dateTo || !regDate || regDate <= dateTo;
      return qOk && dOk && iOk && fOk && tOk;
    });
    const scopedStudentsForNonDate = students.filter(
      (s) => (districtFilter === "all" || s.district === districtFilter) && (instFilter === "all" || s.school === instFilter),
    );
    const filteredRefs = new Set(filteredStudents.map((s) => s.student_ref));
    const scopeRefs = new Set(scopedStudentsForNonDate.map((s) => s.student_ref));

    const filteredAssessments = assessments.filter((a) => {
      const compDate = String(a.completed_on || a.taken_date || "").slice(0, 10);
      const qOk =
        !effectiveQuery ||
        `${a.student_ref} ${a.title} ${a.mbti_type || ""} ${a.interest_primary || ""}`.toLowerCase().includes(effectiveQuery);
      const fOk = !dateFrom || !compDate || compDate >= dateFrom;
      const tOk = !dateTo || !compDate || compDate <= dateTo;
      return scopeRefs.has(a.student_ref) && qOk && fOk && tOk;
    });

    const filteredSessions = (sessions || []).filter((sess: any) => {
      const sDate = String(sess.scheduled_for || sess.scheduled_date || "").slice(0, 10);
      const fOk = !dateFrom || !sDate || sDate >= dateFrom;
      const tOk = !dateTo || !sDate || sDate <= dateTo;
      return (!sess.student_ref || filteredRefs.has(sess.student_ref)) && fOk && tOk;
    });

    const filteredRetakes = (retakeRequests || []).filter((r: any) => {
      const rDate = String(r.requested_at || r.reviewed_at || "").slice(0, 10);
      const qOk =
        !effectiveQuery ||
        `${r.request_ref || ""} ${r.student_ref} ${r.student_name} ${r.reason || ""} ${r.remarks || ""}`
          .toLowerCase()
          .includes(effectiveQuery);
      const fOk = !dateFrom || !rDate || rDate >= dateFrom;
      const tOk = !dateTo || !rDate || rDate <= dateTo;
      return scopeRefs.has(r.student_ref) && qOk && fOk && tOk;
    });

    const filteredAccounts = (sa.accounts || []).filter((a: any) => {
      const qOk =
        !effectiveQuery ||
        `${a.full_name} ${a.email} ${a.workspace} ${a.scope || ""}`.toLowerCase().includes(effectiveQuery);
      const rOk = roleFilter === "all" || a.workspace.toLowerCase() === roleFilter.toLowerCase() || (roleFilter === "M&E" && a.workspace === "me") || (roleFilter === "Super Admin" && a.workspace === "super_admin");
      const dOk = districtFilter === "all" || String(a.scope || "").includes(districtFilter) || String(a.scope || "").toLowerCase().includes("all");
      return qOk && rOk && dOk;
    });

    return { filteredStudents, filteredAssessments, filteredSessions, filteredRetakes, filteredAccounts };
  }, [students, assessments, sessions, retakeRequests, sa.accounts, effectiveQuery, roleFilter, districtFilter, instFilter, dateFrom, dateTo]);

  const activeReportDef = GOV_REPORTS.find((g) => g.key === reportKey) || GOV_REPORTS[0];

  const activeReportData = useMemo<{ title: string; columns: ExportColumn[]; rows: Record<string, any>[] }>(() => {
    const { filteredStudents, filteredAssessments, filteredSessions, filteredRetakes, filteredAccounts } = filteredScopeData;

    if (reportKey === "impact_report") {
      const regBase = filteredStudents.length;
      const progBase = filteredStudents.filter((s) => s.registration_status === "verified").length;
      const assessedCount = filteredStudents.filter((s) => s.assessment_status === "completed").length;
      const coachAssigned = filteredStudents.filter((s) => Boolean(s.counsellor_email)).length;
      const periodLabel = dateFrom || dateTo ? `${dateFrom || "Start"} to ${dateTo || "Today"}` : "All dates";
      return {
        title: "Super Admin — Overall Programme Impact Report",
        columns: [
          { key: "metric", label: "Programme Indicator" },
          { key: "value", label: "Value" },
          { key: "scope", label: "Filter Scope & Period" },
        ],
        rows: [
          { metric: "Registration Base (All Submitted)", value: regBase, scope: `${districtFilter} / ${instFilter} · ${periodLabel}` },
          { metric: "Programme Base (M&E Verified)", value: progBase, scope: `${districtFilter} / ${instFilter} · ${periodLabel}` },
          { metric: "Verification Rate (%)", value: regBase ? `${Math.round((progBase / regBase) * 100)}%` : "0%", scope: "Verified / Registration Base" },
          { metric: "106-Question Assessments Completed", value: assessedCount, scope: `${filteredAssessments.length} report attempt(s) in window` },
          { metric: "Retake Requests Logged", value: filteredRetakes.length, scope: `${filteredRetakes.filter((r: any) => r.status === "pending_approval" || r.status === "pending").length} pending` },
          { metric: "Counsellors Assigned", value: coachAssigned, scope: `${filteredSessions.length} 1-on-1 session(s) in scope` },
        ],
      };
    }
    if (reportKey === "retake_report") {
      return {
        title: "Super Admin — Assessment Retake Requests Report",
        columns: [
          { key: "request_ref", label: "Request Ref" },
          { key: "student_ref", label: "Student Ref" },
          { key: "student_name", label: "Student" },
          { key: "previous_attempt", label: "Prior Attempt #" },
          { key: "reason", label: "Student Reason" },
          { key: "status", label: "Decision" },
          { key: "issued_code", label: "Issued Code" },
          { key: "remarks", label: "M&E Remarks" },
        ],
        rows: filteredRetakes.map((r: any) => ({
          ...r,
          request_ref: r.request_ref || r.id,
          issued_code: r.issued_code || r.reissued_code || "—",
          remarks: r.remarks || r.me_remarks || "—",
        })),
      };
    }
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
        rows: filteredAccounts.map((a: any) => ({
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
          { key: "counsellor_name", label: "Assigned Counsellor" },
        ],
        rows: filteredStudents.map((s) => ({
          ...s,
          counsellor_name: s.counsellor_name || "Unassigned",
        })),
      };
    }
    if (reportKey === "assessment_report") {
      return {
        title: "Super Admin — Assessment Statistics Report",
        columns: [
          { key: "student_ref", label: "Student Ref" },
          { key: "attempt_number", label: "Attempt #" },
          { key: "title", label: "Module" },
          { key: "completed_on", label: "Date" },
          { key: "mbti_type", label: "MBTI Profile" },
          { key: "interest_primary", label: "Primary Profile Cluster" },
        ],
        rows: filteredAssessments.map((a) => ({
          ...a,
          attempt_number: a.attempt_number || 1,
        })),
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
    if (reportKey === "student_lifecycle") {
      return {
        title: "Super Admin — Student Lifecycle Audit History",
        columns: [
          { key: "timestamp", label: "Date & Time" },
          { key: "student_ref", label: "Student Ref" },
          { key: "student_name", label: "Student" },
          { key: "actor", label: "Performed By" },
          { key: "role", label: "Role" },
          { key: "action_type", label: "Event Type" },
          { key: "action", label: "Action" },
          { key: "status", label: "Status" },
          { key: "institution", label: "Institution" },
          { key: "detail", label: "Detail" },
        ],
        rows: lifecycleAudit.map((r: any) => ({
          ...r,
          timestamp: formatDateTime(r.timestamp),
          student_ref: entryStudentRef(r) || "—",
          student_name: r.student_name || "—",
          action_type: (r.action_type || "student_update").replaceAll("_", " "),
          status: r.status || "recorded",
        })),
      };
    }
    return {
      title: "Super Admin — Full Platform Audit Trail",
      columns: [
        { key: "timestamp", label: "Date & Time" },
        { key: "student_ref", label: "Student Ref" },
        { key: "actor", label: "Performed By" },
        { key: "role", label: "Role" },
        { key: "action_type", label: "Event Type" },
        { key: "action", label: "Action" },
        { key: "target", label: "Record Reference" },
        { key: "status", label: "Status" },
        { key: "detail", label: "Relevant Details" },
      ],
      rows: filteredAudit.map((r: any) => ({
        ...r,
        timestamp: formatDateTime(r.timestamp),
        student_ref: entryStudentRef(r) || "—",
        action_type: (r.action_type || "student_update").replaceAll("_", " "),
        status: r.status || "recorded",
      })),
    };
  }, [reportKey, filteredScopeData, filteredAudit, lifecycleAudit, districtFilter, instFilter, dateFrom, dateTo]);

  const pagedReportRows = activeReportData.rows.slice(
    (reportPage - 1) * reportPageSize,
    reportPage * reportPageSize,
  );

  async function handleExport(kind: "csv" | "excel" | "pdf") {
    const { title, columns, rows } = activeReportData;
    const slug = `avenues-super-admin-${reportKey}`;
    const meta: Array<[string, string]> = [
      ["Report", title],
      ["Role Filter", roleFilter],
      ["Action Type Filter", actionTypeFilter],
      ["Student Filter", studentFilter],
      ["District Filter", districtFilter],
      ["Institution Filter", instFilter],
      ["Date Window", dateFrom || dateTo ? `${dateFrom || "start"} to ${dateTo || "today"}` : "All dates"],
      ["Total Records", String(rows.length)],
      ["Download access", "Super Admin (full) · Admin when programme_settings permits export"],
    ];
    if (kind === "csv") {
      downloadTableCsv(slug, columns, rows, meta);
      toast.success(`Exported ${title} (CSV)`);
    } else if (kind === "excel") {
      downloadTableExcel(slug, title, columns, rows, meta);
      toast.success(`Exported ${title} (Excel .xls)`);
    } else {
      await downloadTablePdf(slug, title, "Generated with active Super Admin governance filters", columns, rows, meta);
      toast.success(`Exported ${title} (PDF)`);
    }
    mutate(
      `Exported governance report (${kind.toUpperCase()})`,
      title,
      `${rows.length} record(s) · District: ${districtFilter} · Inst: ${instFilter}`,
      () => {},
    );
  }

  const LIFECYCLE_COLUMNS: ExportColumn[] = [
    { key: "timestamp", label: "Date & Time" },
    { key: "student_ref", label: "Student Ref" },
    { key: "student_name", label: "Student" },
    { key: "actor", label: "Performed By" },
    { key: "role", label: "Role" },
    { key: "action_type", label: "Event Type" },
    { key: "action", label: "Action" },
    { key: "status", label: "Status" },
    { key: "detail", label: "Detail" },
  ];

  const FULL_AUDIT_COLUMNS: ExportColumn[] = [
    { key: "timestamp", label: "Date & Time" },
    { key: "student_ref", label: "Student Ref" },
    { key: "actor", label: "Performed By" },
    { key: "role", label: "Role" },
    { key: "action_type", label: "Event Type" },
    { key: "action", label: "Action" },
    { key: "target", label: "Record Reference" },
    { key: "status", label: "Status" },
    { key: "detail", label: "Detail" },
  ];

  function lifecycleRows() {
    return lifecycleAudit.map((r: any) => ({
      ...r,
      timestamp: formatDateTime(r.timestamp),
      student_ref: entryStudentRef(r) || "—",
      student_name: r.student_name || "—",
      action_type: (r.action_type || "student_update").replaceAll("_", " "),
      status: r.status || "recorded",
    }));
  }

  function fullAuditRows() {
    return filteredAudit.map((r: any) => ({
      ...r,
      timestamp: formatDateTime(r.timestamp),
      student_ref: entryStudentRef(r) || "—",
      action_type: (r.action_type || "student_update").replaceAll("_", " "),
      status: r.status || "recorded",
    }));
  }

  async function exportLifecyclePack(kind: "csv" | "excel" | "pdf") {
    const rows = lifecycleRows();
    const meta: Array<[string, string]> = [
      ["Report", "Student Lifecycle Audit"],
      ["Student Filter", studentFilter],
      ["Total Records", String(rows.length)],
    ];
    if (kind === "csv") downloadTableCsv("avenues-student-lifecycle-audit", LIFECYCLE_COLUMNS, rows, meta);
    else if (kind === "excel") downloadTableExcel("avenues-student-lifecycle-audit", "Student Lifecycle Audit", LIFECYCLE_COLUMNS, rows, meta);
    else await downloadTablePdf("avenues-student-lifecycle-audit", "Student Lifecycle Audit", "Lifecycle events across create/verify/correct/assess/counsel", LIFECYCLE_COLUMNS, rows, meta);
    toast.success(`Downloaded Student Lifecycle Audit (${kind.toUpperCase()})`);
  }

  async function exportFullAuditPack(kind: "csv" | "excel" | "pdf") {
    const rows = fullAuditRows();
    const meta: Array<[string, string]> = [
      ["Report", "Full Platform Audit Trail"],
      ["Student Filter", studentFilter],
      ["Total Records", String(rows.length)],
    ];
    if (kind === "csv") downloadTableCsv("avenues-full-platform-audit", FULL_AUDIT_COLUMNS, rows, meta);
    else if (kind === "excel") downloadTableExcel("avenues-full-platform-audit", "Full Platform Audit Trail", FULL_AUDIT_COLUMNS, rows, meta);
    else await downloadTablePdf("avenues-full-platform-audit", "Full Platform Audit Trail", "Complete filtered audit trail across all roles", FULL_AUDIT_COLUMNS, rows, meta);
    toast.success(`Downloaded Full Platform Audit Trail (${kind.toUpperCase()})`);
  }

  function handleExportAnnexures() {
    const { filteredStudents, filteredAssessments, filteredSessions, filteredRetakes } = filteredScopeData;

    const meta: Array<[string, string]> = [
      ["Report", "Overall Programme Impact Report — Supporting Annexures"],
      ["District Filter", districtFilter],
      ["Institution Filter", instFilter],
      ["Date Window", dateFrom || dateTo ? `${dateFrom || "start"} to ${dateTo || "today"}` : "All dates"],
    ];

    const profileCounts = new Map<string, number>();
    filteredAssessments.forEach((a) => {
      const k = `${a.mbti_type || "—"} (${a.interest_primary || "General"})`;
      profileCounts.set(k, (profileCounts.get(k) || 0) + 1);
    });

    downloadMultiSheetExcel("avenues-programme-impact-annexures", [
      {
        sheetName: "Executive Summary",
        meta,
        columns: [
          { key: "indicator", label: "Indicator" },
          { key: "value", label: "Value" },
        ],
        rows: [
          { indicator: "Registration Base", value: filteredStudents.length },
          { indicator: "Programme Base (Verified)", value: filteredStudents.filter((s) => s.registration_status === "verified").length },
          { indicator: "Pending / Returned", value: filteredStudents.filter((s) => s.registration_status !== "verified").length },
          { indicator: "106Q Assessments Completed", value: filteredStudents.filter((s) => s.assessment_status === "completed").length },
          { indicator: "Counselling Sessions Logged", value: filteredSessions.length },
        ],
      },
      {
        sheetName: "Student Roster & Base",
        meta,
        columns: [
          { key: "student_ref", label: "Reg Ref" },
          { key: "full_name", label: "Student Name" },
          { key: "district", label: "District" },
          { key: "block", label: "Block" },
          { key: "school", label: "Institution" },
          { key: "grade", label: "Class" },
          { key: "registration_status", label: "Verification Status" },
          { key: "code_status", label: "Test Code Status" },
          { key: "counsellor_name", label: "Assigned Counsellor" },
        ],
        rows: filteredStudents.map((s) => ({ ...s, counsellor_name: s.counsellor_name || "Unassigned" })),
      },
      {
        sheetName: "Assessment Analytics",
        meta,
        columns: [
          { key: "student_ref", label: "Student Ref" },
          { key: "attempt_number", label: "Attempt #" },
          { key: "completed_on", label: "Completion Date" },
          { key: "mbti_type", label: "MBTI Profile" },
          { key: "interest_primary", label: "Primary Interest" },
        ],
        rows: filteredAssessments.map((a) => ({ ...a, attempt_number: a.attempt_number || 1 })),
      },
      {
        sheetName: "Psychometric Profiles",
        meta,
        columns: [
          { key: "profile", label: "Psychometric & RIASEC Profile" },
          { key: "count", label: "Student Count" },
        ],
        rows: [...profileCounts.entries()].map(([profile, count]) => ({ profile, count })),
      },
      {
        sheetName: "Retake Requests",
        meta,
        columns: [
          { key: "request_ref", label: "Request Ref" },
          { key: "student_ref", label: "Student Ref" },
          { key: "student_name", label: "Student" },
          { key: "status", label: "Status" },
          { key: "reason", label: "Reason" },
          { key: "issued_code", label: "Issued Code" },
          { key: "remarks", label: "M&E Remarks" },
        ],
        rows: filteredRetakes.map((r: any) => ({
          ...r,
          request_ref: r.request_ref || r.id,
          issued_code: r.issued_code || r.reissued_code || "—",
          remarks: r.remarks || r.me_remarks || "—",
        })),
      },
      {
        sheetName: "Counselling Activity",
        meta,
        columns: [
          { key: "student_ref", label: "Student Ref" },
          { key: "title", label: "Session Topic / Focus" },
          { key: "session_type", label: "Mode" },
          { key: "scheduled_date", label: "Date" },
          { key: "status", label: "Status" },
        ],
        rows: filteredSessions.map((sess: any) => ({
          student_ref: sess.student_ref || "—",
          title: sess.focus || sess.title || "1-on-1 Counselling Session",
          session_type: sess.mode === "video" || sess.mode === "online" ? "Online 1-on-1" : "In-person 1-on-1",
          scheduled_date: String(sess.scheduled_for || sess.scheduled_date || "").slice(0, 10) || "—",
          status: sess.status || "recorded",
        })),
      },
      {
        sheetName: "Audit Trail",
        meta,
        columns: [
          { key: "timestamp", label: "Date & Time" },
          { key: "student_ref", label: "Student Ref" },
          { key: "actor", label: "Performed By" },
          { key: "role", label: "Role" },
          { key: "action_type", label: "Event Type" },
          { key: "action", label: "Action" },
          { key: "target", label: "Record Ref" },
          { key: "status", label: "Status" },
          { key: "detail", label: "Detail" },
        ],
        rows: filteredAudit.map((r: any) => ({
          ...r,
          timestamp: formatDateTime(r.timestamp),
          student_ref: entryStudentRef(r) || "—",
          action_type: (r.action_type || "student_update").replaceAll("_", " "),
          status: r.status || "recorded",
        })),
      },
    ]);
    mutate(
      "Exported Programme Impact Annexures (.xls)",
      "Overall Programme Impact Annexures (7 sheets)",
      `${filteredStudents.length} students · District: ${districtFilter} · Inst: ${instFilter}`,
      () => {},
    );
    toast.success("Downloaded Overall Programme Impact Annexures (.xls, 7 sheets)");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super admin · Audit trail & governance reports"
        title="Platform audit logs & reports"
        description="Full student lifecycle audit — create/upload, verify, correct, assess, counsellor assign, request, open, complete session. Download CSV/Excel/PDF (Super Admin; Admin if programme export is permitted)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DownloadFormatBar
              label={activeReportDef.label}
              onDownload={{
                excel: () => void handleExport("excel"),
                csv: () => void handleExport("csv"),
                pdf: () => void handleExport("pdf"),
              }}
            />
            <button type="button" onClick={handleExportAnnexures} className={btn.outline}>
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Impact Annexures
            </button>
          </div>
        }
      />

      {/* Shared Governance & Report Filters */}
      <FilterBar
        searchValue={query}
        onSearchChange={(v) => { setQuery(v); setPage(1); setReportPage(1); }}
        searchPlaceholder="Search actor, student, ref, institution or change detail…"
        selects={[
          {
            key: "role",
            label: "Role",
            value: roleFilter,
            onChange: (v) => { setRoleFilter(v); setPage(1); setReportPage(1); },
            options: roles.map((r) => ({ value: r, label: r })),
          },
          {
            key: "action_type",
            label: "Action Type",
            value: actionTypeFilter,
            onChange: (v) => { setActionTypeFilter(v); setPage(1); setReportPage(1); },
            options: actionTypes.map((a) => ({ value: a, label: a.replaceAll("_", " ") })),
          },
          {
            key: "student",
            label: "Student",
            value: studentFilter,
            onChange: (v) => { setStudentFilter(v); setPage(1); setReportPage(1); },
            options: studentOptions,
          },
          {
            key: "district",
            label: "District",
            value: districtFilter,
            onChange: (v) => { setDistrictFilter(v); setPage(1); setReportPage(1); },
            options: districts.map((d) => ({ value: d, label: d })),
          },
          {
            key: "institution",
            label: "Institution",
            value: instFilter,
            onChange: (v) => { setInstFilter(v); setPage(1); setReportPage(1); },
            options: institutions.map((i) => ({ value: i, label: i })),
          },
        ]}
        dateRange={{
          from: dateFrom,
          to: dateTo,
          onFromChange: (v) => { setDateFrom(v); setPage(1); setReportPage(1); },
          onToChange: (v) => { setDateTo(v); setPage(1); setReportPage(1); },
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
          setStudentFilter("all");
          setDistrictFilter("all");
          setInstFilter("all");
          setDateFrom("");
          setDateTo("");
          setPage(1);
          setReportPage(1);
        }}
        filteredCount={activeReportData.rows.length}
        totalCount={auditTrail.length}
      />

      {/* Governance report picker — inset white cards on peach (dashboard list pattern) */}
      <SectionCard
        title="Governance reports"
        description="Pick a report, then download Excel / CSV / PDF with the active filters"
      >
        <InsetList>
          {GOV_REPORTS.map((rep, idx) => {
            const active = rep.key === reportKey;
            return (
              <InsetListItem key={rep.key} className="!p-0">
                <button
                  type="button"
                  onClick={() => {
                    setReportKey(rep.key);
                    setReportPage(1);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                    active ? "bg-[#FFF1E1]" : "hover:bg-[#FFF8F0]",
                  )}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#B35D2D]/30 bg-[#F5F1EC] text-xs font-bold text-[#4A2410]">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn("truncate text-sm font-semibold text-[#4A2410]", active && "text-primary")}>
                      {rep.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{rep.desc}</p>
                  </div>
                  <Badge
                    className={cn(
                      "shrink-0 border-border bg-secondary/60 text-[#4A2410]",
                      active && "border-primary/40 bg-primary/10 text-primary",
                    )}
                  >
                    {active ? "Selected" : "Open"}
                  </Badge>
                </button>
              </InsetListItem>
            );
          })}
        </InsetList>
      </SectionCard>

      {/* Selected report preview — white card rows on peach */}
      <SectionCard
        title={`${activeReportDef.label} (${activeReportData.rows.length})`}
        description={`${activeReportDef.desc} — updates live with the filters above and matches your CSV/Excel/PDF exports.`}
        action={
          <DownloadFormatBar
            label={activeReportDef.label}
            onDownload={{
              excel: () => void handleExport("excel"),
              csv: () => void handleExport("csv"),
              pdf: () => void handleExport("pdf"),
            }}
          />
        }
      >
        <div className="space-y-4">
          <CardTable minWidth={680}>
            <thead>
              <tr>
                {activeReportData.columns.map((c) => (
                  <th key={c.key}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagedReportRows.map((row, idx) => (
                <tr key={idx}>
                  {activeReportData.columns.map((c) => (
                    <td key={c.key}>
                      {c.key === "status" || c.key === "registration_status" || c.key === "assessment_status" ? (
                        <Badge
                          variant={
                            row[c.key] === "verified" ||
                            row[c.key] === "Active" ||
                            row[c.key] === "completed" ||
                            row[c.key] === "approved"
                              ? "default"
                              : "secondary"
                          }
                        >
                          {String(row[c.key] ?? "—").replaceAll("_", " ")}
                        </Badge>
                      ) : (
                        String(row[c.key] ?? "—")
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              {pagedReportRows.length === 0 && (
                <tr>
                  <td colSpan={activeReportData.columns.length} className="!rounded-xl !border !border-[#B35D2D]/45 py-6 text-center text-muted-foreground">
                    No matching records for the active report and filters.
                  </td>
                </tr>
              )}
            </tbody>
          </CardTable>

          <PaginationBar
            page={reportPage}
            pageSize={reportPageSize}
            total={activeReportData.rows.length}
            onPageChange={setReportPage}
            onPageSizeChange={(sz) => {
              setReportPageSize(sz);
              setReportPage(1);
            }}
          />
        </div>
      </SectionCard>

      {/* Live multi-role audit trail — same card-row list language */}
      <SectionCard
        title={`Live audit trail (${filteredAudit.length} of ${auditTrail.length})`}
        description="Create/upload · verify · correct · assessment (student or M&E) · counsellor assign · student request · counsellor open/accept/complete"
        action={
          <div className="flex flex-col items-stretch gap-2 sm:items-end">
            <DownloadFormatBar
              label="Student Lifecycle Audit"
              onDownload={{
                excel: () => void exportLifecyclePack("excel"),
                csv: () => void exportLifecyclePack("csv"),
                pdf: () => void exportLifecyclePack("pdf"),
              }}
            />
            <DownloadFormatBar
              label="Full Platform Audit Trail"
              onDownload={{
                excel: () => void exportFullAuditPack("excel"),
                csv: () => void exportFullAuditPack("csv"),
                pdf: () => void exportFullAuditPack("pdf"),
              }}
            />
          </div>
        }
      >
        <div className="space-y-4">
          <CardTable minWidth={920}>
            <thead>
              <tr>
                <th>Date &amp; time</th>
                <th>Student</th>
                <th>Performed by</th>
                <th>Role</th>
                <th>Event</th>
                <th>Action</th>
                <th>Status</th>
                <th>Change detail</th>
              </tr>
            </thead>
            <tbody>
              {pagedAudit.map((entry: any) => (
                <tr key={entry.id}>
                  <td className="text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <FileClock className="h-3 w-3" aria-hidden="true" /> {formatDateTime(entry.timestamp)}
                    </span>
                  </td>
                  <td>
                    <p className="font-medium text-[#4A2410]">{entryStudentRef(entry) || "—"}</p>
                    {entry.student_name ? (
                      <p className="text-[10px] text-muted-foreground">{entry.student_name}</p>
                    ) : null}
                  </td>
                  <td className="font-medium">{entry.actor}</td>
                  <td>
                    <Badge variant="outline">{entry.role}</Badge>
                  </td>
                  <td className="capitalize text-muted-foreground">
                    {String(entry.action_type || "student_update").replaceAll("_", " ")}
                  </td>
                  <td className="font-semibold text-[#4A2410]">{entry.action}</td>
                  <td>
                    <Badge variant="secondary">{entry.status || "recorded"}</Badge>
                  </td>
                  <td className="text-muted-foreground">{entry.detail}</td>
                </tr>
              ))}
              {pagedAudit.length === 0 && (
                <tr>
                  <td colSpan={8} className="!rounded-xl !border !border-[#B35D2D]/45 py-6 text-center text-muted-foreground">
                    No audit entries match the active filters.
                  </td>
                </tr>
              )}
            </tbody>
          </CardTable>

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={filteredAudit.length}
            onPageChange={setPage}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPage(1);
            }}
          />
        </div>
      </SectionCard>
    </div>
  );
}
