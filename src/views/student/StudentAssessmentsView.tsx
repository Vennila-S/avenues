"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ArrowRight, CheckCircle2, ClipboardCheck, Download, KeyRound, Languages, Lock, PauseCircle, PlayCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { ASSESSMENT_QUESTIONS, scoreAssessmentAnswers, type QuizQuestion } from "@/lib/studentAssessmentEngine";
import { getAvailableQuestionLanguages, toQuizQuestions } from "@/lib/questionBank";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { requestAssessmentRetake, saveStudentAssessment, startAssessmentWithCode } from "@/lib/demoStoreOps";
import { hasRbacPermission } from "@/lib/rbac";
import { formatDate } from "@/lib/format";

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

  useEffect(() => {
    const langs = getAvailableQuestionLanguages();
    setAvailableLanguages(langs);
    const chosen = langs.includes(selectedLanguage) ? selectedLanguage : langs[0] || "English";
    if (chosen !== selectedLanguage) setSelectedLanguage(chosen);
    const qs = toQuizQuestions(chosen);
    setActiveQuestions(qs.length ? qs : ASSESSMENT_QUESTIONS);
  }, [selectedLanguage]);

  const [histQuery, setHistQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const filteredAssessments = useMemo(() => {
    const q = histQuery.trim().toLowerCase();
    return [...assessments]
      .filter((row) => {
        const d = String(row.completed_on || row.taken_date || "").slice(0, 10);
        const textOk =
          !q ||
          `${row.title} ${row.mbti_type} ${row.interest_primary} ${row.interest_secondary} ${row.learning_style} ${row.test_code || ""}`
            .toLowerCase()
            .includes(q);
        const fromOk = !dateFrom || d >= dateFrom;
        const toOk = !dateTo || d <= dateTo;
        return textOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = sortDir === "asc" ? 1 : -1;
        if (sortBy === "attempt") return ((a.attempt_number || 1) - (b.attempt_number || 1)) * factor;
        return String(a.completed_on || a.taken_date || "").localeCompare(String(b.completed_on || b.taken_date || "")) * factor;
      });
  }, [assessments, histQuery, dateFrom, dateTo, sortBy, sortDir]);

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

  function handleBeginWithCode(e?: React.FormEvent) {
    if (e) e.preventDefault();
    try {
      const codeToUse = enteredCode.trim() || student.test_code || "";
      startAssessmentWithCode(student.id, codeToUse);
      refresh();
      // Always start from Question 1 if resuming after pause/logout without expiring the code
      setAnswers({});
      setStepIndex(0);
      setCompletedId(null);
      setRunning(true);
      toast.success(`Test code ${codeToUse} validated (${selectedLanguage} · ${activeQuestions.length} Qs).`);
    } catch (err: any) {
      toast.error(err?.message || "Invalid or expired test code");
    }
  }

  function handlePauseAndExit() {
    // Do NOT expire code when pausing or logging out — stays "in_use"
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

      {/* Test Code Status & Entry Card */}
      {isVerified && !running && !isPaperSubmit && (
        <SectionCard
          title="Assessment test-code lifecycle"
          description="One valid code is issued upon M&E verification (or after M&E approves a retake request)"
          action={
            <Badge
              variant={
                codeStatus === "available"
                  ? "default"
                  : codeStatus === "in_use"
                    ? "secondary"
                    : "outline"
              }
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
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border bg-secondary/30 p-3.5">
                <p className="text-[10px] font-semibold uppercase text-muted-foreground">Assigned Test Code</p>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-base font-bold text-primary">
                  <KeyRound className="h-4 w-4" />
                  {student.test_code || "Pending issuance"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {codeStatus === "available"
                    ? "Available — enter below to start"
                    : codeStatus === "in_use"
                      ? "In Use — restarts from Q1 on re-entry"
                      : "Completed — report generated"}
                </p>
              </div>
              <div className="rounded-xl border bg-background p-3.5">
                <p className="text-[10px] font-semibold uppercase text-muted-foreground">Completed Attempts</p>
                <p className="mt-1 font-heading text-base font-bold">{assessments.length}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">All historical reports preserved</p>
              </div>
              <div className="rounded-xl border bg-background p-3.5">
                <p className="text-[10px] font-semibold uppercase text-muted-foreground">Retake Approval Status</p>
                <p className="mt-1 font-heading text-sm font-semibold capitalize">
                  {latestRetake ? latestRetake.status.replaceAll("_", " ") : "No retake requested"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {pendingRetake ? "Awaiting M&E coordinator decision" : latestRetake?.remarks || "Requires M&E approval"}
                </p>
              </div>
            </div>

            {canStartWithCode ? (
              <form onSubmit={handleBeginWithCode} className="flex flex-wrap items-end gap-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
                <div className="w-full sm:w-48 space-y-1.5">
                  <Label htmlFor="assessment-language" className="flex items-center gap-1 text-xs font-semibold">
                    <Languages className="h-3.5 w-3.5 text-primary" /> Assessment Language
                  </Label>
                  <select
                    id="assessment-language"
                    className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-xs font-medium"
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
                  <Label htmlFor="test-code-input" className="text-xs font-semibold">
                    Enter your assessment test code to {codeStatus === "in_use" ? "restart from Q1" : "begin"}
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="test-code-input"
                      placeholder={student.test_code || "AVN-EKH-..."}
                      value={enteredCode}
                      onChange={(e) => setEnteredCode(e.target.value.toUpperCase())}
                      className="bg-background font-mono uppercase"
                    />
                    <Button
                      type="button"
                      variant="outline"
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
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-xs">
                <div>
                  <p className="font-semibold">
                    {pendingRetake
                      ? `Retake request (${pendingRetake.request_ref}) is Pending M&E Approval`
                      : "Assessment completed. Open My Reports to download your PDF."}
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    {pendingRetake
                      ? "An M&E coordinator will review your previous report and reason before issuing a new test code."
                      : programmeSettings.retakeAllowed === false
                        ? "Retakes are currently disabled in Super Admin Programme Settings."
                        : "Submit a retake request to M&E if you need another assessment attempt."}
                  </p>
                </div>
                {!pendingRetake && programmeSettings.retakeAllowed !== false && (
                  <Button variant="outline" onClick={() => setRetakeOpen(true)}>
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Request retake from M&amp;E
                  </Button>
                )}
              </div>
            )}
          </div>
        </SectionCard>
      )}

      {/* Unified 106-Question Assessment Runner */}
      {running && currentQ && (
        <SectionCard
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

            <div className="rounded-xl border border-border bg-secondary/20 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-primary">
                  Q{currentQ.id} / {totalCount} · {currentQ.dimension}
                </p>
                {currentQ.title && <Badge variant="outline">{currentQ.title}</Badge>}
              </div>
              <h3 className="mt-2 font-heading text-base font-semibold leading-snug">{currentQ.prompt}</h3>

              <div className="mt-4 space-y-2.5">
                {currentQ.options.map((opt, idx) => {
                  const chosen = answers[currentQ.id] === idx;
                  return (
                    <button
                      key={`${currentQ.id}-${idx}`}
                      type="button"
                      onClick={() => selectOption(currentQ.id, idx)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        chosen
                          ? "border-primary bg-primary/10 font-medium text-foreground"
                          : "border-border bg-card hover:border-primary/40"
                      }`}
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

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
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
                      className={`h-7 rounded text-[10.5px] font-medium tabular-nums transition-colors ${
                        isCurrent
                          ? "bg-primary text-primary-foreground ring-2 ring-primary/40"
                          : isAnswered
                            ? "bg-emerald-500/15 text-emerald-800 hover:bg-emerald-500/25"
                            : "bg-secondary/60 text-muted-foreground hover:bg-secondary"
                      }`}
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

      {/* Attempt & Report History (NO Readiness Score) */}
      <SectionCard
        title="Assessment attempt & retake history"
        description="Retains every completed attempt and report alongside test code & M&E retake status"
        action={
          isVerified && filteredAssessments.length > 0 && canExport ? (
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadTableCsv(
                    `assessment-history-${student.student_ref}`,
                    [
                      { key: "attempt", label: "Attempt #" },
                      { key: "date", label: "Assessment Date" },
                      { key: "code", label: "Test Code" },
                      { key: "status", label: "Status" },
                      { key: "report_date", label: "Report Generated" },
                      { key: "mbti", label: "MBTI" },
                      { key: "interests", label: "Top Interests" },
                    ],
                    filteredAssessments.map((r, i) => ({
                      attempt: r.attempt_number || filteredAssessments.length - i,
                      date: r.taken_date,
                      code: r.test_code || "AVN-CORE",
                      status: r.status || "completed",
                      report_date: String(r.report_generated_at || r.completed_on || r.taken_date).slice(0, 10),
                      mbti: r.mbti_type || "—",
                      interests: [r.interest_primary, r.interest_secondary].filter(Boolean).join(" / "),
                    })),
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
                    `assessment-history-${student.student_ref}`,
                    "Assessment History",
                    [
                      { key: "attempt", label: "Attempt #" },
                      { key: "date", label: "Assessment Date" },
                      { key: "code", label: "Test Code" },
                      { key: "status", label: "Status" },
                      { key: "report_date", label: "Report Generated" },
                      { key: "mbti", label: "MBTI" },
                      { key: "interests", label: "Top Interests" },
                    ],
                    filteredAssessments.map((r, i) => ({
                      attempt: r.attempt_number || filteredAssessments.length - i,
                      date: r.taken_date,
                      code: r.test_code || "AVN-CORE",
                      status: r.status || "completed",
                      report_date: String(r.report_generated_at || r.completed_on || r.taken_date).slice(0, 10),
                      mbti: r.mbti_type || "—",
                      interests: [r.interest_primary, r.interest_secondary].filter(Boolean).join(" / "),
                    })),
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
                    `${student.student_ref} · ${student.school}`,
                    [
                      { key: "attempt", label: "Attempt #" },
                      { key: "date", label: "Date" },
                      { key: "code", label: "Code" },
                      { key: "mbti", label: "MBTI" },
                      { key: "interests", label: "Interests" },
                    ],
                    filteredAssessments.map((r, i) => ({
                      attempt: r.attempt_number || filteredAssessments.length - i,
                      date: r.completed_on || r.taken_date,
                      code: r.test_code || "AVN-CORE",
                      mbti: r.mbti_type || "—",
                      interests: [r.interest_primary, r.interest_secondary].filter(Boolean).join(" / "),
                    })),
                  )
                }
              >
                PDF
              </Button>
            </div>
          ) : null
        }
      >
        {!isVerified || assessments.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            {!isVerified
              ? "Assessment history unlocks after M&E verification."
              : "No completed attempt yet. Validate your issued test code above to start."}
          </div>
        ) : (
          <div className="space-y-4">
            <FilterBar
              searchValue={histQuery}
              onSearchChange={setHistQuery}
              searchPlaceholder="Search MBTI, interest, code or style…"
              dateRange={{
                from: dateFrom,
                to: dateTo,
                onFromChange: setDateFrom,
                onToChange: setDateTo,
              }}
              sort={{
                value: sortBy,
                dir: sortDir,
                options: [
                  { value: "date", label: "Completion date" },
                  { value: "attempt", label: "Attempt number" },
                ],
                onChange: setSortBy,
                onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
              }}
              onClearAll={() => {
                setHistQuery("");
                setDateFrom("");
                setDateTo("");
              }}
              filteredCount={filteredAssessments.length}
              totalCount={assessments.length}
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2.5">Attempt</th>
                    <th>Test Code</th>
                    <th>Assessment Date</th>
                    <th>Report Generated</th>
                    <th>Profile (MBTI · Interests)</th>
                    <th>Status</th>
                    <th className="text-right">Report</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssessments.map((row, i) => (
                    <tr key={row.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <ClipboardCheck className="h-4 w-4 text-primary" />
                          Attempt #{row.attempt_number || filteredAssessments.length - i}
                        </span>
                      </td>
                      <td className="font-mono text-xs">{row.test_code || "AVN-CORE"}</td>
                      <td className="text-xs text-muted-foreground">{formatDate(row.taken_date, "d MMM yyyy")}</td>
                      <td className="text-xs text-muted-foreground">{formatDate(row.report_generated_at || row.completed_on, "d MMM yyyy")}</td>
                      <td className="text-xs">
                        <strong>{row.mbti_type || "INFJ"}</strong> · {[row.interest_primary, row.interest_secondary].filter(Boolean).join(" / ")}
                      </td>
                      <td>
                        <Badge variant="default">Completed · Available</Badge>
                      </td>
                      <td className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link to="/student/reports">View &amp; PDF</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {retakeRequests.length > 0 && (
          <div className="mt-5 space-y-2 border-t border-border pt-4 text-xs">
            <p className="font-semibold uppercase tracking-wider text-muted-foreground">Retake requests &amp; M&amp;E approvals</p>
            {retakeRequests.map((req) => (
              <div key={req.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3">
                <div>
                  <p className="font-semibold">
                    {req.request_ref} · Based on Attempt #{req.previous_attempt} ({req.previous_date})
                  </p>
                  <p className="text-muted-foreground">Reason: {req.reason}</p>
                  {req.remarks && <p className="mt-0.5 text-foreground"><strong>M&amp;E Remarks:</strong> {req.remarks}</p>}
                  {req.issued_code && <p className="mt-0.5 font-mono text-primary">New Test Code Issued: {req.issued_code}</p>}
                </div>
                <Badge variant={req.status === "approved" ? "default" : req.status === "rejected" ? "destructive" : "secondary"}>
                  {req.status.replaceAll("_", " ")}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Request Retake Modal */}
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
