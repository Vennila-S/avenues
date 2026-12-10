"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Compass,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Route,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadIndividualCounsellingReport } from "@/lib/counsellingReports";
import {
  downloadCompletePortfolioPdf,
  downloadSessionReportPdf,
  downloadStudentAssessmentPdf,
} from "@/lib/studentAssessmentEngine";
import { downloadTableCsv, downloadTableExcel, type ExportColumn } from "@/lib/reportExports";
import { MACRO_PROFILES } from "@/lib/macroProfiling";
import { hasRbacPermission } from "@/lib/rbac";
import { formatDate } from "@/lib/format";
import { normalizeReportLang, REPORT_PDF_LANGUAGES } from "@/lib/reportLanguages";

type DownloadFormat = "pdf" | "excel" | "csv";

function ReportDownloadMenu({
  disabled,
  onSelect,
  label = "Download",
  size = "sm",
  variant = "outline",
}: {
  disabled?: boolean;
  onSelect: (format: DownloadFormat) => void | Promise<void>;
  label?: string;
  size?: "sm" | "default";
  variant?: "outline" | "default";
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size={size} variant={variant} className={size === "sm" ? "h-7 px-2" : undefined} disabled={disabled}>
          <Download className="mr-1 h-3.5 w-3.5" />
          {label}
          <ChevronDown className="ml-1 h-3.5 w-3.5 opacity-70" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[10rem]">
        <DropdownMenuItem onSelect={() => void onSelect("pdf")}>
          <FileText className="mr-2 h-3.5 w-3.5" /> PDF
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void onSelect("excel")}>
          <FileSpreadsheet className="mr-2 h-3.5 w-3.5" /> Excel
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void onSelect("csv")}>
          <Download className="mr-2 h-3.5 w-3.5" /> CSV
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function exportTabular(
  format: "excel" | "csv",
  fileBase: string,
  sheetName: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[],
  meta: Array<[string, string]> = [],
) {
  if (format === "csv") downloadTableCsv(fileBase, columns, rows, meta);
  else downloadTableExcel(fileBase, sheetName, columns, rows, meta);
}

function mentorshipAsGroupItem(item: any) {
  return {
    ...item,
    group_ref: item.session_ref || item.id,
    name: item.title,
    scheduled_date: item.event_date,
    venue: item.institution || item.mode,
    common_discussion: item.common_discussion || item.objective,
    recommendations: item.recommendations || item.feedback_summary,
    next_steps_list: item.next_steps_list,
  };
}

export default function StudentReportsView() {
  const { student, assessments, sessions, groups, mentorshipSessions, guidance } = useStudent();
  const [downloading, setDownloading] = useState(false);
  const [pdfLang, setPdfLang] = useState("en");
  const [previewSession, setPreviewSession] = useState<{ kind: "individual" | "group" | "mentorship"; item: any } | null>(null);

  const [asmQuery, setAsmQuery] = useState("");
  const [asmDateFrom, setAsmDateFrom] = useState("");
  const [asmDateTo, setAsmDateTo] = useState("");
  const [asmSortDir, setAsmSortDir] = useState<"asc" | "desc">("desc");
  const [asmPage, setAsmPage] = useState(1);
  const [asmPageSize, setAsmPageSize] = useState(8);

  const [indQuery, setIndQuery] = useState("");
  const [indStatus, setIndStatus] = useState("all");
  const [indDateFrom, setIndDateFrom] = useState("");
  const [indDateTo, setIndDateTo] = useState("");
  const [indSortDir, setIndSortDir] = useState<"asc" | "desc">("desc");
  const [indPage, setIndPage] = useState(1);
  const [indPageSize, setIndPageSize] = useState(8);

  const [grpQuery, setGrpQuery] = useState("");
  const [grpStatus, setGrpStatus] = useState("all");
  const [grpDateFrom, setGrpDateFrom] = useState("");
  const [grpDateTo, setGrpDateTo] = useState("");
  const [grpSortDir, setGrpSortDir] = useState<"asc" | "desc">("desc");
  const [grpPage, setGrpPage] = useState(1);
  const [grpPageSize, setGrpPageSize] = useState(8);

  const [mmsQuery, setMmsQuery] = useState("");
  const [mmsStatus, setMmsStatus] = useState("all");
  const [mmsDateFrom, setMmsDateFrom] = useState("");
  const [mmsDateTo, setMmsDateTo] = useState("");
  const [mmsSortDir, setMmsSortDir] = useState<"asc" | "desc">("desc");
  const [mmsPage, setMmsPage] = useState(1);
  const [mmsPageSize, setMmsPageSize] = useState(8);

  useEffect(() => {
    if (student?.preferred_language) {
      setPdfLang(normalizeReportLang(student.preferred_language));
    }
  }, [student?.preferred_language]);

  const assessmentRows = useMemo(() => {
    const q = asmQuery.trim().toLowerCase();
    return [...assessments]
      .map((asm, idx) => ({
        uid: `asm-${asm.id}`,
        kind: "assessment" as const,
        refTitle: `Attempt #${asm.attempt_number || assessments.length - idx} (${asm.test_code || "AVN-CORE"})`,
        date: String(asm.report_generated_at || asm.completed_on || asm.taken_date || "").slice(0, 10),
        summary: `${asm.mbti_type || "INFJ"} · ${asm.interest_primary} & ${asm.interest_secondary} · Top: ${asm.aptitude_top || "reasoning"}`,
        status: asm.status || "completed",
        raw: asm,
        asmIndex: idx,
      }))
      .filter((row) => {
        const textOk = !q || `${row.refTitle} ${row.summary} ${row.status}`.toLowerCase().includes(q);
        const fromOk = !asmDateFrom || row.date >= asmDateFrom;
        const toOk = !asmDateTo || row.date <= asmDateTo;
        return textOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = asmSortDir === "asc" ? 1 : -1;
        return a.date.localeCompare(b.date) * factor;
      });
  }, [assessments, asmQuery, asmDateFrom, asmDateTo, asmSortDir]);

  const individualRows = useMemo(() => {
    const q = indQuery.trim().toLowerCase();
    return [...sessions]
      .map((ses) => ({
        uid: `ind-${ses.id}`,
        kind: "individual" as const,
        refTitle: `${ses.session_ref || ses.id} · ${ses.focus}`,
        date: String(ses.scheduled_for || "").slice(0, 10),
        summary: ses.permitted_summary || `Mode: ${ses.mode} · Status: ${ses.status}`,
        status: ses.status || "scheduled",
        coach: ses.counsellor_name || "—",
        mode: ses.mode === "video" || ses.mode === "online" ? "Online" : "In person",
        raw: ses,
      }))
      .filter((row) => {
        const textOk = !q || `${row.refTitle} ${row.summary} ${row.status} ${row.coach}`.toLowerCase().includes(q);
        const statusOk = indStatus === "all" || row.status === indStatus;
        const fromOk = !indDateFrom || row.date >= indDateFrom;
        const toOk = !indDateTo || row.date <= indDateTo;
        return textOk && statusOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = indSortDir === "asc" ? 1 : -1;
        return a.date.localeCompare(b.date) * factor;
      });
  }, [sessions, indQuery, indStatus, indDateFrom, indDateTo, indSortDir]);

  const groupRows = useMemo(() => {
    const q = grpQuery.trim().toLowerCase();
    return [...groups]
      .map((grp) => ({
        uid: `grp-${grp.id}`,
        kind: "group" as const,
        refTitle: `${grp.group_ref} · ${grp.name}`,
        date: String(grp.completed_on || grp.scheduled_date || "").slice(0, 10),
        summary: `Attendance: ${grp.myAttendance || grp.status} · ${grp.common_discussion || grp.objective}`,
        status: grp.status || "scheduled",
        venue: grp.venue || "—",
        profile: grp.profile_theme || "—",
        raw: grp,
      }))
      .filter((row) => {
        const textOk = !q || `${row.refTitle} ${row.summary} ${row.status} ${row.venue} ${row.profile}`.toLowerCase().includes(q);
        const statusOk = grpStatus === "all" || row.status === grpStatus;
        const fromOk = !grpDateFrom || row.date >= grpDateFrom;
        const toOk = !grpDateTo || row.date <= grpDateTo;
        return textOk && statusOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = grpSortDir === "asc" ? 1 : -1;
        return a.date.localeCompare(b.date) * factor;
      });
  }, [groups, grpQuery, grpStatus, grpDateFrom, grpDateTo, grpSortDir]);

  const mentorshipRows = useMemo(() => {
    const q = mmsQuery.trim().toLowerCase();
    return [...mentorshipSessions]
      .map((event) => {
        const macro = MACRO_PROFILES.find((m) => m.key === event.macro_profile_key);
        return {
          uid: `mms-${event.id}`,
          kind: "mentorship" as const,
          refTitle: `${event.session_ref || event.id} · ${event.title}`,
          date: String(event.event_date || "").slice(0, 10),
          summary: event.common_discussion || event.objective || event.feedback_summary || "Macro profile session",
          status: event.status || "planned",
          mentor: event.mentor_name || "—",
          mode: event.mode === "online" || event.mode === "video" ? "Online" : "In person",
          macroLabel: macro?.shortLabel || event.macro_profile_key || "—",
          raw: event,
        };
      })
      .filter((row) => {
        const textOk =
          !q ||
          `${row.refTitle} ${row.summary} ${row.status} ${row.mentor} ${row.macroLabel}`.toLowerCase().includes(q);
        const statusOk = mmsStatus === "all" || row.status === mmsStatus;
        const fromOk = !mmsDateFrom || row.date >= mmsDateFrom;
        const toOk = !mmsDateTo || row.date <= mmsDateTo;
        return textOk && statusOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = mmsSortDir === "asc" ? 1 : -1;
        return a.date.localeCompare(b.date) * factor;
      });
  }, [mentorshipSessions, mmsQuery, mmsStatus, mmsDateFrom, mmsDateTo, mmsSortDir]);

  const pagedAssessments = assessmentRows.slice((asmPage - 1) * asmPageSize, asmPage * asmPageSize);
  const pagedIndividuals = individualRows.slice((indPage - 1) * indPageSize, indPage * indPageSize);
  const pagedGroups = groupRows.slice((grpPage - 1) * grpPageSize, grpPage * grpPageSize);
  const pagedMentorship = mentorshipRows.slice((mmsPage - 1) * mmsPageSize, mmsPage * mmsPageSize);

  if (!student) return null;

  const isVerified = student.registration_status === "verified";
  const latestGuidance = guidance[0];
  const canViewReports = hasRbacPermission("student", "assessments_manage", "view");
  const canExport = hasRbacPermission("student", "programme_settings", "export");
  const latestAssessment = isVerified ? assessments[0] : null;

  if (!canViewReports) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Permission restricted" title="My reports & history" description="Access controlled by Super Admin RBAC Permissions." />
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
          <h2 className="mt-3 font-heading text-lg font-semibold">Assessment reports are currently restricted</h2>
          <p className="mt-1 text-sm text-muted-foreground">Contact your programme administrator or Super Admin to restore access.</p>
        </div>
      </div>
    );
  }

  async function handleAssessmentExport(assessment: any, format: DownloadFormat) {
    setDownloading(true);
    try {
      if (format === "pdf") {
        const lang = normalizeReportLang(pdfLang);
        await downloadStudentAssessmentPdf(student, assessment, latestGuidance, { lang });
        const label = REPORT_PDF_LANGUAGES.find((l) => l.code === lang)?.label || "English";
        toast.success(`Downloaded assessment PDF (${label})`);
        return;
      }

      const attempt = assessment.attempt_number || assessments.findIndex((a) => a.id === assessment.id) + 1 || 1;
      const columns: ExportColumn[] = [
        { key: "attempt", label: "Attempt" },
        { key: "test_code", label: "Test Code" },
        { key: "date", label: "Assessment Date" },
        { key: "report_date", label: "Report Generated" },
        { key: "mbti", label: "MBTI" },
        { key: "interest", label: "Interest" },
        { key: "learning_style", label: "Learning Style" },
        { key: "aptitude", label: "Top Aptitude" },
        { key: "status", label: "Status" },
      ];
      const rows = [
        {
          attempt: `#${attempt}`,
          test_code: assessment.test_code || "AVN-CORE",
          date: formatDate(assessment.taken_date || assessment.completed_on, "d MMM yyyy"),
          report_date: formatDate(assessment.report_generated_at || assessment.completed_on, "d MMM yyyy"),
          mbti: assessment.mbti_type || "—",
          interest: [assessment.interest_primary, assessment.interest_secondary].filter(Boolean).join(" / ") || "—",
          learning_style: assessment.learning_style || "—",
          aptitude: assessment.aptitude_top || "—",
          status: assessment.status || "completed",
        },
      ];
      const meta: Array<[string, string]> = [
        ["Student", student.full_name],
        ["Student Ref", student.student_ref],
        ["School", student.school || "—"],
      ];
      exportTabular(
        format,
        `assessment-report-${student.student_ref}-attempt-${attempt}`,
        "Assessment",
        columns,
        rows,
        meta,
      );
      toast.success(`Downloaded assessment ${format.toUpperCase()}`);
    } catch {
      toast.error(`Could not generate assessment ${format.toUpperCase()}`);
    } finally {
      setDownloading(false);
    }
  }

  async function handlePortfolioExport(format: DownloadFormat) {
    setDownloading(true);
    try {
      if (format === "pdf") {
        await downloadCompletePortfolioPdf(student, assessments, sessions, groups, latestGuidance);
        toast.success("Downloaded complete student report portfolio PDF");
        return;
      }

      const columns: ExportColumn[] = [
        { key: "type", label: "Type" },
        { key: "reference", label: "Reference / Title" },
        { key: "date", label: "Date" },
        { key: "summary", label: "Summary / Outcome" },
        { key: "status", label: "Status" },
      ];
      const rows = [
        ...assessmentRows.map((r) => ({
          type: "Assessment",
          reference: r.refTitle,
          date: r.date,
          summary: r.summary,
          status: r.status,
        })),
        ...individualRows.map((r) => ({
          type: "1-on-1",
          reference: r.refTitle,
          date: r.date,
          summary: r.summary,
          status: r.status,
        })),
        ...groupRows.map((r) => ({
          type: "Group",
          reference: r.refTitle,
          date: r.date,
          summary: r.summary,
          status: r.status,
        })),
        ...mentorshipRows.map((r) => ({
          type: "Macro Profile",
          reference: r.refTitle,
          date: r.date,
          summary: r.summary,
          status: r.status,
        })),
      ];
      const meta: Array<[string, string]> = [
        ["Student", student.full_name],
        ["Student Ref", student.student_ref],
        ["School", student.school || "—"],
      ];
      exportTabular(format, `report-portfolio-${student.student_ref}`, "Portfolio", columns, rows, meta);
      toast.success(`Downloaded portfolio ${format.toUpperCase()}`);
    } catch {
      toast.error(`Could not generate portfolio ${format.toUpperCase()}`);
    } finally {
      setDownloading(false);
    }
  }

  async function handleSessionExport(item: any, kind: "individual" | "group" | "mentorship", format: DownloadFormat) {
    const kindLabel = kind === "group" ? "group" : kind === "mentorship" ? "macro profile" : "1-on-1";
    try {
      if (format === "pdf") {
        if (kind === "individual") {
          await downloadIndividualCounsellingReport(student, item, latestGuidance);
        } else if (kind === "mentorship") {
          await downloadSessionReportPdf(student, mentorshipAsGroupItem(item), "group", latestGuidance);
        } else {
          await downloadSessionReportPdf(student, item, "group", latestGuidance);
        }
        toast.success(`Downloaded ${kindLabel} session report PDF`);
        return;
      }

      const columns: ExportColumn[] =
        kind === "individual"
          ? [
              { key: "ref", label: "Session Ref" },
              { key: "focus", label: "Focus" },
              { key: "date", label: "Date" },
              { key: "mode", label: "Mode" },
              { key: "coach", label: "Coach" },
              { key: "status", label: "Status" },
              { key: "summary", label: "Summary" },
            ]
          : kind === "group"
            ? [
                { key: "ref", label: "Group Ref" },
                { key: "name", label: "Group Name" },
                { key: "date", label: "Date" },
                { key: "venue", label: "Venue" },
                { key: "profile", label: "Profile" },
                { key: "status", label: "Status" },
                { key: "summary", label: "Summary" },
              ]
            : [
                { key: "ref", label: "Session Ref" },
                { key: "title", label: "Title" },
                { key: "date", label: "Date" },
                { key: "mentor", label: "Mentor" },
                { key: "macro", label: "Macro Profile" },
                { key: "mode", label: "Mode" },
                { key: "status", label: "Status" },
                { key: "summary", label: "Summary" },
              ];

      const macro = kind === "mentorship" ? MACRO_PROFILES.find((m) => m.key === item.macro_profile_key) : null;
      const rows =
        kind === "individual"
          ? [
              {
                ref: item.session_ref || item.id,
                focus: item.focus || "—",
                date: formatDate(item.scheduled_for, "d MMM yyyy"),
                mode: item.mode === "video" || item.mode === "online" ? "Online" : "In person",
                coach: item.counsellor_name || "—",
                status: item.status || "—",
                summary: item.permitted_summary || "—",
              },
            ]
          : kind === "group"
            ? [
                {
                  ref: item.group_ref || item.id,
                  name: item.name || "—",
                  date: formatDate(item.completed_on || item.scheduled_date, "d MMM yyyy"),
                  venue: item.venue || "—",
                  profile: item.profile_theme || "—",
                  status: item.status || "—",
                  summary: item.common_discussion || item.objective || "—",
                },
              ]
            : [
                {
                  ref: item.session_ref || item.id,
                  title: item.title || "—",
                  date: formatDate(item.event_date, "d MMM yyyy"),
                  mentor: item.mentor_name || "—",
                  macro: macro?.shortLabel || item.macro_profile_key || "—",
                  mode: item.mode === "online" || item.mode === "video" ? "Online" : "In person",
                  status: item.status || "—",
                  summary: item.common_discussion || item.objective || item.feedback_summary || "—",
                },
              ];

      const meta: Array<[string, string]> = [
        ["Student", student.full_name],
        ["Student Ref", student.student_ref],
      ];
      exportTabular(
        format,
        `${kind}-report-${student.student_ref}-${item.session_ref || item.group_ref || item.id}`,
        kind === "mentorship" ? "Macro Profile" : kind === "group" ? "Group" : "1-on-1",
        columns,
        rows,
        meta,
      );
      toast.success(`Downloaded ${kindLabel} session ${format.toUpperCase()}`);
    } catch {
      toast.error(`Could not generate ${kindLabel} ${format.toUpperCase()}`);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Individual report & session history"
        title="My reports & downloadable history"
        description="Download assessment, 1-on-1, group and macro profile reports as PDF, Excel or CSV."
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {canExport && (
              <>
                <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="whitespace-nowrap">PDF language</span>
                  <select
                    aria-label="Report PDF language"
                    value={pdfLang}
                    onChange={(e) => setPdfLang(e.target.value)}
                    className="h-9 rounded-md border border-input bg-card px-2.5 text-xs text-foreground"
                  >
                    {REPORT_PDF_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </label>
                <ReportDownloadMenu
                  disabled={downloading}
                  label={downloading ? "Preparing…" : "Full portfolio"}
                  onSelect={(format) => handlePortfolioExport(format)}
                />
                {latestAssessment && (
                  <ReportDownloadMenu
                    disabled={downloading}
                    variant="default"
                    label={
                      downloading
                        ? "Preparing…"
                        : `Latest (${REPORT_PDF_LANGUAGES.find((l) => l.code === pdfLang)?.label || "English"})`
                    }
                    onSelect={(format) => handleAssessmentExport(latestAssessment, format)}
                  />
                )}
              </>
            )}
          </div>
        }
      />

      {!isVerified && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div>
            <p className="font-semibold">Verification required before assessment reports</p>
            <p className="mt-0.5 text-amber-900">
              Your registration must be verified by M&amp;E into the Programme Base before assessment reports unlock.
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/student/profile">View verification status</Link>
          </Button>
        </div>
      )}

      <Tabs defaultValue="assessment" className="space-y-4">
        <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-xl border border-border/80 bg-secondary/50 p-1.5">
          <TabsTrigger value="assessment" className="rounded-lg data-[state=active]:bg-sky-600 data-[state=active]:text-white">
            Assessment ({assessments.length})
          </TabsTrigger>
          <TabsTrigger value="individual" className="rounded-lg data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
            1-on-1 session ({sessions.length})
          </TabsTrigger>
          <TabsTrigger value="group" className="rounded-lg data-[state=active]:bg-violet-600 data-[state=active]:text-white">
            Group session ({groups.length})
          </TabsTrigger>
          <TabsTrigger value="mentorship" className="rounded-lg data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            Macro Profile ({mentorshipSessions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="assessment" className="space-y-4">
          <SectionCard
            tone="sky"
            title={`Assessment reports (${assessmentRows.length} / ${assessments.length})`}
            description="Psychometric assessment attempts — download as PDF, Excel or CSV"
          >
            {!isVerified || assessments.length === 0 ? (
              <div className="py-10 text-center">
                <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
                <h2 className="mt-3 font-heading text-lg font-semibold">
                  {!isVerified ? "Verification required" : "No assessment report generated yet"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {!isVerified
                    ? "Complete M&E verification first, then take the 106-question assessment."
                    : "Complete your 106-question psychometric assessment to unlock report downloads."}
                </p>
                <Button asChild className="mt-4">
                  <Link to={!isVerified ? "/student/profile" : "/student/assessments"}>
                    <Sparkles className="mr-1.5 h-4 w-4" />
                    {!isVerified ? "View verification status" : "Take 106-question assessment"}
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <FilterBar
                  searchValue={asmQuery}
                  onSearchChange={(v) => {
                    setAsmQuery(v);
                    setAsmPage(1);
                  }}
                  searchPlaceholder="Search attempt, code or profile…"
                  dateRange={{
                    from: asmDateFrom,
                    to: asmDateTo,
                    onFromChange: (v) => {
                      setAsmDateFrom(v);
                      setAsmPage(1);
                    },
                    onToChange: (v) => {
                      setAsmDateTo(v);
                      setAsmPage(1);
                    },
                  }}
                  sort={{
                    value: "date",
                    dir: asmSortDir,
                    options: [{ value: "date", label: "Date" }],
                    onChange: () => {},
                    onToggleDir: () => setAsmSortDir((d) => (d === "asc" ? "desc" : "asc")),
                  }}
                  onClearAll={() => {
                    setAsmQuery("");
                    setAsmDateFrom("");
                    setAsmDateTo("");
                    setAsmPage(1);
                  }}
                  filteredCount={assessmentRows.length}
                  totalCount={assessments.length}
                />

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[880px] table-fixed text-left text-xs">
                    <colgroup>
                      <col className="w-[16%]" />
                      <col className="w-[22%]" />
                      <col className="w-[12%]" />
                      <col className="w-[34%]" />
                      <col className="w-[16%]" />
                    </colgroup>
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="px-3 py-2.5 align-middle font-medium">Type</th>
                        <th className="px-3 py-2.5 align-middle font-medium">Reference / Title</th>
                        <th className="px-3 py-2.5 align-middle font-medium">Date</th>
                        <th className="px-3 py-2.5 align-middle font-medium">Key Outcome</th>
                        <th className="px-3 py-2.5 align-middle text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedAssessments.map((item) => (
                        <tr key={item.uid} className="border-b last:border-0">
                          <td className="px-3 py-3 align-middle">
                            <Badge>Assessment</Badge>
                          </td>
                          <td className="px-3 py-3 align-middle font-medium">{item.refTitle}</td>
                          <td className="px-3 py-3 align-middle text-muted-foreground">
                            {formatDate(item.date, "d MMM yyyy")}
                          </td>
                          <td className="px-3 py-3 align-middle truncate text-muted-foreground">{item.summary}</td>
                          <td className="px-3 py-3 align-middle text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1">
                              {canExport && (
                                <ReportDownloadMenu
                                  disabled={downloading}
                                  onSelect={(format) => handleAssessmentExport(item.raw, format)}
                                />
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {pagedAssessments.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">
                            No assessment reports match your active filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  page={asmPage}
                  pageSize={asmPageSize}
                  total={assessmentRows.length}
                  onPageChange={setAsmPage}
                  onPageSizeChange={setAsmPageSize}
                />
              </div>
            )}
          </SectionCard>
        </TabsContent>

        <TabsContent value="individual" className="space-y-4">
          <SectionCard
            tone="emerald"
            title={`1-on-1 session reports (${individualRows.length} / ${sessions.length})`}
            description="Individual counselling session reviews — download as PDF, Excel or CSV"
          >
            <div className="space-y-4">
              <FilterBar
                searchValue={indQuery}
                onSearchChange={(v) => {
                  setIndQuery(v);
                  setIndPage(1);
                }}
                searchPlaceholder="Search session ref, focus or summary…"
                selects={[
                  {
                    key: "status",
                    label: "Status",
                    value: indStatus,
                    onChange: (v) => {
                      setIndStatus(v);
                      setIndPage(1);
                    },
                    options: [
                      { value: "scheduled", label: "Scheduled" },
                      { value: "requested", label: "Requested" },
                      { value: "completed", label: "Completed" },
                      { value: "cancelled", label: "Cancelled" },
                    ],
                  },
                ]}
                dateRange={{
                  from: indDateFrom,
                  to: indDateTo,
                  onFromChange: (v) => {
                    setIndDateFrom(v);
                    setIndPage(1);
                  },
                  onToChange: (v) => {
                    setIndDateTo(v);
                    setIndPage(1);
                  },
                }}
                sort={{
                  value: "date",
                  dir: indSortDir,
                  options: [{ value: "date", label: "Date" }],
                  onChange: () => {},
                  onToggleDir: () => setIndSortDir((d) => (d === "asc" ? "desc" : "asc")),
                }}
                onClearAll={() => {
                  setIndQuery("");
                  setIndStatus("all");
                  setIndDateFrom("");
                  setIndDateTo("");
                  setIndPage(1);
                }}
                filteredCount={individualRows.length}
                totalCount={sessions.length}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[14%]" />
                    <col className="w-[22%]" />
                    <col className="w-[12%]" />
                    <col className="w-[10%]" />
                    <col className="w-[24%]" />
                    <col className="w-[18%]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-2.5 align-middle font-medium">Type</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Reference / Title</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Date</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Mode</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Summary</th>
                      <th className="px-3 py-2.5 align-middle text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedIndividuals.map((item) => (
                      <tr key={item.uid} className="border-b last:border-0">
                        <td className="px-3 py-3 align-middle">
                          <Badge variant="outline" className="gap-1">
                            <CalendarClock className="h-3 w-3 text-primary" /> 1-on-1
                          </Badge>
                        </td>
                        <td className="px-3 py-3 align-middle font-medium">{item.refTitle}</td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">
                          {formatDate(item.date, "d MMM yyyy")}
                        </td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">{item.mode}</td>
                        <td className="px-3 py-3 align-middle truncate text-muted-foreground">{item.summary}</td>
                        <td className="px-3 py-3 align-middle text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              onClick={() => setPreviewSession({ kind: "individual", item: item.raw })}
                            >
                              <Eye className="mr-1 h-3.5 w-3.5" /> Review
                            </Button>
                            {canExport && (
                              <ReportDownloadMenu
                                disabled={downloading}
                                onSelect={(format) => handleSessionExport(item.raw, "individual", format)}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pagedIndividuals.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">
                          No 1-on-1 session reports match your active filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={indPage}
                pageSize={indPageSize}
                total={individualRows.length}
                onPageChange={setIndPage}
                onPageSizeChange={setIndPageSize}
              />
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="group" className="space-y-4">
          <SectionCard
            tone="violet"
            title={`Group session reports (${groupRows.length} / ${groups.length})`}
            description="Group counselling session reviews — download as PDF, Excel or CSV"
          >
            <div className="space-y-4">
              <FilterBar
                searchValue={grpQuery}
                onSearchChange={(v) => {
                  setGrpQuery(v);
                  setGrpPage(1);
                }}
                searchPlaceholder="Search group, venue or summary…"
                selects={[
                  {
                    key: "status",
                    label: "Status",
                    value: grpStatus,
                    onChange: (v) => {
                      setGrpStatus(v);
                      setGrpPage(1);
                    },
                    options: [
                      { value: "scheduled", label: "Scheduled" },
                      { value: "planned", label: "Planned" },
                      { value: "completed", label: "Completed" },
                      { value: "cancelled", label: "Cancelled" },
                    ],
                  },
                ]}
                dateRange={{
                  from: grpDateFrom,
                  to: grpDateTo,
                  onFromChange: (v) => {
                    setGrpDateFrom(v);
                    setGrpPage(1);
                  },
                  onToChange: (v) => {
                    setGrpDateTo(v);
                    setGrpPage(1);
                  },
                }}
                sort={{
                  value: "date",
                  dir: grpSortDir,
                  options: [{ value: "date", label: "Date" }],
                  onChange: () => {},
                  onToggleDir: () => setGrpSortDir((d) => (d === "asc" ? "desc" : "asc")),
                }}
                onClearAll={() => {
                  setGrpQuery("");
                  setGrpStatus("all");
                  setGrpDateFrom("");
                  setGrpDateTo("");
                  setGrpPage(1);
                }}
                filteredCount={groupRows.length}
                totalCount={groups.length}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[14%]" />
                    <col className="w-[22%]" />
                    <col className="w-[12%]" />
                    <col className="w-[14%]" />
                    <col className="w-[22%]" />
                    <col className="w-[16%]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-2.5 align-middle font-medium">Type</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Reference / Title</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Date</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Venue</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Summary</th>
                      <th className="px-3 py-2.5 align-middle text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedGroups.map((item) => (
                      <tr key={item.uid} className="border-b last:border-0">
                        <td className="px-3 py-3 align-middle">
                          <Badge variant="secondary" className="gap-1">
                            <Users className="h-3 w-3 text-primary" /> Group
                          </Badge>
                        </td>
                        <td className="px-3 py-3 align-middle font-medium">{item.refTitle}</td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">
                          {formatDate(item.date, "d MMM yyyy")}
                        </td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">{item.venue}</td>
                        <td className="px-3 py-3 align-middle truncate text-muted-foreground">{item.summary}</td>
                        <td className="px-3 py-3 align-middle text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              onClick={() => setPreviewSession({ kind: "group", item: item.raw })}
                            >
                              <Eye className="mr-1 h-3.5 w-3.5" /> Review
                            </Button>
                            {canExport && (
                              <ReportDownloadMenu
                                disabled={downloading}
                                onSelect={(format) => handleSessionExport(item.raw, "group", format)}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pagedGroups.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">
                          No group session reports match your active filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={grpPage}
                pageSize={grpPageSize}
                total={groupRows.length}
                onPageChange={setGrpPage}
                onPageSizeChange={setGrpPageSize}
              />
            </div>
          </SectionCard>
        </TabsContent>

        <TabsContent value="mentorship" className="space-y-4">
          <SectionCard
            tone="amber"
            title={`Macro Profile reports (${mentorshipRows.length} / ${mentorshipSessions.length})`}
            description="Macro profile activities — download as PDF, Excel or CSV"
          >
            <div className="space-y-4">
              <FilterBar
                searchValue={mmsQuery}
                onSearchChange={(v) => {
                  setMmsQuery(v);
                  setMmsPage(1);
                }}
                searchPlaceholder="Search title, mentor or macro profile…"
                selects={[
                  {
                    key: "status",
                    label: "Status",
                    value: mmsStatus,
                    onChange: (v) => {
                      setMmsStatus(v);
                      setMmsPage(1);
                    },
                    options: [
                      { value: "planned", label: "Planned" },
                      { value: "scheduled", label: "Scheduled" },
                      { value: "completed", label: "Completed" },
                      { value: "cancelled", label: "Cancelled" },
                    ],
                  },
                ]}
                dateRange={{
                  from: mmsDateFrom,
                  to: mmsDateTo,
                  onFromChange: (v) => {
                    setMmsDateFrom(v);
                    setMmsPage(1);
                  },
                  onToChange: (v) => {
                    setMmsDateTo(v);
                    setMmsPage(1);
                  },
                }}
                sort={{
                  value: "date",
                  dir: mmsSortDir,
                  options: [{ value: "date", label: "Date" }],
                  onChange: () => {},
                  onToggleDir: () => setMmsSortDir((d) => (d === "asc" ? "desc" : "asc")),
                }}
                onClearAll={() => {
                  setMmsQuery("");
                  setMmsStatus("all");
                  setMmsDateFrom("");
                  setMmsDateTo("");
                  setMmsPage(1);
                }}
                filteredCount={mentorshipRows.length}
                totalCount={mentorshipSessions.length}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[14%]" />
                    <col className="w-[22%]" />
                    <col className="w-[11%]" />
                    <col className="w-[14%]" />
                    <col className="w-[21%]" />
                    <col className="w-[18%]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="px-3 py-2.5 align-middle font-medium">Type</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Reference / Title</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Date</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Macro profile</th>
                      <th className="px-3 py-2.5 align-middle font-medium">Summary</th>
                      <th className="px-3 py-2.5 align-middle text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedMentorship.map((item) => (
                      <tr key={item.uid} className="border-b last:border-0">
                        <td className="px-3 py-3 align-middle">
                          <Badge variant="outline" className="gap-1">
                            <Compass className="h-3 w-3 text-primary" /> Macro Profile
                          </Badge>
                        </td>
                        <td className="px-3 py-3 align-middle">
                          <p className="font-medium leading-snug">{item.refTitle}</p>
                          <p className="mt-0.5 text-[10px] text-muted-foreground">
                            Mentor: {item.mentor} · {item.mode}
                          </p>
                        </td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">
                          {formatDate(item.date, "d MMM yyyy")}
                        </td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">{item.macroLabel}</td>
                        <td className="px-3 py-3 align-middle truncate text-muted-foreground">{item.summary}</td>
                        <td className="px-3 py-3 align-middle text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              onClick={() => setPreviewSession({ kind: "mentorship", item: item.raw })}
                            >
                              <Eye className="mr-1 h-3.5 w-3.5" /> Review
                            </Button>
                            {canExport && (
                              <ReportDownloadMenu
                                disabled={downloading}
                                onSelect={(format) => handleSessionExport(item.raw, "mentorship", format)}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {pagedMentorship.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">
                          No Macro Profile reports match your active filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                page={mmsPage}
                pageSize={mmsPageSize}
                total={mentorshipRows.length}
                onPageChange={setMmsPage}
                onPageSizeChange={setMmsPageSize}
              />
            </div>
          </SectionCard>
        </TabsContent>
      </Tabs>

      <Dialog open={!!previewSession} onOpenChange={(open) => !open && setPreviewSession(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          {previewSession && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {previewSession.kind === "group"
                    ? "Group Session Review"
                    : previewSession.kind === "mentorship"
                      ? "Macro Profile Review"
                      : "1-on-1 Session Review"}
                </DialogTitle>
                <DialogDescription>
                  {previewSession.kind === "group"
                    ? `${previewSession.item.group_ref} · ${previewSession.item.name}`
                    : previewSession.kind === "mentorship"
                      ? `${previewSession.item.session_ref || previewSession.item.id} · ${previewSession.item.title}`
                      : `${previewSession.item.session_ref || previewSession.item.id} · ${previewSession.item.focus}`}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-sky-300/70 bg-gradient-to-br from-sky-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-800">What was discussed</p>
                  <p className="mt-1 leading-relaxed">
                    {previewSession.kind === "group" || previewSession.kind === "mentorship"
                      ? previewSession.item.common_discussion || previewSession.item.objective
                      : previewSession.item.permitted_summary || "Session discussion summary."}
                  </p>
                  {previewSession.item.discussion_points?.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                      {previewSession.item.discussion_points.map((pt: string, i: number) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-emerald-300/70 bg-gradient-to-br from-emerald-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">Steps for student to do next</p>
                  <div className="mt-2 space-y-1.5">
                    {(
                      (previewSession.kind === "group" || previewSession.kind === "mentorship"
                        ? previewSession.item.next_steps_list
                        : previewSession.item.next_steps) ||
                      latestGuidance?.action_steps?.map((s: any) => ({ task: s.step, timeline: s.timeline, done: s.done })) ||
                      []
                    ).map((st: any, i: number) => (
                      <div key={i} className="flex items-start gap-2 rounded-lg border border-emerald-200/70 bg-card p-2">
                        <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${st.done ? "text-emerald-600" : "text-muted-foreground"}`} />
                        <span>
                          {st.task} <span className="text-muted-foreground">({st.timeline || "Planned"})</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-violet-300/70 bg-gradient-to-br from-violet-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-violet-800">
                    <Route className="h-3.5 w-3.5" /> Career roadmap
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {previewSession.item.recommendations || previewSession.item.feedback_summary || latestGuidance?.summary}
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPreviewSession(null)}>
                  Close
                </Button>
                {canExport && (
                  <ReportDownloadMenu
                    size="default"
                    variant="default"
                    disabled={downloading}
                    onSelect={(format) => handleSessionExport(previewSession.item, previewSession.kind, format)}
                  />
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
