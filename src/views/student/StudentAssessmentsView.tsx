"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileCheck2,
  KeyRound,
  Languages,
  Lock,
  PauseCircle,
  PlayCircle,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { FilterBar, PaginationBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ASSESSMENT_QUESTIONS, scoreAssessmentAnswers, type QuizQuestion } from "@/lib/studentAssessmentEngine";
import { getAvailableQuestionLanguages, toQuizQuestions } from "@/lib/questionBank";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { requestAssessmentRetake, saveStudentAssessment, startAssessmentWithCode } from "@/lib/demoStoreOps";
import { hasRbacPermission } from "@/lib/rbac";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function StudentAssessmentsView() {
  const { student, assessments, retakeRequests, assessmentModules, programmeSettings, refresh } = useStudent();
  const [availableLanguages, setAvailableLanguages] = useState<string[]>(["English"]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("English");
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>(ASSESSMENT_QUESTIONS);
  const [running, setRunning] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [completedId, setCompletedId] = useState<string | null>(null);
  const [enteredCode, setEnteredCode] = useState("");
  const [retakeOpen, setRetakeOpen] = useState(false);
  const [retakeReason, setRetakeReason] = useState("");
  const [activeTab, setActiveTab] = useState("take");

  const [histQuery, setHistQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    const langs = getAvailableQuestionLanguages();
    setAvailableLanguages(langs);
    const chosen = langs.includes(selectedLanguage) ? selectedLanguage : langs[0] || "English";
    if (chosen !== selectedLanguage) setSelectedLanguage(chosen);
    const qs = toQuizQuestions(chosen);
    setActiveQuestions(qs.length ? qs : ASSESSMENT_QUESTIONS);
  }, [selectedLanguage]);

  const filteredAssessments = useMemo(() => {
    const q = histQuery.trim().toLowerCase();
    return [...assessments]
      .filter((row) => {
        const d = String(row.completed_on || row.taken_date || "").slice(0, 10);
        const status = String(row.status || "completed");
        const textOk =
          !q ||
          `${row.title} ${row.mbti_type} ${row.interest_primary} ${row.interest_secondary} ${row.learning_style} ${row.test_code || ""} ${status}`
            .toLowerCase()
            .includes(q);
        const statusOk = statusFilter === "all" || status === statusFilter;
        const fromOk = !dateFrom || d >= dateFrom;
        const toOk = !dateTo || d <= dateTo;
        return textOk && statusOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = sortDir === "asc" ? 1 : -1;
        if (sortBy === "attempt") return ((a.attempt_number || 1) - (b.attempt_number || 1)) * factor;
        if (sortBy === "status") return String(a.status || "completed").localeCompare(String(b.status || "completed")) * factor;
        return String(a.completed_on || a.taken_date || "").localeCompare(String(b.completed_on || b.taken_date || "")) * factor;
      });
  }, [assessments, histQuery, statusFilter, dateFrom, dateTo, sortBy, sortDir]);

  const dynamicSections = useMemo(() => {
    const defs = [
      { key: "multi_dimensional", label: "Part 1: Personality & Style" },
      { key: "riasec", label: "Part 2: RIASEC Interests" },
      { key: "aptitude", label: "Part 3: Aptitude Abilities" },
    ] as const;
    return defs
      .map((d) => {
        const list = activeQuestions.filter((q) => q.section === d.key);
        const startIdx = activeQuestions.findIndex((q) => q.section === d.key);
        return { ...d, list, startIdx };
      })
      .filter((d) => d.list.length > 0);
  }, [activeQuestions]);

  const pagedAssessments = filteredAssessments.slice((page - 1) * pageSize, page * pageSize);

  const exportHistoryColumns = [
    { key: "attempt", label: "Attempt #" },
    { key: "date", label: "Assessment Date" },
    { key: "code", label: "Test Code" },
    { key: "status", label: "Status" },
    { key: "report_date", label: "Report Generated" },
    { key: "mbti", label: "MBTI" },
    { key: "interests", label: "Top Interests" },
  ];

  const exportRows = filteredAssessments.map((r, i) => ({
    attempt: r.attempt_number || filteredAssessments.length - i,
    date: r.taken_date,
    code: r.test_code || "AVN-CORE",
    status: r.status || "completed",
    report_date: String(r.report_generated_at || r.completed_on || r.taken_date).slice(0, 10),
    mbti: r.mbti_type || "—",
    interests: [r.interest_primary, r.interest_secondary].filter(Boolean).join(" / "),
  }));

  if (!student) return null;

  const isVerified = student.registration_status === "verified";
  const primaryModule = assessmentModules.find((m) => m.enabled) || assessmentModules[0];
  const accessEnabled =
    programmeSettings.assessmentAccessEnabled !== false &&
    (!primaryModule || primaryModule.enabled) &&
    isVerified &&
    hasRbacPermission("student", "assessments_manage", "view");

  const isPaperSubmit = student.submission_mode === "paper" || student.paper_submit === true;
  const codeStatus: string = student.code_status || (assessments.length > 0 ? "expired" : isVerified ? "available" : "not_issued");
  const canStartWithCode =
    accessEnabled && !isPaperSubmit && (codeStatus === "available" || codeStatus === "in_use");
  const pendingRetake = retakeRequests.find((r) => r.status === "pending_approval");
  const latestRetake = retakeRequests[0];

  const currentQ = activeQuestions[stepIndex] || activeQuestions[0];
  const answeredCount = Object.keys(answers).length;
  const totalCount = activeQuestions.length;
  const pctDone = totalCount ? Math.round((answeredCount / totalCount) * 100) : 0;
  const canExport = hasRbacPermission("student", "programme_settings", "export");

  function handleBeginWithCode(e?: React.FormEvent) {
    if (e) e.preventDefault();
    try {
      const codeToUse = enteredCode.trim() || student.test_code || "";
      startAssessmentWithCode(student.id, codeToUse);
      refresh();
      setAnswers({});
      setStepIndex(0);
      setCompletedId(null);
      setRunning(true);
      setActiveTab("take");
      toast.success(`Test code ${codeToUse} validated (${selectedLanguage} · ${activeQuestions.length} Qs).`);
    } catch (err: any) {
      toast.error(err?.message || "Invalid or expired test code");
    }
  }

  function handlePauseAndExit() {
    setRunning(false);
    toast.info(`Assessment paused. Code ${student.test_code} remains active (In Use) — return anytime to restart from Q1.`);
  }

  function selectOption(qId: number, optionIdx: number) {
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  }

  function handleSubmitQuiz() {
    const scored = scoreAssessmentAnswers(answers, activeQuestions);
    const saved = saveStudentAssessment(student, scored);
    refresh();
    setRunning(false);
    setEnteredCode("");
    setCompletedId(saved.id);
    setActiveTab("history");
    toast.success(`Attempt #${saved.attempt_number} submitted! Assessment completed — your report is ready.`);
  }

  function handleSubmitRetakeRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!retakeReason.trim()) {
      toast.error("Please enter your reason for requesting another assessment attempt.");
      return;
    }
    try {
      requestAssessmentRetake(student, retakeReason);
      refresh();
      setRetakeOpen(false);
      setRetakeReason("");
      setActiveTab("retakes");
      toast.success("Retake request sent to M&E for approval.");
    } catch (err: any) {
      toast.error(err?.message || "Could not submit retake request");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Psychometric assessment · Test-code lifecycle"
        title="Comprehensive psychometric assessment (106 questions)"
        description="Verified students receive a single-completion assessment test code. You may pause and resume from Question 1 with the same code; upon report generation, the code expires and retakes require M&E approval."
        actions={
          isVerified && !running && !pendingRetake && programmeSettings.retakeAllowed !== false && assessments.length > 0 ? (
            <Button variant="outline" size="sm" onClick={() => setRetakeOpen(true)}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Request retake from M&amp;E
            </Button>
          ) : null
        }
      />

      {!isVerified && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">M&amp;E verification required before receiving an assessment code</p>
              <p className="mt-0.5 text-amber-900">
                Your registration (<span className="font-semibold">{student.student_ref}</span>) is currently{" "}
                <span className="font-semibold">{student.registration_status.replaceAll("_", " ")}</span> in the Registration Base.
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/student/profile">View verification tracker</Link>
          </Button>
        </div>
      )}

      {isVerified && !accessEnabled && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <Lock className="h-4 w-4 shrink-0" />
          <span>Assessment access is currently restricted by the Super Admin.</span>
        </div>
      )}

      {isVerified && isPaperSubmit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">Paper submit — portal test locked</p>
              <p className="mt-0.5 text-amber-900">
                M&amp;E has marked your assessment as Paper submit. Your test code is revoked. Answers will be entered by M&amp;E from your
                answer sheet; the report will still appear under My reports when ready.
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/student/reports">My reports</Link>
          </Button>
        </div>
      )}

      {completedId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/80 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700" />
            <div>
              <p className="text-sm font-semibold text-emerald-950">Assessment completed &amp; report retained in history</p>
              <p className="mt-0.5 text-xs text-emerald-800">
                Assessment completed. Your Career DNA report and profile are ready to download.
              </p>
            </div>
          </div>
          <Button asChild size="sm">
            <Link to="/student/reports">
              View &amp; download PDF report <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}

      <Tabs
        value={running ? "take" : activeTab}
        onValueChange={(value) => {
          if (running && value !== "take") {
            toast.info("Finish or pause the assessment before switching tabs.");
            return;
          }
          setActiveTab(value);
        }}
        className="space-y-4"
      >
        <TabsList className="h-auto flex-wrap justify-start gap-1 rounded-xl border border-border/80 bg-secondary/50 p-1.5">
          <TabsTrigger value="take" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Take assessment
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-lg data-[state=active]:bg-sky-600 data-[state=active]:text-white">
            Attempt history ({assessments.length})
          </TabsTrigger>
          <TabsTrigger value="retakes" className="rounded-lg data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            Retakes ({retakeRequests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="take" className="space-y-4">
          {isVerified && !running && !isPaperSubmit && (
            <SectionCard
              tone="ember"
              title="Assessment test-code lifecycle"
              description="One valid code is issued upon M&E verification (or after M&E approves a retake request)"
              action={
                <Badge
                  className={cn(
                    "border px-2.5 py-1 text-[11px]",
                    codeStatus === "available"
                      ? "border-emerald-300 bg-emerald-100 text-emerald-900"
                      : codeStatus === "in_use"
                        ? "border-sky-300 bg-sky-100 text-sky-900"
                        : "border-orange-300 bg-orange-100 text-orange-950",
                  )}
                >
                  Code Status:{" "}
                  {codeStatus === "in_use"
                    ? "In Use (Paused / Active)"
                    : codeStatus === "expired" || assessments.length > 0
                      ? "Completed"
                      : codeStatus.replaceAll("_", " ")}
                </Badge>
              }
            >
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <StatCard
                    tone="emerald"
                    label="Completed Attempts"
                    value={assessments.length}
                    hint="All historical reports preserved"
                    icon={ClipboardCheck}
                  />
                  <StatCard
                    tone={pendingRetake ? "amber" : latestRetake?.status === "approved" ? "emerald" : latestRetake?.status === "rejected" ? "rose" : "sky"}
                    label="Retake Approval Status"
                    value={latestRetake ? latestRetake.status.replaceAll("_", " ") : "No retake requested"}
                    hint={pendingRetake ? "Awaiting M&E coordinator decision" : latestRetake?.remarks || "Requires M&E approval"}
                    icon={RefreshCw}
                  />
                </div>

                {canStartWithCode ? (
                  <form
                    onSubmit={handleBeginWithCode}
                    className="flex flex-wrap items-end gap-3 rounded-2xl border border-orange-300/70 bg-gradient-to-br from-orange-50 via-card to-card p-4 shadow-[var(--surface-shadow)]"
                  >
                    <div className="w-full space-y-1.5 sm:w-48">
                      <Label htmlFor="assessment-language" className="flex items-center gap-1 text-xs font-semibold text-orange-950">
                        <Languages className="h-3.5 w-3.5 text-primary" /> Assessment Language
                      </Label>
                      <select
                        id="assessment-language"
                        className="h-10 w-full rounded-md border border-orange-200 bg-background px-2.5 text-xs font-medium"
                        value={selectedLanguage}
                        onChange={(e) => setSelectedLanguage(e.target.value)}
                      >
                        {availableLanguages.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang} ({toQuizQuestions(lang).length} Qs)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="min-w-[220px] flex-1 space-y-1.5">
                      <Label htmlFor="test-code-input" className="text-xs font-semibold text-orange-950">
                        Enter your assessment test code to {codeStatus === "in_use" ? "restart from Q1" : "begin"}
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          id="test-code-input"
                          placeholder={student.test_code || "AVN-EKH-..."}
                          value={enteredCode}
                          onChange={(e) => setEnteredCode(e.target.value.toUpperCase())}
                          className="border-orange-200 bg-background font-mono uppercase"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          className="border-orange-300"
                          onClick={() => setEnteredCode(student.test_code || "")}
                        >
                          Auto-fill code
                        </Button>
                      </div>
                    </div>
                    <Button type="submit" disabled={!accessEnabled || activeQuestions.length === 0}>
                      <PlayCircle className="mr-1.5 h-4 w-4" />
                      {codeStatus === "in_use" ? "Resume assessment (from Q1)" : `Start ${totalCount}-Q (${selectedLanguage})`}
                    </Button>
                  </form>
                ) : (
                  <div
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-xs shadow-[var(--surface-shadow)]",
                      pendingRetake
                        ? "border-amber-300 bg-gradient-to-br from-amber-50 via-card to-card"
                        : "border-emerald-300 bg-gradient-to-br from-emerald-50 via-card to-card",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                          pendingRetake
                            ? "border-amber-300 bg-amber-100 text-amber-900"
                            : "border-emerald-300 bg-emerald-100 text-emerald-900",
                        )}
                      >
                        {pendingRetake ? <RefreshCw className="h-4 w-4" /> : <FileCheck2 className="h-4 w-4" />}
                      </span>
                      <div>
                        <p className={cn("font-semibold", pendingRetake ? "text-amber-950" : "text-emerald-950")}>
                          {pendingRetake
                            ? `Retake request (${pendingRetake.request_ref}) is Pending M&E Approval`
                            : "Assessment completed. Open My Reports to download your PDF."}
                        </p>
                        <p className={cn("mt-0.5", pendingRetake ? "text-amber-900/80" : "text-emerald-900/80")}>
                          {pendingRetake
                            ? "An M&E coordinator will review your previous report and reason before issuing a new test code."
                            : programmeSettings.retakeAllowed === false
                              ? "Retakes are currently disabled in Super Admin Programme Settings."
                              : "Submit a retake request to M&E if you need another assessment attempt."}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!pendingRetake && programmeSettings.retakeAllowed !== false && (
                        <Button variant="outline" className="border-emerald-300" onClick={() => setRetakeOpen(true)}>
                          <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Request retake from M&amp;E
                        </Button>
                      )}
                      <Button asChild className={pendingRetake ? "" : "bg-emerald-700 hover:bg-emerald-800"}>
                        <Link to="/student/reports">Open My reports</Link>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </SectionCard>
          )}

          {running && currentQ && (
            <SectionCard
              tone="sky"
              title="Comprehensive Psychometric & Career Assessment"
              description={`Active Code: ${student.test_code} (In Use) · Question ${currentQ.id} of ${totalCount} · ${currentQ.sectionLabel}`}
              action={
                <Button variant="outline" size="sm" onClick={handlePauseAndExit}>
                  <PauseCircle className="mr-1.5 h-3.5 w-3.5" /> Pause (Keep Code)
                </Button>
              }
            >
              <div className="space-y-5">
                <div>
                  <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                    <span>Overall progress across all 106 questions</span>
                    <span>{pctDone}% ({answeredCount} / {totalCount} answered)</span>
                  </div>
                  <Progress value={pctDone} className="h-2" />
                </div>

                <div className="flex flex-wrap gap-2">
                  {dynamicSections.map((sec) => {
                    const active = currentQ.section === sec.key;
                    const answeredInSec = sec.list.filter((q) => answers[q.id] !== undefined).length;
                    const totalInSec = sec.list.length;
                    return (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => setStepIndex(sec.startIdx)}
                        className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                          active ? "border-primary bg-primary/10 font-semibold text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {sec.label} · {answeredInSec}/{totalInSec}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-sky-300/70 bg-gradient-to-br from-sky-50 via-card to-card p-5 shadow-[var(--surface-shadow)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-sky-800">
                      Q{currentQ.id} / {totalCount} · {currentQ.dimension}
                    </p>
                    {currentQ.title && (
                      <Badge className="border-sky-300 bg-sky-100 text-sky-950">{currentQ.title}</Badge>
                    )}
                  </div>
                  <h3 className="mt-2 font-heading text-base font-semibold leading-snug text-foreground">{currentQ.prompt}</h3>

                  <div className="mt-4 space-y-2.5">
                    {currentQ.options.map((opt, idx) => {
                      const chosen = answers[currentQ.id] === idx;
                      return (
                        <button
                          key={`${currentQ.id}-${idx}`}
                          type="button"
                          onClick={() => selectOption(currentQ.id, idx)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                            chosen
                              ? "border-orange-400 bg-orange-100 font-medium text-orange-950 shadow-sm"
                              : "border-border/80 bg-card hover:border-orange-300 hover:bg-orange-50/60",
                          )}
                        >
                          <span>
                            <strong className="mr-2 text-primary">{opt.label}.</strong>
                            {opt.text}
                          </span>
                          {chosen && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Button variant="outline" disabled={stepIndex === 0} onClick={() => setStepIndex((i) => Math.max(0, i - 1))}>
                    Previous
                  </Button>
                  <div className="flex items-center gap-2">
                    {stepIndex < totalCount - 1 && (
                      <Button
                        variant={answeredCount === totalCount ? "outline" : "default"}
                        onClick={() => setStepIndex((i) => Math.min(totalCount - 1, i + 1))}
                      >
                        Next question <ArrowRight className="ml-1.5 h-4 w-4" />
                      </Button>
                    )}
                    {answeredCount === totalCount && (
                      <Button onClick={handleSubmitQuiz}>
                        Submit all {totalCount} answers &amp; generate report
                      </Button>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-violet-300/70 bg-gradient-to-br from-violet-50 via-card to-card p-4 shadow-[var(--surface-shadow)]">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-violet-900">
                    Question navigator (All {totalCount} questions · {selectedLanguage} — click any number to inspect or jump)
                  </p>
                  <div className="grid grid-cols-10 gap-1 sm:grid-cols-15 md:grid-cols-[repeat(18,minmax(0,1fr))]">
                    {activeQuestions.map((q, idx) => {
                      const isCurrent = idx === stepIndex;
                      const isAnswered = answers[q.id] !== undefined;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setStepIndex(idx)}
                          className={cn(
                            "h-7 rounded text-[10.5px] font-medium tabular-nums transition-colors",
                            isCurrent
                              ? "bg-primary text-primary-foreground ring-2 ring-primary/40"
                              : isAnswered
                                ? "border border-emerald-300 bg-emerald-100 text-emerald-900 hover:bg-emerald-200/80"
                                : "border border-border/70 bg-card text-muted-foreground hover:bg-secondary",
                          )}
                        >
                          {q.id}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </SectionCard>
          )}

          {!isVerified && (
            <div className="rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50 via-card to-card p-10 text-center shadow-[var(--surface-shadow)]">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300 bg-amber-100 text-amber-900">
                <KeyRound className="h-6 w-6" />
              </span>
              <h2 className="mt-3 font-heading text-lg font-semibold text-amber-950">Assessment unlocks after M&amp;E verification</h2>
              <p className="mt-1 text-sm text-amber-900/80">
                Once verified into the Programme Base, your test code appears here so you can start the 106-question assessment.
              </p>
              <Button asChild className="mt-4 border-amber-300" variant="outline">
                <Link to="/student/profile">Open M&amp;E tracker</Link>
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <SectionCard
            tone="sky"
            title={`Assessment attempt history (${filteredAssessments.length} / ${assessments.length})`}
            description="Filter, inspect and export every completed attempt — same history pattern as My reports"
            action={
              isVerified && filteredAssessments.length > 0 && canExport ? (
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => downloadTableCsv(`assessment-history-${student.student_ref}`, exportHistoryColumns, exportRows)}
                  >
                    CSV
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadTableExcel(
                        `assessment-history-${student.student_ref}`,
                        "Assessment History",
                        exportHistoryColumns,
                        exportRows,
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
                        `assessment-history-${student.student_ref}`,
                        `Assessment History — ${student.full_name}`,
                        `${student.student_ref} · ${student.grade} · ${student.school}`,
                        exportHistoryColumns,
                        exportRows,
                      )
                    }
                  >
                    Filtered PDF
                  </Button>
                </div>
              ) : canExport ? null : (
                <Badge variant="secondary">Exports restricted by Super Admin</Badge>
              )
            }
          >
            {!isVerified || assessments.length === 0 ? (
              <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 via-card to-card py-10 text-center shadow-[var(--surface-shadow)]">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-300 bg-sky-100 text-sky-900">
                  <ClipboardCheck className="h-6 w-6" />
                </span>
                <h2 className="mt-3 font-heading text-lg font-semibold text-sky-950">
                  {!isVerified ? "Verification required before assessment history" : "No assessment attempt yet"}
                </h2>
                <p className="mt-1 text-sm text-sky-900/80">
                  {!isVerified
                    ? "Assessment history unlocks after M&E verification into the Programme Base."
                    : "Validate your issued test code under Take assessment to start your first attempt."}
                </p>
                <Button className="mt-4 border-sky-300" variant="outline" onClick={() => setActiveTab("take")}>
                  Go to Take assessment
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <FilterBar
                  searchValue={histQuery}
                  onSearchChange={(v) => {
                    setHistQuery(v);
                    setPage(1);
                  }}
                  searchPlaceholder="Search MBTI, interest, code or style…"
                  selects={[
                    {
                      key: "status",
                      label: "Status",
                      value: statusFilter,
                      onChange: (v) => {
                        setStatusFilter(v);
                        setPage(1);
                      },
                      options: [
                        { value: "completed", label: "Completed" },
                        { value: "in_progress", label: "In progress" },
                      ],
                    },
                  ]}
                  dateRange={{
                    from: dateFrom,
                    to: dateTo,
                    onFromChange: (v) => {
                      setDateFrom(v);
                      setPage(1);
                    },
                    onToChange: (v) => {
                      setDateTo(v);
                      setPage(1);
                    },
                  }}
                  sort={{
                    value: sortBy,
                    dir: sortDir,
                    options: [
                      { value: "date", label: "Completion date" },
                      { value: "attempt", label: "Attempt number" },
                      { value: "status", label: "Status" },
                    ],
                    onChange: setSortBy,
                    onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
                  }}
                  onClearAll={() => {
                    setHistQuery("");
                    setStatusFilter("all");
                    setDateFrom("");
                    setDateTo("");
                    setPage(1);
                  }}
                  filteredCount={filteredAssessments.length}
                  totalCount={assessments.length}
                />

                <div className="overflow-x-auto rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50/60 via-card to-card">
                  <table className="w-full min-w-[720px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-sky-200/80 bg-sky-100/50 text-sky-950">
                        <th className="px-3 py-2.5 font-semibold">Attempt</th>
                        <th className="px-3 py-2.5 font-semibold">Test Code</th>
                        <th className="px-3 py-2.5 font-semibold">Assessment Date</th>
                        <th className="px-3 py-2.5 font-semibold">Report Generated</th>
                        <th className="px-3 py-2.5 font-semibold">Key Outcome / Profile</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedAssessments.map((row, i) => (
                        <tr key={row.id} className="border-b border-sky-100 last:border-0 hover:bg-sky-50/40">
                          <td className="px-3 py-3">
                            <Badge className="gap-1 border-sky-300 bg-sky-100 text-sky-950">
                              <ClipboardCheck className="h-3 w-3" />
                              Attempt #{row.attempt_number || filteredAssessments.length - ((page - 1) * pageSize + i)}
                            </Badge>
                          </td>
                          <td className="px-3 font-mono font-medium">{row.test_code || "AVN-CORE"}</td>
                          <td className="px-3 text-muted-foreground">{formatDate(row.taken_date, "d MMM yyyy")}</td>
                          <td className="px-3 text-muted-foreground">
                            {formatDate(row.report_generated_at || row.completed_on, "d MMM yyyy")}
                          </td>
                          <td className="max-w-[300px] truncate px-3 text-muted-foreground">
                            <strong className="text-foreground">{row.mbti_type || "INFJ"}</strong>
                            {" · "}
                            {[row.interest_primary, row.interest_secondary].filter(Boolean).join(" / ")}
                            {row.learning_style ? ` · ${row.learning_style}` : ""}
                          </td>
                          <td className="px-3 text-right">
                            <div className="flex justify-end gap-1.5">
                              <Button asChild size="sm" variant="ghost">
                                <Link to="/student/reports">
                                  <Eye className="mr-1 h-3.5 w-3.5" /> View
                                </Link>
                              </Button>
                              <Button asChild size="sm" variant="outline" className="border-sky-300">
                                <Link to="/student/reports">
                                  <Download className="mr-1 h-3.5 w-3.5" /> PDF
                                </Link>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {pagedAssessments.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-3 py-6 text-center text-sky-900/70">
                            No assessment records match your active filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  page={page}
                  pageSize={pageSize}
                  total={filteredAssessments.length}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                />
              </div>
            )}
          </SectionCard>
        </TabsContent>

        <TabsContent value="retakes" className="space-y-4">
          <SectionCard
            tone="amber"
            title={`Retake requests & M&E approvals (${retakeRequests.length})`}
            description="M&E reviews each request before issuing a new assessment test code. Previous reports stay in history."
            action={
              isVerified && !pendingRetake && programmeSettings.retakeAllowed !== false ? (
                <Button size="sm" variant="outline" onClick={() => setRetakeOpen(true)}>
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> New retake request
                </Button>
              ) : null
            }
          >
            {retakeRequests.length === 0 ? (
              <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-card to-card py-10 text-center shadow-[var(--surface-shadow)]">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300 bg-amber-100 text-amber-900">
                  <RefreshCw className="h-6 w-6" />
                </span>
                <h2 className="mt-3 font-heading text-lg font-semibold text-amber-950">No retake requests yet</h2>
                <p className="mt-1 text-sm text-amber-900/80">
                  After you complete an assessment, you can request another attempt for M&amp;E approval.
                </p>
                {isVerified && assessments.length > 0 && programmeSettings.retakeAllowed !== false && (
                  <Button className="mt-4" onClick={() => setRetakeOpen(true)}>
                    Request retake from M&amp;E
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {retakeRequests.map((req) => (
                  <div
                    key={req.id}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3.5 shadow-[var(--surface-shadow)]",
                      req.status === "approved"
                        ? "border-emerald-300 bg-gradient-to-br from-emerald-50 via-card to-card"
                        : req.status === "rejected"
                          ? "border-rose-300 bg-gradient-to-br from-rose-50 via-card to-card"
                          : "border-amber-300 bg-gradient-to-br from-amber-50 via-card to-card",
                    )}
                  >
                    <div>
                      <p className="font-semibold">
                        {req.request_ref} · Based on Attempt #{req.previous_attempt} ({req.previous_date})
                      </p>
                      <p className="text-muted-foreground">Reason: {req.reason}</p>
                      {req.remarks && (
                        <p className="mt-0.5 text-foreground">
                          <strong>M&amp;E Remarks:</strong> {req.remarks}
                        </p>
                      )}
                      {req.issued_code && (
                        <p className="mt-0.5 font-mono text-primary">New Test Code Issued: {req.issued_code}</p>
                      )}
                    </div>
                    <Badge
                      className={cn(
                        "border capitalize",
                        req.status === "approved"
                          ? "border-emerald-300 bg-emerald-100 text-emerald-950"
                          : req.status === "rejected"
                            ? "border-rose-300 bg-rose-100 text-rose-950"
                            : "border-amber-300 bg-amber-100 text-amber-950",
                      )}
                    >
                      {req.status.replaceAll("_", " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </TabsContent>
      </Tabs>

      <Dialog open={retakeOpen} onOpenChange={setRetakeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request assessment retake</DialogTitle>
            <DialogDescription>
              M&amp;E reviews your previous attempt before approving a new assessment test code. Previous reports are retained.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitRetakeRequest} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="retake-reason">Reason for requesting another attempt</Label>
              <Textarea
                id="retake-reason"
                required
                rows={3}
                value={retakeReason}
                onChange={(e) => setRetakeReason(e.target.value)}
                placeholder="e.g. Changed stream subjects / technical distraction during first attempt"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRetakeOpen(false)}>Cancel</Button>
              <Button type="submit">Submit for M&amp;E approval</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
