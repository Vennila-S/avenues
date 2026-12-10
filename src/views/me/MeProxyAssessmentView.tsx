"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, ClipboardList, Languages, Lock, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Link, useNavigate } from "@/lib/router";
import { useAuth } from "@/lib/AuthContext";
import { useMe } from "@/components/me/MeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { saveStudentAssessment } from "@/lib/demoStoreOps";
import { ASSESSMENT_QUESTIONS, scoreAssessmentAnswers, type QuizQuestion } from "@/lib/studentAssessmentEngine";
import { getAvailableQuestionLanguages, toQuizQuestions } from "@/lib/questionBank";
import { hasRbacPermission } from "@/lib/rbac";
import { workspaceOf } from "@/lib/workspaces";

function modeOf(student: any): "paper" | "student" | "" {
  if (student.submission_mode === "paper" || student.paper_submit === true) return "paper";
  if (student.registration_status === "verified") return "student";
  return "";
}

export default function MeProxyAssessmentView() {
  const params = useParams<{ studentRef: string }>();
  const studentRef = decodeURIComponent(String(params?.studentRef || ""));
  const navigate = useNavigate();
  const { students, refresh } = useMe();
  const { user } = useAuth();
  const role = workspaceOf(user);
  const canManage = hasRbacPermission(role, "assessments_manage", "edit");
  const actorName = String((user as any)?.full_name || (user as any)?.name || "M&E Coordinator");

  const student = useMemo(
    () => students.find((s) => s.id === studentRef || s.student_ref === studentRef) || null,
    [students, studentRef],
  );

  const [languages, setLanguages] = useState<string[]>(["English"]);
  const [language, setLanguage] = useState("English");
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>(ASSESSMENT_QUESTIONS);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    const langs = getAvailableQuestionLanguages();
    setLanguages(langs);
    if (!langs.includes(language)) setLanguage(langs[0] || "English");
  }, [language]);

  useEffect(() => {
    // Fixed bank order by qNo — never shuffle for M&E paper entry
    const qs = toQuizQuestions(language);
    setActiveQuestions(qs.length ? qs : ASSESSMENT_QUESTIONS);
    setAnswers({});
    setStepIndex(0);
  }, [language, student?.student_ref]);

  const currentQ = activeQuestions[stepIndex] || activeQuestions[0];
  const answeredCount = Object.keys(answers).length;
  const pctDone = activeQuestions.length ? Math.round((answeredCount / activeQuestions.length) * 100) : 0;

  function handleSubmit() {
    if (!student || !canManage) return;
    if (modeOf(student) !== "paper") {
      toast.error("Only Paper submit students can be assessed by M&E.");
      return;
    }
    const scored = scoreAssessmentAnswers(answers, activeQuestions);
    const saved = saveStudentAssessment(student, scored, {
      submission_mode: "paper",
      submitted_by_role: "M&E",
      submitted_by: actorName,
    });
    refresh();
    toast.success(
      `Paper assessment submitted for ${student.full_name}. Report (Attempt #${saved.attempt_number}) is on their profile.`,
    );
    navigate({ to: "/me/assessments" });
  }

  if (!student) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/me/assessments">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to assessments
          </Link>
        </Button>
        <p className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
          Student not found for <span className="font-mono">{studentRef || "—"}</span>.
        </p>
      </div>
    );
  }

  const completed = ["completed", "reviewed"].includes(String(student.assessment_status || ""));
  if (modeOf(student) !== "paper" || completed) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/me/assessments">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to assessments
          </Link>
        </Button>
        <p className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
          {completed
            ? "Assessment already completed for this student."
            : "This student is not set to Paper submit. Switch mode on the assessments list first."}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="M&E · Paper assessment · Full page"
        title={`Submit assessment · ${student.full_name}`}
        description={`${student.student_ref} · ${student.grade} · Questions in fixed bank order (not shuffled)`}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/me/assessments">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-950">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        Entering answers from the printed paper. Student portal test remains locked.
      </div>

      <div className="avenues-surface overflow-hidden">
        <div className="avenues-inset-canvas space-y-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <ClipboardList className="h-3.5 w-3.5 text-primary" />
              <Languages className="h-3.5 w-3.5" />
              <select
                className="h-8 rounded-md border bg-background px-2"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Assessment language"
              >
                {languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAnswers({});
                setStepIndex(0);
              }}
            >
              <RefreshCw className="mr-1 h-3.5 w-3.5" /> Reset
            </Button>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
              <span>
                Q{stepIndex + 1} of {activeQuestions.length}
              </span>
              <span>{pctDone}% answered</span>
            </div>
            <Progress value={pctDone} className="h-2" />
          </div>

          {currentQ && (
            <div className="rounded-xl border bg-card p-4 sm:p-5">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{currentQ.sectionLabel}</p>
              <p className="mt-1 text-base font-semibold leading-snug">
                {currentQ.title ? `${currentQ.title}: ` : ""}
                {currentQ.prompt}
              </p>
              <div className="mt-4 space-y-2">
                {currentQ.options.map((opt, idx) => {
                  const selected = answers[currentQ.id] === idx;
                  return (
                    <button
                      key={`${currentQ.id}-${idx}`}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))}
                      className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                        selected ? "border-primary bg-primary/5" : "hover:bg-muted/40"
                      }`}
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold">
                        {opt.label || String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button size="sm" variant="outline" disabled={stepIndex <= 0} onClick={() => setStepIndex((n) => Math.max(0, n - 1))}>
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={stepIndex >= activeQuestions.length - 1}
              onClick={() => setStepIndex((n) => Math.min(activeQuestions.length - 1, n + 1))}
            >
              Next
            </Button>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
            <Button variant="outline" asChild>
              <Link to="/me/assessments">Cancel</Link>
            </Button>
            <Button disabled={!canManage || answeredCount < activeQuestions.length} onClick={handleSubmit}>
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Submit &amp; generate report
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
