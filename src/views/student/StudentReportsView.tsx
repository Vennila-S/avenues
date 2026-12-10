"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import {
  BookOpen,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FolderDown,
  GraduationCap,
  Printer,
  Route,
  Sparkles,
  Users,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { getLiveCareers, getLiveColleges, getLiveSkills } from "@/lib/studentLiveCatalog";
import { downloadIndividualCounsellingReport } from "@/lib/counsellingReports";
import {
  downloadCompletePortfolioPdf,
  downloadSessionReportPdf,
  downloadStudentAssessmentPdf,
} from "@/lib/studentAssessmentEngine";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { hasRbacPermission } from "@/lib/rbac";
import { formatDate } from "@/lib/format";
import { macroOutcomesOf } from "@/lib/macroProfiling";
import { normalizeReportLang, REPORT_PDF_LANGUAGES } from "@/lib/reportLanguages";

export default function StudentReportsView() {
  const { student, assessments, sessions, groups, guidance } = useStudent();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [pdfLang, setPdfLang] = useState("en");
  const [previewSession, setPreviewSession] = useState<{ kind: "individual" | "group"; item: any } | null>(null);

  useEffect(() => {
    if (student?.preferred_language) {
      setPdfLang(normalizeReportLang(student.preferred_language));
    }
  }, [student?.preferred_language]);
  const [repQuery, setRepQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [liveCareers, setLiveCareers] = useState<ReturnType<typeof getLiveCareers>>([]);
  const [liveColleges, setLiveColleges] = useState<ReturnType<typeof getLiveColleges>>([]);
  const [liveSkills, setLiveSkills] = useState<ReturnType<typeof getLiveSkills>>([]);

  useEffect(() => {
    setLiveCareers(getLiveCareers());
    setLiveColleges(getLiveColleges());
    setLiveSkills(getLiveSkills());
  }, []);

  if (!student) return null;

  const isVerified = student.registration_status === "verified";
  const assessment = isVerified ? (assessments[selectedIdx] || assessments[0]) : null;
  const latestGuidance = guidance[0];
  const canViewReports = hasRbacPermission("student", "assessments_manage", "view");
  const canExport = hasRbacPermission("student", "programme_settings", "export");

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

  if (!assessment) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Individual assessment & session reports"
          title="My reports & history"
          description="Your comprehensive psychometric profile, session review reports and downloadable PDFs."
        />
        <div className="rounded-2xl border border-border bg-card p-10 text-center">
          <FileText className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-3 font-heading text-lg font-semibold">
            {isVerified ? "No assessment report generated yet" : "Verification required before assessment report"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isVerified
              ? "Complete your 106-question psychometric assessment first to unlock your Career DNA, session reports and PDF downloads."
              : "Your registration must be verified by M&E into the Programme Base before you can take the assessment and view reports."}
          </p>
          <Button asChild className="mt-4">
            <Link to={isVerified ? "/student/assessments" : "/student/profile"}>
              <Sparkles className="mr-1.5 h-4 w-4" />
              {isVerified ? "Take 106-question assessment" : "View verification status"}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const riasec = assessment.riasec_scores || {
    Investigative: 86,
    Social: 82,
    Artistic: 70,
    Realistic: 64,
    Enterprising: 62,
    Conventional: 58,
  };
  const riasecChartData = Object.entries(riasec)
    .map(([name, value]) => ({ name, score: Number(value) }))
    .sort((a, b) => b.score - a.score);

  const aptitudeData = [
    { name: "Reasoning", score: assessment.reasoning || 78 },
    { name: "Verbal", score: assessment.verbal || 74 },
    { name: "Numerical", score: assessment.numerical || 68 },
    { name: "Spatial", score: assessment.spatial || 66 },
  ].sort((a, b) => b.score - a.score);

  const clusters = assessment.cluster_rankings?.length
    ? assessment.cluster_rankings
    : student.career_report?.clusterScores?.length
      ? student.career_report.clusterScores.slice(0, 5).map((c: any) => ({ name: c.label, score: c.score }))
      : [
          { name: "Healthcare & Life Sciences", score: 85 },
          { name: "Education & Social Care", score: 81 },
          { name: "Engineering & Renewable Systems", score: 72 },
          { name: "Creative Media & Design", score: 68 },
          { name: "Business & Eco-Enterprise", score: 63 },
        ];

  const topRiasec = riasecChartData[0]?.name || "Investigative";
  const secondRiasec = riasecChartData[1]?.name || "Social";
  const matchedByCluster = liveCareers.filter(
    (c) =>
      c.cluster.toLowerCase().includes(String(assessment.interest_primary || "").toLowerCase()) ||
      c.riasec === assessment.interest_primary ||
      c.riasec === assessment.interest_secondary ||
      c.riasec === topRiasec ||
      c.riasec === secondRiasec,
  );
  const matchedCareers = (matchedByCluster.length ? matchedByCluster : liveCareers).slice(0, 4);
  const suggestedColleges = liveColleges.slice(0, 3);
  const suggestedSkills = liveSkills.slice(0, 3);

  async function handlePdf() {
    setDownloading(true);
    try {
      const lang = normalizeReportLang(pdfLang);
      await downloadStudentAssessmentPdf(student, assessment, latestGuidance, { lang });
      const label = REPORT_PDF_LANGUAGES.find((l) => l.code === lang)?.label || "English";
      toast.success(`Downloaded assessment PDF (${label})`);
    } catch {
      toast.error("Could not generate PDF");
    } finally {
      setDownloading(false);
    }
  }

  async function handlePortfolioPdf() {
    setDownloading(true);
    try {
      await downloadCompletePortfolioPdf(student, assessments, sessions, groups, latestGuidance);
      toast.success("Downloaded complete student report portfolio PDF");
    } catch {
      toast.error("Could not generate portfolio PDF");
    } finally {
      setDownloading(false);
    }
  }

  async function handleSessionPdf(item: any, kind: "individual" | "group") {
    try {
      if (kind === "individual") {
        await downloadIndividualCounsellingReport(student, item, latestGuidance);
      } else {
        await downloadSessionReportPdf(student, item, "group", latestGuidance);
      }
      toast.success(`Downloaded ${kind === "group" ? "group" : "1-on-1"} session report PDF`);
    } catch {
      toast.error("Could not generate session PDF");
    }
  }

  const unifiedHistory = useMemo(() => {
    const items = [
      ...assessments.map((asm, idx) => ({
        uid: `asm-${asm.id}`,
        kind: "assessment" as const,
        typeLabel: "Psychometric Assessment",
        refTitle: `Attempt #${asm.attempt_number || assessments.length - idx} (${asm.test_code || "AVN-CORE"})`,
        date: String(asm.report_generated_at || asm.completed_on || asm.taken_date || "").slice(0, 10),
        summary: `${asm.mbti_type || "INFJ"} · ${asm.interest_primary} & ${asm.interest_secondary} · Top: ${asm.aptitude_top || "reasoning"}`,
        status: asm.status || "completed",
        raw: asm,
        asmIndex: idx,
      })),
      ...sessions.map((ses) => ({
        uid: `ind-${ses.id}`,
        kind: "individual" as const,
        typeLabel: "1-on-1 Session",
        refTitle: `${ses.session_ref || ses.id} · ${ses.focus}`,
        date: String(ses.scheduled_for || "").slice(0, 10),
        summary: ses.permitted_summary || `Mode: ${ses.mode} · Status: ${ses.status}`,
        status: ses.status || "scheduled",
        raw: ses,
        asmIndex: -1,
      })),
      ...groups.map((grp) => ({
        uid: `grp-${grp.id}`,
        kind: "group" as const,
        typeLabel: "Group Session",
        refTitle: `${grp.group_ref} · ${grp.name}`,
        date: String(grp.completed_on || grp.scheduled_date || "").slice(0, 10),
        summary: `Attendance: ${grp.myAttendance || grp.status} · ${grp.common_discussion || grp.objective}`,
        status: grp.status || "scheduled",
        raw: grp,
        asmIndex: -1,
      })),
    ];

    const q = repQuery.trim().toLowerCase();
    return items
      .filter((row) => {
        const textOk = !q || `${row.typeLabel} ${row.refTitle} ${row.summary} ${row.status}`.toLowerCase().includes(q);
        const typeOk = typeFilter === "all" || row.kind === typeFilter;
        const fromOk = !dateFrom || row.date >= dateFrom;
        const toOk = !dateTo || row.date <= dateTo;
        return textOk && typeOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = sortDir === "asc" ? 1 : -1;
        if (sortBy === "type") return a.typeLabel.localeCompare(b.typeLabel) * factor;
        return a.date.localeCompare(b.date) * factor;
      });
  }, [assessments, sessions, groups, repQuery, typeFilter, dateFrom, dateTo, sortBy, sortDir]);

  const pagedHistory = unifiedHistory.slice((page - 1) * pageSize, page * pageSize);

  const exportHistoryColumns = [
    { key: "typeLabel", label: "Report Type" },
    { key: "refTitle", label: "Reference / Title" },
    { key: "date", label: "Date" },
    { key: "status", label: "Status" },
    { key: "summary", label: "Key Outcome / Discussion Summary" },
  ];

  const totalReportCount = assessments.length + sessions.length + groups.length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Individual report & session history"
        title="My reports & downloadable history"
        description="View your 106-question assessment report, Career Roadmap, and download individual PDFs for every assessment, 1-on-1 session and group session."
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {assessments.length > 1 && (
              <select
                aria-label="Select assessment report"
                value={selectedIdx}
                onChange={(e) => setSelectedIdx(Number(e.target.value))}
                className="h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                {assessments.map((item, idx) => (
                  <option key={item.id} value={idx}>
                    Attempt #{item.attempt_number || assessments.length - idx} · {formatDate(item.completed_on || item.taken_date, "d MMM yyyy")} · {item.mbti_type}
                  </option>
                ))}
              </select>
            )}
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="mr-1.5 h-3.5 w-3.5" /> Print
            </Button>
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
                <Button variant="outline" size="sm" disabled={downloading} onClick={handlePortfolioPdf}>
                  <FolderDown className="mr-1.5 h-3.5 w-3.5" /> Download full portfolio PDF
                </Button>
                <Button size="sm" disabled={downloading} onClick={handlePdf}>
                  <Download className="mr-1.5 h-3.5 w-3.5" />{" "}
                  {downloading
                    ? "Preparing…"
                    : `Download ${REPORT_PDF_LANGUAGES.find((l) => l.code === pdfLang)?.label || "English"} PDF`}
                </Button>
              </>
            )}
          </div>
        }
      />

      {/* Unified Report History & Per-Session Download Table */}
      <SectionCard
        title={`Report history & session downloads (${unifiedHistory.length} / ${totalReportCount})`}
        description="Filter, inspect and export any Assessment, 1-on-1 Session, Group Session or Progress Report in PDF, Excel or CSV"
        action={
          canExport ? (
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() => downloadTableCsv(`student-report-history-${student.student_ref}`, exportHistoryColumns, unifiedHistory)}
              >
                CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => downloadTableExcel(`student-report-history-${student.student_ref}`, "Report History", exportHistoryColumns, unifiedHistory)}
              >
                Excel
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadTablePdf(
                    `student-progress-report-${student.student_ref}`,
                    `Student Progress & Session History — ${student.full_name}`,
                    `${student.student_ref} · ${student.grade} · ${student.school}`,
                    exportHistoryColumns,
                    unifiedHistory,
                  )
                }
              >
                Filtered PDF
              </Button>
            </div>
          ) : (
            <Badge variant="secondary">Exports restricted by Super Admin</Badge>
          )
        }
      >
        <div className="space-y-4">
          <FilterBar
            searchValue={repQuery}
            onSearchChange={(v) => { setRepQuery(v); setPage(1); }}
            searchPlaceholder="Search session ref, focus or summary…"
            selects={[
              {
                key: "type",
                label: "Report Type",
                value: typeFilter,
                onChange: (v) => { setTypeFilter(v); setPage(1); },
                options: [
                  { value: "assessment", label: "Psychometric Assessment" },
                  { value: "individual", label: "1-on-1 Session" },
                  { value: "group", label: "Group Session" },
                ],
              },
            ]}
            dateRange={{
              from: dateFrom,
              to: dateTo,
              onFromChange: (v) => { setDateFrom(v); setPage(1); },
              onToChange: (v) => { setDateTo(v); setPage(1); },
            }}
            sort={{
              value: sortBy,
              dir: sortDir,
              options: [
                { value: "date", label: "Date" },
                { value: "type", label: "Report type" },
              ],
              onChange: setSortBy,
              onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
            }}
            onClearAll={() => {
              setRepQuery("");
              setTypeFilter("all");
              setDateFrom("");
              setDateTo("");
              setPage(1);
            }}
            filteredCount={unifiedHistory.length}
            totalCount={totalReportCount}
          />

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-2.5">Report Type</th>
                  <th>Reference / Title</th>
                  <th>Date</th>
                  <th>Key Outcome / Discussion Summary</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedHistory.map((item) => (
                  <tr key={item.uid} className="border-b last:border-0">
                    <td className="py-3">
                      {item.kind === "assessment" ? (
                        <Badge>Psychometric Assessment</Badge>
                      ) : item.kind === "individual" ? (
                        <Badge variant="outline" className="gap-1">
                          <CalendarClock className="h-3 w-3 text-primary" /> 1-on-1 Session
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1">
                          <Users className="h-3 w-3 text-primary" /> Group Session
                        </Badge>
                      )}
                    </td>
                    <td className="font-medium">{item.refTitle}</td>
                    <td className="text-muted-foreground">{formatDate(item.date, "d MMM yyyy")}</td>
                    <td className="max-w-[300px] truncate text-muted-foreground">{item.summary}</td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1.5">
                        {item.kind === "assessment" ? (
                          <>
                            <Button size="sm" variant="ghost" onClick={() => setSelectedIdx(item.asmIndex)}>
                              <Eye className="mr-1 h-3.5 w-3.5" /> View
                            </Button>
                            {canExport && (
                              <Button size="sm" variant="outline" onClick={() => downloadStudentAssessmentPdf(student, item.raw, latestGuidance)}>
                                <Download className="mr-1 h-3.5 w-3.5" /> PDF
                              </Button>
                            )}
                          </>
                        ) : (
                          <>
                            <Button size="sm" variant="ghost" onClick={() => setPreviewSession({ kind: item.kind, item: item.raw })}>
                              <Eye className="mr-1 h-3.5 w-3.5" /> Review
                            </Button>
                            {canExport && (
                              <Button size="sm" variant="outline" onClick={() => handleSessionPdf(item.raw, item.kind)}>
                                <Download className="mr-1 h-3.5 w-3.5" /> PDF
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {pagedHistory.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-muted-foreground">
                      No report records match your active filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={unifiedHistory.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </SectionCard>

      {/* Visual Individual Assessment Report */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Avenues · EKH-IYEP Individual Report</p>
            <h2 className="mt-1 font-heading text-xl font-semibold">{student.full_name}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {student.student_ref} · {student.grade} ({student.stream || "General"}) · {student.school} · {student.district}
            </p>
          </div>
          <div className="text-right text-xs">
            <Badge>Programme Base · Verified</Badge>
            <p className="mt-1 text-muted-foreground">
              Assessed on {formatDate(assessment.completed_on || assessment.taken_date, "d MMM yyyy")}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl bg-primary/10 p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">Attempt &amp; Test Code</p>
            <p className="mt-1 font-heading text-xl font-bold">Attempt #{assessment.attempt_number || 1}</p>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{assessment.test_code || "AVN-CORE-106"}</p>
          </div>
          <div className="rounded-xl border bg-background p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Personality (MBTI)</p>
            <p className="mt-1 font-heading text-xl font-bold">{assessment.mbti_type || "INFJ"}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Insightful &amp; structured</p>
          </div>
          <div className="rounded-xl border bg-background p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Top Interests</p>
            <p className="mt-1 text-sm font-semibold">{assessment.interest_primary}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">2nd: {assessment.interest_secondary}</p>
          </div>
          <div className="rounded-xl border bg-background p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Top Aptitude</p>
            <p className="mt-1 text-sm font-semibold capitalize">{assessment.aptitude_top || "reasoning"}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Peak score {Math.max(...aptitudeData.map((a) => a.score))}%</p>
          </div>
          <div className="rounded-xl border bg-background p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Learning &amp; Drive</p>
            <p className="mt-1 text-sm font-semibold">{assessment.learning_style || "Visual"}</p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{assessment.motivation_top || "Social Impact"}</p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Interest profile (RIASEC)" description="Top 3 interest dimensions highlighted in ember orange">
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riasecChartData} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e7e1d7" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                  {riasecChartData.map((_, idx) => (
                    <Cell key={idx} fill={idx < 3 ? "#E57A1F" : "#3A332C"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Aptitude & cognitive strengths" description="Relative score profile across core aptitude domains">
          <div className="space-y-4 py-2">
            {aptitudeData.map((item) => (
              <div key={item.name}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium">{item.name} aptitude</span>
                  <span className="font-semibold">{item.score}%</span>
                </div>
                <Progress value={item.score} className="h-2.5" />
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl bg-secondary/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Interpretation &amp; Strengths:</strong> {assessment.summary}
          </div>
        </SectionCard>
      </div>

      {(() => {
        const outcomes = macroOutcomesOf(student);
        if (!outcomes.macro) return null;
        return (
          <SectionCard
            title={`Macro profile · ${outcomes.macro.shortLabel}`}
            description={`${outcomes.macro.label} — soft skills and vocational tracks from Macro Level Profiling`}
          >
            <p className="text-sm text-muted-foreground">{outcomes.macro.blurb}</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Soft skills</p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {outcomes.softSkills.map((skill) => (
                    <li key={skill}>· {skill}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Vocational & skill tracks
                </p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {outcomes.vocationalTracks.map((track) => (
                    <li key={track}>· {track}</li>
                  ))}
                </ul>
              </div>
            </div>
          </SectionCard>
        );
      })()}

      {/* Career Clusters & Roles */}
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <SectionCard title="Top 5 matched career clusters" description="Weighted combination of Personality, RIASEC & Aptitude">
          <div className="space-y-3">
            {clusters.map((cl: any, idx: number) => (
              <div key={cl.name} className="rounded-xl border border-border bg-secondary/20 p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                  <span>{idx + 1}. {cl.name}</span>
                  <span className="text-primary">{cl.score}% match</span>
                </div>
                <Progress value={cl.score} className="h-2" />
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Recommended career pathways & roles"
          description="Traditional, New Age and Future roles aligned to your interests"
          action={<Link to="/student/careers" className="text-xs font-medium text-primary hover:underline">Full library →</Link>}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {matchedCareers.map((career) => (
              <div key={career.id} className="rounded-xl border border-border p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold leading-snug">{career.title}</p>
                  <Badge variant="outline" className="shrink-0 text-[10px]">{career.tier}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{career.cluster}</p>
                <p className="mt-2 text-[11px] font-medium text-primary">{career.salaryRange}</p>
                <p className="mt-1 text-[10.5px] text-muted-foreground">Exams: {career.entranceExams.join(", ")}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Colleges, Vocational & Roadmap */}
      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          title="Suggested courses & colleges"
          description="Regional & national options to compare"
          action={<Link to="/student/colleges" className="text-xs font-medium text-primary hover:underline">Explore →</Link>}
        >
          <ul className="space-y-2.5 text-xs">
            {suggestedColleges.map((col) => (
              <li key={col.id} className="rounded-lg border p-3">
                <p className="flex items-center gap-1.5 font-semibold">
                  <GraduationCap className="h-3.5 w-3.5 text-primary" /> {col.name}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">{col.courses.slice(0, 2).join(" · ")}</p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">Entrance: {col.entranceAccepted}</p>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="Vocational & skill tracks"
          description="Hands-on NSQF & skill programmes"
          action={<Link to="/student/careers" className="text-xs font-medium text-primary hover:underline">See careers →</Link>}
        >
          <ul className="space-y-2.5 text-xs">
            {suggestedSkills.map((sk) => (
              <li key={sk.id} className="rounded-lg border p-3">
                <p className="flex items-center gap-1.5 font-semibold">
                  <Briefcase className="h-3.5 w-3.5 text-primary" /> {sk.title}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">{sk.provider} · {sk.duration}</p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">{sk.outcome}</p>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="Career roadmap & next steps"
          description="Phased plan & action checklist"
          action={<Link to="/student/counselling" className="text-xs font-medium text-primary hover:underline">Session reviews →</Link>}
        >
          <ol className="space-y-2.5 text-xs">
            {(latestGuidance?.action_steps || [
              { step: "Shortlist 2 career roles from your top RIASEC clusters", timeline: "Next 1 week" },
              { step: "Check subject & CUET/NEET eligibility for target colleges", timeline: "Next 2 weeks" },
              { step: "Book a 1-on-1 counselling session to finalise your Career Roadmap", timeline: "Next session" },
            ]).map((item: any, idx: number) => (
              <li key={idx} className="flex gap-2.5 rounded-lg border bg-secondary/20 p-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {idx + 1}
                </span>
                <div>
                  <p className="font-medium leading-snug">{item.step}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted-foreground">{item.timeline || "Planned"}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-primary/5 p-2.5 text-[11px] text-muted-foreground">
            <BookOpen className="h-4 w-4 shrink-0 text-primary" />
            <span>Every 1-on-1 and group session report above can be downloaded individually.</span>
          </div>
        </SectionCard>
      </div>

      {/* Session Review Preview Modal */}
      <Dialog open={!!previewSession} onOpenChange={(open) => !open && setPreviewSession(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          {previewSession && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {previewSession.kind === "group" ? "Group Session Review" : "1-on-1 Session Review"}
                </DialogTitle>
                <DialogDescription>
                  {previewSession.kind === "group"
                    ? `${previewSession.item.group_ref} · ${previewSession.item.name}`
                    : `${previewSession.item.session_ref || previewSession.item.id} · ${previewSession.item.focus}`}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-secondary/40 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">What was discussed</p>
                  <p className="mt-1 leading-relaxed">
                    {previewSession.kind === "group"
                      ? previewSession.item.common_discussion || previewSession.item.objective
                      : previewSession.item.permitted_summary || "Session discussion summary."}
                  </p>
                  {previewSession.item.discussion_points?.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                      {previewSession.item.discussion_points.map((pt: string, i: number) => <li key={i}>{pt}</li>)}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">Steps for student to do next</p>
                  <div className="mt-2 space-y-1.5">
                    {(
                      (previewSession.kind === "group" ? previewSession.item.next_steps_list : previewSession.item.next_steps) ||
                      latestGuidance?.action_steps?.map((s: any) => ({ task: s.step, timeline: s.timeline, done: s.done })) ||
                      []
                    ).map((st: any, i: number) => (
                      <div key={i} className="flex items-start gap-2 rounded-lg bg-secondary/25 p-2">
                        <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${st.done ? "text-emerald-600" : "text-muted-foreground"}`} />
                        <span>{st.task} <span className="text-muted-foreground">({st.timeline || "Planned"})</span></span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border p-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                    <Route className="h-3.5 w-3.5" /> Career roadmap
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {previewSession.item.recommendations || latestGuidance?.summary}
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPreviewSession(null)}>Close</Button>
                <Button onClick={() => handleSessionPdf(previewSession.item, previewSession.kind)}>
                  <Download className="mr-1.5 h-4 w-4" /> Download PDF
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
