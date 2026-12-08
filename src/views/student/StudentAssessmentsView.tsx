"use client";

import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ArrowRight, CheckCircle2, ClipboardCheck, Download, Lock, PlayCircle, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { FilterBar } from "@/components/common/TableControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ASSESSMENT_QUESTIONS, scoreAssessmentAnswers } from "@/lib/studentAssessmentEngine";
import { downloadTableCsv, downloadTableExcel, downloadTablePdf } from "@/lib/reportExports";
import { saveStudentAssessment } from "@/lib/demoStoreOps";
import { formatDate } from "@/lib/format";

const SECTIONS = [
  { key: "multi_dimensional", label: "Part 1: Personality & Style (Q1–30)", startIdx: 0, endIdx: 29 },
  { key: "riasec", label: "Part 2: RIASEC Interests (Q31–66)", startIdx: 30, endIdx: 65 },
  { key: "aptitude", label: "Part 3: Aptitude Abilities (Q67–106)", startIdx: 66, endIdx: 105 },
] as const;

export default function StudentAssessmentsView() {
  const { student, assessments, assessmentModules, programmeSettings, refresh } = useStudent();
  const [running, setRunning] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [completedId, setCompletedId] = useState<string | null>(null);
  const [histQuery, setHistQuery] = useState("");
  const [bandFilter, setBandFilter] = useState("all");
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
          `${row.title} ${row.mbti_type} ${row.interest_primary} ${row.interest_secondary} ${row.learning_style}`
            .toLowerCase()
            .includes(q);
        const bandOk = bandFilter === "all" || (row.band || "proficient") === bandFilter;
        const fromOk = !dateFrom || d >= dateFrom;
        const toOk = !dateTo || d <= dateTo;
        return textOk && bandOk && fromOk && toOk;
      })
      .sort((a, b) => {
        const factor = sortDir === "asc" ? 1 : -1;
        if (sortBy === "score") return ((a.score || 0) - (b.score || 0)) * factor;
        return String(a.completed_on || a.taken_date || "").localeCompare(String(b.completed_on || b.taken_date || "")) * factor;
      });
  }, [assessments, histQuery, bandFilter, dateFrom, dateTo, sortBy, sortDir]);

  if (!student) return null;

  const isVerified = student.registration_status === "verified";
  const accessEnabled = programmeSettings.assessmentAccessEnabled !== false && isVerified;
  const primaryModule = assessmentModules.find((m) => m.enabled) || assessmentModules[0];
  const currentQ = ASSESSMENT_QUESTIONS[stepIndex];
  const answeredCount = Object.keys(answers).length;
  const totalCount = ASSESSMENT_QUESTIONS.length; // 106 questions
  const pctDone = Math.round((answeredCount / totalCount) * 100);
  const doneAlready = isVerified && assessments.length > 0;

  function selectOption(qId: number, optionIdx: number) {
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  }

  function autoFillRemainingForDemo() {
    setAnswers((prev) => {
      const next = { ...prev };
      ASSESSMENT_QUESTIONS.forEach((q, idx) => {
        if (next[q.id] === undefined) {
          // Pick deterministic varied demo answers across all 106 questions
          next[q.id] = idx % q.options.length;
        }
      });
      return next;
    });
    toast.success("All 106 questions populated for demo preview — review or submit!");
  }

  function handleSubmitQuiz() {
    const scored = scoreAssessmentAnswers(answers);
    const saved = saveStudentAssessment(student, scored);
    refresh();
    setRunning(false);
    setCompletedId(saved.id);
    toast.success("106-question assessment completed! Your report is ready.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Psychometric assessment · 106 questions"
        title="Comprehensive psychometric assessment"
        description="One unified 106-question assessment covering Multi-Dimensional Personality & Learning Style (Q1–30), RIASEC Interests (Q31–66) and 8 Aptitude Abilities (Q67–106)."
        actions={
          accessEnabled && !running ? (
            <Button onClick={() => { setAnswers({}); setStepIndex(0); setCompletedId(null); setRunning(true); }}>
              <PlayCircle className="mr-1.5 h-4 w-4" />
              {doneAlready ? "Retake 106-question assessment" : "Start 106-question assessment"}
            </Button>
          ) : null
        }
      />

      {!isVerified ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">M&amp;E verification required before taking the assessment</p>
              <p className="mt-0.5 text-amber-900">
                Your registration (<span className="font-semibold">{student.student_ref}</span>) is currently{" "}
                <span className="font-semibold">{student.registration_status.replaceAll("_", " ")}</span> in the Registration Base.
                Once an authorised M&amp;E user uploads your ID document and verifies your record into the Programme Base, this 106-question assessment unlocks automatically.
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/student/profile">View verification tracker</Link>
          </Button>
        </div>
      ) : (
        programmeSettings.assessmentAccessEnabled === false && (
          <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <Lock className="h-4 w-4 shrink-0" />
            <span>Assessment access is currently paused by the Super Admin in Programme Settings.</span>
          </div>
        )
      )}

      {completedId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/80 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700" />
            <div>
              <p className="text-sm font-semibold text-emerald-950">All 106 questions scored &amp; saved to your shared record</p>
              <p className="mt-0.5 text-xs text-emerald-800">
                Your Career DNA report and 1-on-1 counselling eligibility are now unlocked.
              </p>
            </div>
          </div>
          <Button asChild size="sm">
            <Link to="/student/reports">
              View &amp; download report <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {/* Unified 106-Question Assessment Runner */}
      {running && currentQ && (
        <SectionCard
          title="Comprehensive Psychometric & Career Readiness Assessment"
          description={`Question ${currentQ.id} of ${totalCount} · ${currentQ.sectionLabel}`}
          action={
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={autoFillRemainingForDemo}>
                <Wand2 className="mr-1.5 h-3.5 w-3.5" /> Auto-fill remaining (Demo)
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setRunning(false)}>
                Exit
              </Button>
            </div>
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

            {/* Section jump tabs */}
            <div className="flex flex-wrap gap-2">
              {SECTIONS.map((sec) => {
                const active = currentQ.section === sec.key;
                const answeredInSec = ASSESSMENT_QUESTIONS.slice(sec.startIdx, sec.endIdx + 1).filter(
                  (q) => answers[q.id] !== undefined,
                ).length;
                const totalInSec = sec.endIdx - sec.startIdx + 1;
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

            {/* Current Question Card */}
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

            {/* Prev / Next / Submit */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                disabled={stepIndex === 0}
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              >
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
                    Submit all 106 answers &amp; generate report
                  </Button>
                )}
              </div>
            </div>

            {/* All 106 Questions Navigator Grid */}
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Question navigator (All {totalCount} questions — click any number to inspect or jump)
              </p>
              <div className="grid grid-cols-10 gap-1 sm:grid-cols-15 md:grid-cols-[repeat(18,minmax(0,1fr))]">
                {ASSESSMENT_QUESTIONS.map((q, idx) => {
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

      {/* Single Unified Assessment Card */}
      <SectionCard
        title="Assigned assessment"
        description="Single unified psychometric assessment containing all 106 questions"
      >
        {primaryModule && !primaryModule.enabled ? (
          <p className="py-4 text-sm text-muted-foreground">This assessment is currently disabled by the Super Admin.</p>
        ) : (
          <div className="rounded-xl border border-border bg-background/60 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">106 Questions Total</Badge>
                  <Badge variant={doneAlready ? "default" : "secondary"}>
                    {doneAlready ? "Completed" : isVerified ? "Assigned · Ready" : "Locked (Pending M&E)"}
                  </Badge>
                </div>
                <h2 className="mt-2 font-heading text-base font-semibold">
                  {primaryModule?.name || "Comprehensive Psychometric & Career Readiness Assessment (106 Questions)"}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Code: {primaryModule?.code || "AVN-CORE-106"} · Target: {primaryModule?.cohort || "All cohorts"}
                </p>
              </div>
              <Button
                disabled={!accessEnabled || running}
                onClick={() => { setAnswers({}); setStepIndex(0); setRunning(true); }}
              >
                <Sparkles className="mr-1.5 h-4 w-4" />
                {doneAlready ? "Retake assessment" : "Begin 106-question test"}
              </Button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border bg-card p-3 text-xs">
                <p className="font-semibold text-primary">Part 1 · Q1–Q30 (30 items)</p>
                <p className="mt-0.5 text-muted-foreground">Personality (MBTI), Learning Style (VARK) &amp; Motivation</p>
              </div>
              <div className="rounded-lg border bg-card p-3 text-xs">
                <p className="font-semibold text-primary">Part 2 · Q31–Q66 (36 items)</p>
                <p className="mt-0.5 text-muted-foreground">Career Interest Profiler across 6 RIASEC dimensions</p>
              </div>
              <div className="rounded-lg border bg-card p-3 text-xs">
                <p className="font-semibold text-primary">Part 3 · Q67–Q106 (40 items)</p>
                <p className="mt-0.5 text-muted-foreground">Aptitude across 8 abilities (VA, NA, SA, CA, CL, MA, RA, PM)</p>
              </div>
            </div>
          </div>
        )}
      </SectionCard>

      {/* Assessment History */}
      <SectionCard
        title="Assessment history & progress"
        description="Chronological record of completed attempts on your profile with search, filters and downloads"
        action={
          isVerified && filteredAssessments.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadTableCsv(
                    `assessment-history-${student.student_ref}`,
                    [
                      { key: "title", label: "Assessment" },
                      { key: "date", label: "Date" },
                      { key: "score", label: "Readiness" },
                      { key: "band", label: "Band" },
                      { key: "mbti", label: "MBTI" },
                      { key: "interests", label: "Top Interests" },
                    ],
                    filteredAssessments.map((r) => ({
                      title: r.title || "106-Question Assessment",
                      date: r.completed_on || r.taken_date,
                      score: `${r.score ?? "—"}/100`,
                      band: r.band || "proficient",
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
                      { key: "title", label: "Assessment" },
                      { key: "date", label: "Date" },
                      { key: "score", label: "Readiness" },
                      { key: "band", label: "Band" },
                      { key: "mbti", label: "MBTI" },
                      { key: "interests", label: "Top Interests" },
                    ],
                    filteredAssessments.map((r) => ({
                      title: r.title || "106-Question Assessment",
                      date: r.completed_on || r.taken_date,
                      score: r.score ?? 0,
                      band: r.band || "proficient",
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
                      { key: "title", label: "Assessment" },
                      { key: "date", label: "Date" },
                      { key: "score", label: "Readiness" },
                      { key: "mbti", label: "MBTI" },
                      { key: "interests", label: "Interests" },
                    ],
                    filteredAssessments.map((r) => ({
                      title: r.title || "106-Question Assessment",
                      date: r.completed_on || r.taken_date,
                      score: `${r.score ?? "—"}/100`,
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
              ? "Assessment history is empty until M&E verification and assessment completion."
              : "You have not completed the 106-question assessment yet. Click Begin above to start."}
          </div>
        ) : (
          <div className="space-y-4">
            <FilterBar
              searchValue={histQuery}
              onSearchChange={setHistQuery}
              searchPlaceholder="Search MBTI, interest or style…"
              selects={[
                {
                  key: "band",
                  label: "Band",
                  value: bandFilter,
                  onChange: setBandFilter,
                  options: [
                    { value: "strong", label: "Strong" },
                    { value: "proficient", label: "Proficient" },
                    { value: "emerging", label: "Emerging" },
                  ],
                },
              ]}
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
                  { value: "date", label: "Date" },
                  { value: "score", label: "Readiness score" },
                ],
                onChange: setSortBy,
                onToggleDir: () => setSortDir((d) => (d === "asc" ? "desc" : "asc")),
              }}
              onClearAll={() => {
                setHistQuery("");
                setBandFilter("all");
                setDateFrom("");
                setDateTo("");
              }}
              filteredCount={filteredAssessments.length}
              totalCount={assessments.length}
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2.5">Assessment</th>
                    <th>Date</th>
                    <th>Readiness</th>
                    <th>MBTI</th>
                    <th>Top Interests</th>
                    <th>Learning Style</th>
                    <th className="text-right">Report</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssessments.map((row) => (
                    <tr key={row.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <ClipboardCheck className="h-4 w-4 text-primary" />
                          {row.title || "Comprehensive Psychometric & Career Readiness (106 Questions)"}
                        </span>
                      </td>
                      <td className="text-xs text-muted-foreground">{formatDate(row.completed_on || row.taken_date, "d MMM yyyy")}</td>
                      <td>
                        <Badge variant="outline">{row.score ?? "—"}/100 ({row.band || "proficient"})</Badge>
                      </td>
                      <td className="font-semibold">{row.mbti_type || "INFJ"}</td>
                      <td className="text-xs">{[row.interest_primary, row.interest_secondary].filter(Boolean).join(" · ")}</td>
                      <td className="text-xs">{row.learning_style || "Visual"}</td>
                      <td className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link to="/student/reports">Open report</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
