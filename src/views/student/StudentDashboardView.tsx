"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import {
  ArrowRight,
  Banknote,
  BookOpen,
  Brain,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileText,
  Heart,
  KeyRound,
  Landmark,
  Lightbulb,
  ListChecks,
  MonitorSmartphone,
  ShieldCheck,
  Sparkles,
  Target,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import { useStudent } from "@/components/student/StudentProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { SectionCard } from "@/components/common/SectionCard";
import { InsetNavCard } from "@/components/common/InsetNavCard";
import { StatusPill } from "@/components/common/StatusPill";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDate } from "@/lib/format";
import { getLiveCareers } from "@/lib/studentLiveCatalog";
import { resolveStudentCareerReport } from "@/lib/careerReport";
import { digitalLiteracyFromMacro } from "@/lib/reportLanguages";
import { macroOutcomesOf } from "@/lib/macroProfiling";
import { resolveKpiTone } from "@/lib/kpi-tones";
import { cn } from "@/lib/utils";

function dash(value?: string | number | null) {
  if (value === null || value === undefined) return "—";
  const text = String(value).trim();
  return text && text !== "—" ? text : "—";
}

function isMissing(value?: string | number | null) {
  return dash(value) === "—";
}

const QUICK_LINKS = [
  { to: "/student/profile", title: "My profile & verification", desc: "Personal details & Registration Base status", icon: UserRound },
  { to: "/student/assessments", title: "Take assessment & code", desc: "Enter assigned code for 106-question test", icon: Sparkles },
  { to: "/student/reports", title: "Assessment & session reports", desc: "Full results history & PDFs", icon: FileText },
  { to: "/student/counselling", title: "Counselling & action plans", desc: "Sessions, recommendations & follow-ups", icon: CalendarClock },
  { to: "/student/careers", title: "Career library", desc: "Cluster → subcluster → role pathways", icon: Compass },
  { to: "/student/colleges", title: "College library", desc: "Domestic & overseas institutions", icon: Landmark },
  { to: "/student/exams", title: "Entrance exams", desc: "CUET, NEET, JEE, NERIST & timelines", icon: ListChecks },
  { to: "/student/scholarships", title: "Scholarships", desc: "ST Post-Matric, Ishan Uday & merit aid", icon: Banknote },
  { to: "/student/resources", title: "Resources", desc: "Career landscape guides & prep packs", icon: BookOpen },
];

const CAREER_STATUS_ORDER = ["explored", "enrolled", "in_progress", "completed"] as const;
const CAREER_STATUS_LABEL: Record<(typeof CAREER_STATUS_ORDER)[number], string> = {
  explored: "Explored",
  enrolled: "Enrolled",
  in_progress: "In Progress",
  completed: "Completed",
};

function codeStatusLabel(verified: boolean, codeStatus: string, hasAssessment: boolean) {
  if (!verified) return "Not issued";
  if (codeStatus === "available") return "Available";
  if (codeStatus === "in_use") return "In Use";
  if (hasAssessment || codeStatus === "expired") return "Completed";
  return "Not issued";
}

export default function StudentDashboardView() {
  const { student, assessments, retakeRequests, sessions, groups, guidance, assignedCounsellor } = useStudent();
  const [liveCareers, setLiveCareers] = useState<ReturnType<typeof getLiveCareers>>([]);
  useEffect(() => {
    setLiveCareers(getLiveCareers());
  }, []);

  const latest = assessments[0];
  const verified = student?.registration_status === "verified";
  const hasAssessment = Boolean(verified && latest);

  const report = useMemo(
    () => (student && hasAssessment ? resolveStudentCareerReport(student) : null),
    [hasAssessment, student],
  );
  const outcomes = useMemo(
    () => (student && hasAssessment ? macroOutcomesOf(student) : { macro: null, softSkills: [] as string[], vocationalTracks: [] as string[] }),
    [hasAssessment, student],
  );
  const topCareers = useMemo(() => {
    if (!student || !hasAssessment) return [];
    const history: Record<string, string> = student.career_pathway_status || {};
    const fromClusters = (report?.clusterScores || []).slice(0, 5).map((c) => ({
      id: c.key,
      title: c.label,
      score: c.score,
      status: (history[c.key] || "explored") as (typeof CAREER_STATUS_ORDER)[number],
    }));
    if (fromClusters.length) return fromClusters;
    return liveCareers
      .filter((c) => c.riasec === latest?.interest_primary || c.riasec === latest?.interest_secondary)
      .slice(0, 5)
      .map((c, idx) => ({
        id: c.title,
        title: c.title,
        score: Math.max(55, 92 - idx * 6),
        status: "explored" as const,
      }));
  }, [report, liveCareers, latest, student, hasAssessment]);

  if (!student) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <p className="font-heading text-lg font-semibold">No student record found</p>
        <p className="mt-1 text-sm text-muted-foreground">Complete self-registration to start your career journey.</p>
        <Button asChild className="mt-4">
          <Link to="/student-register">Self-register now</Link>
        </Button>
      </div>
    );
  }

  const upcomingSessions = sessions.filter((s) => s.status === "scheduled" || s.status === "requested");
  const upcomingGroups = groups.filter((g) => g.status === "scheduled" || g.status === "planned");
  const pendingRetake = retakeRequests.find((r) => r.status === "pending_approval");
  const activeGuidance = guidance[0];

  const codeStatus = student.code_status || (hasAssessment ? "expired" : verified ? "available" : "not_issued");
  const canStartWithCode = verified && (codeStatus === "available" || codeStatus === "in_use");
  const assessmentLabel = codeStatusLabel(verified, codeStatus, hasAssessment);
  const dims = report?.dimensions;
  const digitalLiteracy = digitalLiteracyFromMacro(outcomes.vocationalTracks, outcomes.macro?.key);

  const primaryStream =
    report?.streamRecommendations?.find((s) => s.status === "primary") ||
    (student.recommended_stream ? { title: student.recommended_stream } : null);
  const secondaryStream =
    report?.streamRecommendations?.find((s) => s.status === "backup") ||
    (student.backup_stream ? { title: student.backup_stream } : null);

  const subjectMapping = (report?.subjectScores || [])
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  const counsellingDone =
    Boolean(activeGuidance) || sessions.some((s) => s.status === "completed") || groups.some((g) => g.status === "completed");

  const journeySteps = [
    { label: "Self-registration submitted", done: true, detail: "In Registration Base" },
    {
      label: "M&E ID verification",
      done: verified,
      detail: verified ? "In Programme Base" : student.registration_status === "returned" ? "Returned for fix" : "—",
    },
    {
      label: "Assessment & test code",
      done: hasAssessment,
      detail: hasAssessment
        ? `${dash(latest.mbti_type)} · Attempt #${latest.attempt_number || 1}`
        : canStartWithCode
          ? `Code ${dash(student.test_code)}`
          : "—",
    },
    {
      label: "Profiling & coach assignment",
      done: Boolean(assignedCounsellor),
      detail: assignedCounsellor ? dash(assignedCounsellor.name) : "—",
    },
    {
      label: "Counselling & action plan",
      done: counsellingDone,
      detail: counsellingDone ? "In progress" : "—",
    },
  ];
  const completedSteps = journeySteps.filter((s) => s.done).length;
  const progressPct = Math.round((completedSteps / journeySteps.length) * 100);

  const nextOneOnOne = upcomingSessions[0] || null;
  const nextGroup = upcomingGroups[0] || null;
  const oneOnOneLabel = nextOneOnOne
    ? formatDate(nextOneOnOne.scheduled_for, "d MMM, HH:mm")
    : "—";
  const groupCountLabel = upcomingGroups.length > 0 ? String(upcomingGroups.length) : "—";

  const resultTiles = [
    {
      key: "personality",
      title: "Personality",
      value: hasAssessment ? dash(latest?.mbti_type || dims?.personality?.type) : "—",
      detail: hasAssessment ? dash(dims?.personality?.typeLabel) : "—",
      icon: Brain,
      tone: "violet",
    },
    {
      key: "interest",
      title: "Interest",
      value: hasAssessment ? dash(latest?.interest_primary || dims?.interest?.[0]?.label) : "—",
      detail: hasAssessment ? `2nd: ${dash(latest?.interest_secondary || dims?.interest?.[1]?.label)}` : "—",
      icon: Heart,
      tone: "critical",
    },
    {
      key: "motivation",
      title: "Motivation",
      value: hasAssessment ? dash(latest?.motivation_top || dims?.motivation?.[0]?.label) : "—",
      detail: hasAssessment ? dash(dims?.motivation?.[1]?.label) : "—",
      icon: Target,
      tone: "ember",
    },
    {
      key: "learning",
      title: "Learning Style",
      value: hasAssessment ? dash(latest?.learning_style || dims?.learning?.[0]?.label) : "—",
      detail: hasAssessment ? dash(dims?.learning?.[0]?.description) : "—",
      icon: BookOpen,
      tone: "info",
    },
    {
      key: "aptitude",
      title: "Aptitude",
      value: hasAssessment ? dash(latest?.aptitude_top || dims?.aptitude?.[0]?.label) : "—",
      detail: hasAssessment
        ? `Verbal ${dash(latest?.verbal)}% · Numerical ${dash(latest?.numerical)}%`
        : "—",
      icon: Lightbulb,
      tone: "positive",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student workspace · EKH-IYEP"
        title={`Welcome, ${student.full_name.split(" ")[0]}`}
        description={`${student.student_ref} · ${student.grade} · ${student.school} · ${student.district}`}
        actions={
          <>
            {!verified ? (
              <Button asChild variant="outline" className="w-full rounded-xl sm:w-auto">
                <Link to="/student/profile">
                  <ShieldCheck className="mr-1.5 h-4 w-4" />
                  Awaiting M&amp;E verification
                </Link>
              </Button>
            ) : canStartWithCode ? (
              <Button asChild className="w-full rounded-xl sm:w-auto">
                <Link to="/student/assessments">
                  <KeyRound className="mr-1.5 h-4 w-4" />
                  {codeStatus === "in_use" ? "Resume test (In Use)" : "Enter code & start test"}
                </Link>
              </Button>
            ) : hasAssessment ? (
              <Button asChild className="w-full rounded-xl sm:w-auto">
                <Link to="/student/reports">
                  <FileText className="mr-1.5 h-4 w-4" />
                  View full report
                </Link>
              </Button>
            ) : (
              <Button asChild variant="outline" className="w-full rounded-xl sm:w-auto">
                <Link to="/student/assessments">
                  <Sparkles className="mr-1.5 h-4 w-4" />
                  {pendingRetake ? "Retake pending approval" : "Assessments & retake"}
                </Link>
              </Button>
            )}
            {assignedCounsellor ? (
              <Button asChild variant="outline" className="w-full rounded-xl sm:w-auto">
                <Link to="/student/counselling">
                  <CalendarClock className="mr-1.5 h-4 w-4" />
                  Counselling hub
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/[0.07] via-card to-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${verified ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-800"}`}
            >
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-base font-semibold">Your career journey</h2>
                <Badge variant={verified ? "default" : "secondary"}>
                  {verified ? "Verified · Programme Base" : student.registration_status.replaceAll("_", " ")}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {verified
                  ? `Verified by M&E on ${student.verified_on || "record"}. Results below unlock after your assessment.`
                  : "Your record is in the Registration Base until M&E verifies your ID."}
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/student/profile">
              Profile details <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
        <div className="mt-4 border-t border-border/60 pt-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium">Journey progress</span>
            <span className="text-muted-foreground">
              {completedSteps} of {journeySteps.length} · {progressPct}%
            </span>
          </div>
          <Progress value={progressPct} className="h-2.5" />
          <div className="avenues-grid-nav mt-3">
            {journeySteps.map((step, i) => (
              <div
                key={step.label}
                className={cn(
                  "avenues-inset-card px-2.5 py-2 text-[11px]",
                  step.done
                    ? "border-emerald-300 bg-gradient-to-br from-emerald-50 to-card"
                    : "border-amber-300 bg-gradient-to-br from-amber-50 to-card",
                )}
              >
                <p className="flex items-start gap-1 font-medium">
                  {step.done ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <span className="shrink-0 text-amber-800">{i + 1}.</span>
                  )}
                  <span className="leading-snug">{step.label}</span>
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="avenues-grid-kpi">
        <StatCard
          tone={hasAssessment ? "emerald" : "amber"}
          label="Assessment status"
          value={dash(assessmentLabel)}
          hint={
            hasAssessment
              ? `Report ready · ${dash(student.test_code)}`
              : canStartWithCode
                ? `Code: ${dash(student.test_code)}${pendingRetake ? " · Retake pending" : ""}`
                : "—"
          }
          icon={KeyRound}
        />
        <StatCard
          tone={nextOneOnOne ? "sky" : "amber"}
          label="Upcoming 1-on-1 session"
          value={oneOnOneLabel}
          hint={
            nextOneOnOne
              ? dash(nextOneOnOne.focus || assignedCounsellor?.name)
              : assignedCounsellor
                ? `Coach: ${assignedCounsellor.name}`
                : "—"
          }
          icon={CalendarClock}
        />
        <StatCard
          tone={upcomingGroups.length > 0 ? "violet" : "amber"}
          label="Upcoming group sessions"
          value={groupCountLabel}
          hint={nextGroup ? dash(nextGroup.name) : "—"}
          icon={Users}
        />
        <StatCard
          tone={assignedCounsellor ? "ember" : "amber"}
          label="Career coach"
          value={assignedCounsellor ? dash(assignedCounsellor.name) : "—"}
          hint={assignedCounsellor ? dash(assignedCounsellor.specialisation || assignedCounsellor.email) : "—"}
          icon={UserRound}
        />
      </div>

      <SectionCard
        title="Student result"
        description="Personality, Interest, Motivation, Learning Style & Aptitude — missing values show as —"
        action={
          hasAssessment ? (
            <Link to="/student/reports" className="text-xs font-medium text-primary hover:underline">
              Open full report →
            </Link>
          ) : (
            <Link to={verified ? "/student/assessments" : "/student/profile"} className="text-xs font-medium text-primary hover:underline">
              {verified ? "Take assessment →" : "Check verification →"}
            </Link>
          )
        }
      >
        <div className="avenues-grid-kpi-dense">
          {resultTiles.map((tile) => {
            const Icon = tile.icon;
            const missing = isMissing(tile.value);
            const tone = resolveKpiTone(missing ? "caution" : tile.tone);
            return (
              <div
                key={tile.key}
                className={cn(
                  "relative overflow-hidden rounded-2xl border p-3.5 pl-4 transition-shadow hover:shadow-[var(--surface-shadow)]",
                  tone.card,
                )}
              >
                <span className={cn("absolute inset-y-0 left-0 w-1.5", tone.bar)} aria-hidden="true" />
                <div className="flex items-start justify-between gap-2">
                  <p className={cn("text-[10px] font-semibold uppercase tracking-wider", tone.label)}>{tile.title}</p>
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border", tone.icon)}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2.5 font-heading text-lg font-semibold leading-tight capitalize text-foreground">
                  {tile.value}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{tile.detail}</p>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <div className="avenues-grid-2">
        <SectionCard
          title="Top 5 suggested suitable careers"
          description="Ranked from your psychometric & cluster scores"
          className={cn(!hasAssessment || !topCareers.length ? "border-amber-300/80 bg-gradient-to-br from-amber-50/80 via-card to-card" : "")}
        >
          <div className="space-y-2">
            {hasAssessment && topCareers.length
              ? topCareers.map((career, idx) => (
                  <div
                    key={career.id}
                    className="flex items-center gap-3 rounded-xl border border-orange-300 bg-gradient-to-r from-orange-100 to-orange-50 px-3 py-2.5"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-200 text-xs font-bold text-orange-950">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{career.title}</p>
                      <p className="text-[11px] text-muted-foreground">Suitability {career.score}%</p>
                    </div>
                    <Badge variant="outline">{CAREER_STATUS_LABEL[career.status] || "Explored"}</Badge>
                  </div>
                ))
              : [1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="flex items-center gap-3 rounded-xl border border-amber-200/80 bg-amber-50/50 px-3 py-2.5"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-xs font-bold text-amber-800">
                      {n}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">—</p>
                      <p className="text-[11px] text-muted-foreground">Suitability —</p>
                    </div>
                    <Badge variant="outline">—</Badge>
                  </div>
                ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Streams & subject mapping"
          description="Primary / secondary stream with strongest subjects"
          className={cn(!hasAssessment ? "border-amber-300/80 bg-gradient-to-br from-amber-50/80 via-card to-card" : "")}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div
              className={cn(
                "rounded-xl border p-3.5 shadow-sm",
                hasAssessment && (primaryStream?.title || student.stream)
                  ? "border-emerald-400 bg-gradient-to-br from-emerald-200 via-emerald-100 to-emerald-50"
                  : "border-amber-400 bg-gradient-to-br from-amber-200 via-amber-100 to-amber-50",
              )}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-950/70">Recommended primary stream</p>
              <p className="mt-1 font-heading text-base font-semibold">
                {hasAssessment ? dash(primaryStream?.title || student.stream) : "—"}
              </p>
            </div>
            <div
              className={cn(
                "rounded-xl border p-3.5 shadow-sm",
                hasAssessment && secondaryStream?.title
                  ? "border-sky-400 bg-gradient-to-br from-sky-200 via-sky-100 to-sky-50"
                  : "border-amber-400 bg-gradient-to-br from-amber-200 via-amber-100 to-amber-50",
              )}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-sky-950/70">Recommended secondary stream</p>
              <p className="mt-1 font-heading text-base font-semibold">
                {hasAssessment ? dash(secondaryStream?.title) : "—"}
              </p>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Subject mapping</p>
            <div className="mt-2 space-y-2">
              {hasAssessment && subjectMapping.length ? (
                subjectMapping.map((row) => (
                  <div key={`${row.group}-${row.subject}`}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">
                        {row.subject}
                        <span className="text-muted-foreground"> · {row.group}</span>
                      </span>
                      <span className="font-semibold">{row.score}%</span>
                    </div>
                    <Progress value={row.score} className="h-1.5" />
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">—</p>
              )}
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title={outcomes.macro ? `Macro level profiling · ${outcomes.macro.shortLabel}` : "Macro level profiling"}
        description={outcomes.macro?.label || "—"}
        className={cn(!outcomes.macro ? "border-amber-300/80 bg-gradient-to-br from-amber-50/80 via-card to-card" : "")}
      >
        <p className="text-sm text-muted-foreground">{dash(outcomes.macro?.blurb)}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div
            className={cn(
              "rounded-xl border p-3.5 shadow-sm",
              outcomes.vocationalTracks.length
                ? "border-teal-400 bg-gradient-to-br from-teal-200 via-teal-100 to-teal-50"
                : "border-amber-400 bg-gradient-to-br from-amber-200 via-amber-100 to-amber-50",
            )}
          >
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-teal-950">
              <Wrench className="h-3.5 w-3.5" /> Suggested vocational courses
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-foreground">
              {(outcomes.vocationalTracks.slice(0, 5).length ? outcomes.vocationalTracks.slice(0, 5) : ["—"]).map((item) => (
                <li key={item} className="leading-snug">
                  {item === "—" ? "—" : `· ${item}`}
                </li>
              ))}
            </ul>
          </div>
          <div
            className={cn(
              "rounded-xl border p-3.5 shadow-sm",
              outcomes.softSkills.length
                ? "border-violet-400 bg-gradient-to-br from-violet-200 via-violet-100 to-violet-50"
                : "border-amber-400 bg-gradient-to-br from-amber-200 via-amber-100 to-amber-50",
            )}
          >
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-violet-950">
              <Briefcase className="h-3.5 w-3.5" /> Suggested soft skills
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-foreground">
              {(outcomes.softSkills.slice(0, 6).length ? outcomes.softSkills.slice(0, 6) : ["—"]).map((item) => (
                <li key={item} className="leading-snug">
                  {item === "—" ? "—" : `· ${item}`}
                </li>
              ))}
            </ul>
          </div>
          <div
            className={cn(
              "rounded-xl border p-3.5 shadow-sm",
              digitalLiteracy.length
                ? "border-sky-400 bg-gradient-to-br from-sky-200 via-sky-100 to-sky-50"
                : "border-amber-400 bg-gradient-to-br from-amber-200 via-amber-100 to-amber-50",
            )}
          >
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-950">
              <MonitorSmartphone className="h-3.5 w-3.5" /> Suggested digital literacy
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-foreground">
              {(digitalLiteracy.slice(0, 5).length ? digitalLiteracy.slice(0, 5) : ["—"]).map((item) => (
                <li key={item} className="leading-snug">
                  {item === "—" ? "—" : `· ${item}`}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SectionCard>

      <div className="avenues-grid-2">
        <SectionCard
          title="Upcoming group counselling"
          description="Profile-based on-ground / group sessions"
          className={cn(!upcomingGroups[0] ? "border-amber-300/80 bg-gradient-to-br from-amber-50/80 via-card to-card" : "")}
          action={
            <Link to="/student/counselling" className="text-xs font-medium text-primary hover:underline">
              All sessions →
            </Link>
          }
        >
          {upcomingGroups[0] ? (
            <div className="rounded-xl border border-violet-400 bg-gradient-to-br from-violet-200 via-violet-100 to-violet-50 p-3.5 text-xs shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-violet-950">
                  <Users className="h-3.5 w-3.5 text-violet-700" />
                  {dash(upcomingGroups[0].name)}
                </span>
                <StatusPill value={upcomingGroups[0].status} />
              </div>
              <p className="mt-1.5 text-violet-950/70">
                {dash(upcomingGroups[0].scheduled_date)}
                {upcomingGroups[0].venue ? ` · ${upcomingGroups[0].venue}` : ""}
              </p>
              <p className="mt-1 text-violet-950/70">{dash(upcomingGroups[0].objective)}</p>
            </div>
          ) : (
            <p className="py-2 text-sm text-muted-foreground">—</p>
          )}
        </SectionCard>

        <SectionCard
          title="Upcoming 1-to-1 session"
          description={assignedCounsellor ? `With ${assignedCounsellor.name}` : "—"}
          className={cn(!upcomingSessions[0] ? "border-amber-300/80 bg-gradient-to-br from-amber-50/80 via-card to-card" : "")}
          action={
            <Link to="/student/counselling" className="text-xs font-medium text-primary hover:underline">
              Book / manage →
            </Link>
          }
        >
          {upcomingSessions[0] ? (
            <div className="rounded-xl border border-sky-400 bg-gradient-to-br from-sky-200 via-sky-100 to-sky-50 p-3.5 text-xs shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-sky-950">
                  {formatDate(upcomingSessions[0].scheduled_for, "d MMM yyyy, HH:mm")}
                </span>
                <StatusPill value={upcomingSessions[0].status} />
              </div>
              <p className="mt-1.5 text-sky-950/70">{dash(upcomingSessions[0].focus)}</p>
              <p className="mt-1 text-sky-950/70">
                Mode: {upcomingSessions[0].mode === "video" || upcomingSessions[0].mode === "online" ? "Online" : "In person"}
              </p>
            </div>
          ) : (
            <p className="py-2 text-sm text-muted-foreground">—</p>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Explore your workspace" description="Libraries and tools for deeper planning">
        <div className="avenues-grid-nav">
          {QUICK_LINKS.map((item, index) => (
            <InsetNavCard
              key={item.to}
              to={item.to}
              title={item.title}
              description={item.desc}
              icon={item.icon}
              index={index}
            />
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
