"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Lock, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/lib/router";
import { useAuth } from "@/lib/AuthContext";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { DownloadFormatMenu } from "@/components/common/DownloadFormatMenu";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  bulkSetSubmissionMode,
  setStudentSubmissionMode,
} from "@/lib/demoStoreOps";
import {
  ASSESSMENT_CLASS_OPTIONS,
  downloadAssessmentQuestionsByClass,
  gradeBandLabel,
} from "@/lib/meAssessmentPapers";
import { gradeBandFromGrade } from "@/lib/careerReport";
import { downloadStudentAssessmentPdf } from "@/lib/studentAssessmentEngine";
import { CORE_QUESTION_LANGUAGES, getAllConfiguredLanguages } from "@/lib/questionBank";
import { REPORT_PDF_LANGUAGES, normalizeReportLang, type ReportPdfLangCode } from "@/lib/reportLanguages";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";
import { formatDate } from "@/lib/format";

function modeOf(student: any): "paper" | "student" | "" {
  if (student.submission_mode === "paper" || student.paper_submit === true) return "paper";
  if (student.registration_status === "verified") return student.submission_mode === "student" ? "student" : "student";
  return "";
}

function assessmentReadyLabel(student: any, assessments: any[]) {
  const completed = ["completed", "reviewed"].includes(String(student.assessment_status || ""));
  if (completed) return "Completed";
  if (modeOf(student) === "paper") return "Ready for M&E entry";
  if (student.code_status === "in_use") return "In progress (student)";
  if (student.code_status === "available") return "Code available";
  if (assessments.some((a) => a.student_ref === student.student_ref)) return "Completed";
  return "Awaiting";
}

export default function MeAssessmentsView() {
  const { students, assessments, refresh } = useMe();
  const { user } = useAuth();
  const role = workspaceOf(user);
  const canManage = hasRbacPermission(role, "assessments_manage", "edit");
  const canExport = hasRbacPermission(role, "programme_settings", "export");
  const actorName = String((user as any)?.full_name || (user as any)?.name || "M&E Coordinator");

  const [query, setQuery] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [downloadOpen, setDownloadOpen] = useState(false);
  const [dlGrade, setDlGrade] = useState<string>(ASSESSMENT_CLASS_OPTIONS[0]);
  const [dlLanguage, setDlLanguage] = useState("English");
  const [languages, setLanguages] = useState<string[]>([...CORE_QUESTION_LANGUAGES]);
  const [pdfLang, setPdfLang] = useState<ReportPdfLangCode>("en");

  useEffect(() => {
    const langs = getAllConfiguredLanguages();
    setLanguages(langs);
    if (!langs.includes(dlLanguage)) setDlLanguage(langs[0] || "English");
  }, [dlLanguage]);

  const programmeStudents = useMemo(
    () => students.filter((s) => s.registration_status === "verified"),
    [students],
  );

  const districts = [...new Set(programmeStudents.map((s) => s.district).filter(Boolean))].sort();
  const schools = [...new Set(programmeStudents.map((s) => s.school).filter(Boolean))].sort();
  const grades = [...new Set(programmeStudents.map((s) => s.grade).filter(Boolean))].sort();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return programmeStudents.filter((s) => {
      const mode = modeOf(s);
      const status = assessmentReadyLabel(s, assessments);
      const qOk =
        !q ||
        `${s.full_name} ${s.student_ref} ${s.email} ${s.school} ${s.district} ${s.grade}`.toLowerCase().includes(q);
      const dOk = districtFilter === "all" || s.district === districtFilter;
      const scOk = schoolFilter === "all" || s.school === schoolFilter;
      const gOk = gradeFilter === "all" || s.grade === gradeFilter;
      const mOk = modeFilter === "all" || mode === modeFilter;
      const stOk =
        statusFilter === "all" ||
        (statusFilter === "completed" && status === "Completed") ||
        (statusFilter === "ready_for_me" && status === "Ready for M&E entry") ||
        (statusFilter === "code_available" && status === "Code available") ||
        (statusFilter === "in_progress" && status === "In progress (student)") ||
        (statusFilter === "awaiting" && status === "Awaiting");
      return qOk && dOk && scOk && gOk && mOk && stOk;
    });
  }, [programmeStudents, assessments, query, districtFilter, schoolFilter, gradeFilter, modeFilter, statusFilter]);

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const paperCount = filtered.filter((s) => modeOf(s) === "paper").length;
  const readyForMe = filtered.filter((s) => assessmentReadyLabel(s, assessments) === "Ready for M&E entry").length;

  function clearFilters() {
    setQuery("");
    setDistrictFilter("all");
    setSchoolFilter("all");
    setGradeFilter("all");
    setModeFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  function handleSetMode(student: any, mode: "paper" | "student") {
    if (!canManage) {
      toast.error("You do not have permission to change submission mode.");
      return;
    }
    try {
      setStudentSubmissionMode({ studentId: student.student_ref, mode, actorName });
      refresh();
      toast.success(
        mode === "paper"
          ? `${student.full_name} marked Paper submit — portal test locked.`
          : `${student.full_name} marked Student submit — code restored.`,
      );
    } catch (err: any) {
      toast.error(err?.message || "Could not update mode");
    }
  }

  function handleBulkMode(mode: "paper" | "student") {
    if (!canManage) {
      toast.error("You do not have permission to change submission mode.");
      return;
    }
    if (!filtered.length) {
      toast.error("No students match the current filters.");
      return;
    }
    const label = mode === "paper" ? "Paper submit" : "Student submit";
    const ok = window.confirm(
      `Set ${filtered.length} student(s) to ${label}?\n\nPaper submit revokes portal test codes. Completed assessments are skipped.`,
    );
    if (!ok) return;
    const result = bulkSetSubmissionMode({
      studentRefs: filtered.map((s) => s.student_ref),
      mode,
      actorName,
    });
    refresh();
    toast.success(`Applied ${label} to ${result.applied}. Skipped ${result.skipped.length}.`);
  }

  async function handleDownloadPaper(format: "pdf" | "excel" | "csv") {
    try {
      const pack = await downloadAssessmentQuestionsByClass({ grade: dlGrade, language: dlLanguage, format });
      toast.success(`Downloaded ${pack.questions.length} questions for ${dlGrade} (${pack.pack_label}).`);
      setDownloadOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Download failed");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Programme Base · Paper & student submit"
        title="Student Assessment"
        description="Verified programme students. Paper submit unlocks full-page M&E entry (questions stay in fixed bank order). Download papers, then submit on behalf of paper students."
        actions={
          <Button variant="outline" size="sm" onClick={() => setDownloadOpen(true)}>
            <Download className="mr-1.5 h-3.5 w-3.5" /> Download questions
          </Button>
        }
      />

      <div className="avenues-grid-3">
        <div className="rounded-xl border bg-card p-4 text-sm">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Programme students</p>
          <p className="mt-1 font-heading text-2xl tabular-nums">{filtered.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 text-sm">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Paper submit</p>
          <p className="mt-1 font-heading text-2xl tabular-nums">{paperCount}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 text-sm">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Ready for M&E entry</p>
          <p className="mt-1 font-heading text-2xl tabular-nums text-emerald-700">{readyForMe}</p>
        </div>
      </div>

      <SectionCard
        title="Verified student list"
        description="Filter first, then set Paper / Student submit for the list or per row"
        className=""
        bodyClassName=""
        action={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={!canManage || !filtered.length} onClick={() => handleBulkMode("paper")}>
              <Lock className="mr-1.5 h-3.5 w-3.5" /> Set → Paper
            </Button>
            <Button size="sm" variant="outline" disabled={!canManage || !filtered.length} onClick={() => handleBulkMode("student")}>
              Set → Student
            </Button>
          </div>
        }
      >
        <FilterBar
          searchValue={query}
          onSearchChange={(v) => {
            setQuery(v);
            setPage(1);
          }}
          searchPlaceholder="Search name, ref, school…"
          filteredCount={filtered.length}
          totalCount={programmeStudents.length}
          onClearAll={clearFilters}
          selects={[
            {
              key: "district",
              label: "District",
              value: districtFilter,
              onChange: (v) => {
                setDistrictFilter(v);
                setPage(1);
              },
              options: [{ value: "all", label: "All districts" }, ...districts.map((d) => ({ value: d, label: d }))],
            },
            {
              key: "school",
              label: "Institution",
              value: schoolFilter,
              onChange: (v) => {
                setSchoolFilter(v);
                setPage(1);
              },
              options: [{ value: "all", label: "All institutions" }, ...schools.map((s) => ({ value: s, label: s }))],
            },
            {
              key: "grade",
              label: "Class",
              value: gradeFilter,
              onChange: (v) => {
                setGradeFilter(v);
                setPage(1);
              },
              options: [{ value: "all", label: "All classes" }, ...grades.map((g) => ({ value: g, label: g }))],
            },
            {
              key: "mode",
              label: "Submit mode",
              value: modeFilter,
              onChange: (v) => {
                setModeFilter(v);
                setPage(1);
              },
              options: [
                { value: "all", label: "All modes" },
                { value: "paper", label: "Paper submit" },
                { value: "student", label: "Student submit" },
              ],
            },
            {
              key: "status",
              label: "Assessment",
              value: statusFilter,
              onChange: (v) => {
                setStatusFilter(v);
                setPage(1);
              },
              options: [
                { value: "all", label: "All statuses" },
                { value: "ready_for_me", label: "Ready for M&E entry" },
                { value: "code_available", label: "Code available" },
                { value: "in_progress", label: "In progress" },
                { value: "completed", label: "Completed" },
                { value: "awaiting", label: "Awaiting" },
              ],
            },
          ]}
        />

        <div className="mt-4 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="bg-muted/50 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Student</th>
                <th className="px-3 py-2 font-medium">Class</th>
                <th className="px-3 py-2 font-medium">Institution</th>
                <th className="px-3 py-2 font-medium">Mode</th>
                <th className="px-3 py-2 font-medium">Code</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((s) => {
                const mode = modeOf(s);
                const status = assessmentReadyLabel(s, assessments);
                const latest = assessments.find((a) => a.student_ref === s.student_ref);
                const completed = status === "Completed";
                return (
                  <tr key={s.id || s.student_ref} className="border-t">
                    <td className="px-3 py-2.5">
                      <p className="font-medium">{s.full_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {s.student_ref} · {s.district}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      <p>{s.grade}</p>
                      <p className="text-muted-foreground">{gradeBandLabel(gradeBandFromGrade(s.grade))}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{s.school}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant={mode === "paper" ? "default" : "secondary"}>
                        {mode === "paper" ? "Paper" : "Student"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {mode === "paper" ? (
                        <span className="text-amber-800">Revoked</span>
                      ) : (
                        <span className="tabular-nums">{s.test_code || "—"}</span>
                      )}
                      <p className="text-[10px] text-muted-foreground">{String(s.code_status || "—").replaceAll("_", " ")}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={completed ? "outline" : mode === "paper" ? "default" : "secondary"}>{status}</Badge>
                      {latest?.completed_on && (
                        <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDate(latest.completed_on)}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {mode !== "paper" && !completed && (
                          <Button size="sm" variant="outline" disabled={!canManage} onClick={() => handleSetMode(s, "paper")}>
                            Paper
                          </Button>
                        )}
                        {mode !== "student" && !completed && (
                          <Button size="sm" variant="outline" disabled={!canManage} onClick={() => handleSetMode(s, "student")}>
                            Student
                          </Button>
                        )}
                        {mode === "paper" && !completed && (
                          <Button asChild size="sm" disabled={!canManage}>
                            <Link to={`/me/assessments/proxy/${encodeURIComponent(s.student_ref)}`}>
                              <PlayCircle className="mr-1 h-3.5 w-3.5" /> Submit assessment
                            </Link>
                          </Button>
                        )}
                        {completed && canExport && latest && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              aria-label="Report PDF language"
                              className="h-8 rounded-md border bg-background px-1.5 text-[11px]"
                              value={pdfLang}
                              onChange={(e) => setPdfLang(normalizeReportLang(e.target.value))}
                            >
                              {REPORT_PDF_LANGUAGES.map((lang) => (
                                <option key={lang.code} value={lang.code}>
                                  {lang.label}
                                </option>
                              ))}
                            </select>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={async () => {
                                try {
                                  await downloadStudentAssessmentPdf(s, latest, undefined, { lang: pdfLang });
                                  const label = REPORT_PDF_LANGUAGES.find((l) => l.code === pdfLang)?.label || "English";
                                  toast.success(`${label} assessment report downloaded`);
                                } catch (err: any) {
                                  toast.error(err?.message || "Could not download report");
                                }
                              }}
                            >
                              <FileText className="mr-1 h-3.5 w-3.5" /> Report
                            </Button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!pageRows.length && (
                <tr>
                  <td colSpan={7} className="px-3 py-10 text-center text-sm text-muted-foreground">
                    No Programme Base students match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} total={filtered.length} />
      </SectionCard>

      {/* Download questions */}
      <Dialog open={downloadOpen} onOpenChange={setDownloadOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Download question paper</DialogTitle>
            <DialogDescription>Questions are packaged by class (grade band). Choose PDF, Excel, or CSV.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="space-y-1.5">
              <Label>Class</Label>
              <select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={dlGrade} onChange={(e) => setDlGrade(e.target.value)}>
                {[...new Set([...ASSESSMENT_CLASS_OPTIONS, ...grades])].map((g) => (
                  <option key={g} value={g}>
                    {g} · {gradeBandLabel(gradeBandFromGrade(g))}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Language</Label>
              <select className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={dlLanguage} onChange={(e) => setDlLanguage(e.target.value)}>
                {languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <DownloadFormatMenu onDownload={handleDownloadPaper} label="Download" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
