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
import { StatusPill } from "@/components/common/StatusPill";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDate } from "@/lib/format";
import { getLiveCareers } from "@/lib/studentLiveCatalog";
import { resolveStudentCareerReport } from "@/lib/careerReport";
import { digitalLiteracyFromMacro } from "@/lib/reportLanguages";
import { macroOutcomesOf } from "@/lib/macroProfiling";

const QUICK_LINKS = [
  { to: "/student/profile", title: "My profile & verification", desc: "Personal details & Registration Base status", icon: UserRound },
  { to: "/student/assessments", title: "Take assessment & code", desc: "Enter assigned code for 106-question test", icon: Sparkles },
  { to: "/student/reports", title: "Assessment & session reports", desc: "Full results history & PDFs", icon: FileText },
  { to: "/student/counselling", title: "Counselling & action plans", desc: "Sessions, recommendations & follow-ups", icon: CalendarClock },
  { to: "/student/careers", title: "Virtual career library", desc: "Careers, courses & career history", icon: Compass },
  { to: "/student/simulation", title: "Career simulation", desc: "Scenario-based pathway explorer", icon: Sparkles },
  { to: "/student/colleges", title: "College library", desc: "Meghalaya & national institutions", icon: Landmark },
  { to: "/student/exams", title: "Entrance exams", desc: "CUET, NEET, JEE, NERIST & timelines", icon: ListChecks },
  { to: "/student/scholarships", title: "Scholarships", desc: "ST Post-Matric, Ishan Uday & merit aid", icon: Banknote },
  { to: "/student/resources", title: "Skills & resources", desc: "NSQF vocational courses & study guides", icon: BookOpen },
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
  const { student, assessments, retakeRequests, sessions, groups, guidance, followUps, assignedCounsellor } = useStudent();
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
  const pendingMilestones = (activeGuidance?.action_steps || []).filter((s: any) => !s.done).length;
  const openFollowUps = followUps.filter((f) => f.status !== "closed");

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

  const journeySteps = [
    { label: "Self-registration submitted", done: true, detail: "In Registration Base" },
    {
      label: "M&E ID verification",
      done: verified,
      detail: verified ? "In Programme Base" : student.registration_status === "returned" ? "Returned for fix" : "Awaiting M&E review",
    },
    {
      label: "Assessment & test code",
      done: hasAssessment,
      detail: hasAssessment ? `${latest.mbti_type || "Completed"} · Attempt #${latest.attempt_number || 1}` : canStartWithCode ? `Code ${student.test_code}` : "Unlocks after M&E",
    },
    {
      label: "Profiling & coach assignment",
      done: Boolean(assignedCounsellor),
      detail: assignedCounsellor ? assignedCounsellor.name : hasAssessment ? "Awaiting assignment" : "Unlocks after test",
    },
    {
      label: "Counselling & action plan",
      done: Boolean(activeGuidance) || sessions.some((s) => s.status === "completed") || groups.some((g) => g.status === "completed"),
      detail: activeGuidance ? `${pendingMilestones} milestone(s) pending` : assignedCounsellor ? "Schedule with coach" : "Unlocks after assignment",
    },
  ];
  const completedSteps = journeySteps.filter((s) => s.done).length;
  const progressPct = Math.round((completedSteps / journeySteps.length) * 100);

  const resultTiles = hasAssessment
    ? [
        {
          key: "personality",
          title: "Personality",
          value: latest.mbti_type || dims?.personality?.type || "—",
          detail: dims?.personality?.typeLabel || "16 Personas / MBTI",
          icon: Brain,
        },
        {
          key: "interest",
          title: "Interest",
          value: latest.interest_primary || dims?.interest?.[0]?.label || "—",
          detail: `2nd: ${latest.interest_secondary || dims?.interest?.[1]?.label || "—"}`,
          icon: Heart,
        },
        {
          key: "motivation",
          title: "Motivation",
          value: latest.motivation_top || dims?.motivation?.[0]?.label || "—",
          detail: dims?.motivation?.[1] ? `Also: ${dims.motivation[1].label}` : "Core drivers",
          icon: Target,
        },
        {
          key: "learning",
          title: "Learning Style",
          value: latest.learning_style || dims?.learning?.[0]?.label || "—",
          detail: dims?.learning?.[0]?.description || "VARK modality",
          icon: BookOpen,
        },
        {
          key: "aptitude",
          title: "Aptitude",
          value: String(latest.aptitude_top || dims?.aptitude?.[0]?.label || "—"),
          detail: `Verbal ${latest.verbal ?? "—"}% · Numerical ${latest.numerical ?? "—"}%`,
          icon: Lightbulb,
        },
      ]
    : [];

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
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {journeySteps.map((step, i) => (
              <div
                key={step.label}
                className={`rounded-xl border px-2.5 py-2 text-[11px] ${step.done ? "border-emerald-200 bg-emerald-50/80" : "border-border bg-background/70"}`}
              >
                <p className="flex items-start gap-1 font-medium">
                  {step.done ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <span className="shrink-0 text-muted-foreground">{i + 1}.</span>
                  )}
                  <span className="leading-snug">{step.label}</span>
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          tone={hasAssessment ? "emerald" : canStartWithCode ? "amber" : "default"}
          label="Assessment status"
          value={assessmentLabel}
          hint={
            !verified
              ? "Issued on M&E verification"
              : hasAssessment
                ? `Report ready · ${student.test_code || "code completed"}`
                : student.test_code
                  ? `Code: ${student.test_code}${pendingRetake ? " · Retake pending" : ""}`
                  : "Request code via retake"
          }
          icon={KeyRound}
        />
        <StatCard
          tone={assignedCounsellor ? "sky" : "default"}
          label="Counselling & coach"
          value={assignedCounsellor ? `${upcomingSessions.length + upcomingGroups.length} upcoming` : "Not assigned"}
          hint={
            assignedCounsellor
              ? `Coach: ${assignedCounsellor.name}`
              : hasAssessment
                ? "Assigned after group profiling"
                : "Unlocks after assessment"
          }
          icon={CalendarClock}
        />
        <StatCard
          tone={pendingMilestones + openFollowUps.length > 0 ? "amber" : "emerald"}
          label="Pending milestones"
          value={pendingMilestones + openFollowUps.length}
          hint={`${topCareers.length} career matches · ${openFollowUps.length} follow-up(s)`}
          icon={Compass}
        />
      </div>

      {hasAssessment ? (
        <>
          <SectionCard
            title="Student result"
            description="Personality, Interest, Motivation, Learning Style & Aptitude from your assessment"
            action={
              <Link to="/student/reports" className="text-xs font-medium text-primary hover:underline">
                Open full report →
              </Link>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {resultTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <div key={tile.key} className="rounded-2xl border border-border bg-background/80 p-3.5 transition-shadow hover:shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" />
                      </span>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{tile.title}</p>
                    </div>
                    <p className="mt-2.5 font-heading text-lg font-semibold leading-tight capitalize">{tile.value}</p>
                    <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{tile.detail}</p>
                  </div>
                );
              })}
            </div>
          </SectionCard>

          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard title="Top 5 suggested suitable careers" description="Ranked from your psychometric & cluster scores">
              <div className="space-y-2">
                {topCareers.map((career, idx) => (
                  <div key={career.id} className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{career.title}</p>
                      <p className="text-[11px] text-muted-foreground">Suitability {career.score}%</p>
                    </div>
                    <Badge variant="outline">{CAREER_STATUS_LABEL[career.status] || "Explored"}</Badge>
                  </div>
                ))}
                {!topCareers.length && <p className="text-sm text-muted-foreground">No career matches yet.</p>}
              </div>
            </SectionCard>

            <SectionCard title="Streams & subject mapping" description="Primary / secondary stream with strongest subjects">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">Recommended primary stream</p>
                  <p className="mt-1 font-heading text-base font-semibold">{primaryStream?.title || student.stream || "—"}</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-900">Recommended secondary stream</p>
                  <p className="mt-1 font-heading text-base font-semibold">{secondaryStream?.title || "—"}</p>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Subject mapping</p>
                <div className="mt-2 space-y-2">
                  {subjectMapping.length ? (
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
                    <p className="text-sm text-muted-foreground">Subject strengths appear after assessment scoring.</p>
                  )}
                </div>
              </div>
            </SectionCard>
          </div>

          {outcomes.macro && (
            <SectionCard
              title={`Macro level profiling · ${outcomes.macro.shortLabel}`}
              description={outcomes.macro.label}
            >
              <p className="text-sm text-muted-foreground">{outcomes.macro.blurb}</p>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Wrench className="h-3.5 w-3.5" /> Suggested vocational courses
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {outcomes.vocationalTracks.slice(0, 5).map((item) => (
                      <li key={item} className="leading-snug">
                        · {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Briefcase className="h-3.5 w-3.5" /> Suggested soft skills
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {outcomes.softSkills.slice(0, 6).map((item) => (
                      <li key={item} className="leading-snug">
                        · {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <MonitorSmartphone className="h-3.5 w-3.5" /> Suggested digital literacy
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {digitalLiteracy.slice(0, 5).map((item) => (
                      <li key={item} className="leading-snug">
                        · {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </SectionCard>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard
              title="Upcoming group counselling"
              description="Post career assessment — profile-based on-ground / group sessions"
              action={
                <Link to="/student/counselling" className="text-xs font-medium text-primary hover:underline">
                  All sessions →
                </Link>
              }
            >
              {upcomingGroups[0] ? (
                <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Users className="h-3.5 w-3.5 text-sky-700" />
                      {upcomingGroups[0].name}
                    </span>
                    <StatusPill value={upcomingGroups[0].status} />
                  </div>
                  <p className="mt-1.5 text-muted-foreground">
                    {upcomingGroups[0].scheduled_date}
                    {upcomingGroups[0].venue ? ` · ${upcomingGroups[0].venue}` : ""}
                  </p>
                  <p className="mt-1 text-muted-foreground">{upcomingGroups[0].objective}</p>
                </div>
              ) : (
                <p className="py-2 text-sm text-muted-foreground">
                  No group session scheduled yet. After assessment, your career coach forms groups by profile, district and institution.
                </p>
              )}
            </SectionCard>

            <SectionCard
              title="Upcoming 1-to-1 session"
              description={assignedCounsellor ? `With ${assignedCounsellor.name}` : "Assigned career coach required"}
              action={
                <Link to="/student/counselling" className="text-xs font-medium text-primary hover:underline">
                  Book / manage →
                </Link>
              }
            >
              {upcomingSessions[0] ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {formatDate(upcomingSessions[0].scheduled_for, "d MMM yyyy, HH:mm")}
                    </span>
                    <StatusPill value={upcomingSessions[0].status} />
                  </div>
                  <p className="mt-1.5 text-muted-foreground">{upcomingSessions[0].focus}</p>
                  <p className="mt-1 text-muted-foreground">
                    Mode: {upcomingSessions[0].mode === "video" || upcomingSessions[0].mode === "online" ? "Online" : "In person"}
                  </p>
                </div>
              ) : (
                <p className="py-2 text-sm text-muted-foreground">
                  {assignedCounsellor
                    ? "No 1-on-1 session scheduled. Request one from the counselling hub."
                    : "Your career coach appears here once assigned after profiling."}
                </p>
              )}
            </SectionCard>
          </div>
        </>
      ) : (
        <SectionCard title="Assessment results unlock next" description="Complete your 106-question assessment to see careers, streams, macro profile and skills">
          <div className="flex flex-col items-start gap-3 py-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {verified
                ? `Your test code (${student.test_code || "pending"}) is ready. Personality, Top 5 careers, streams and macro profiling appear on this dashboard after you submit.`
                : "M&E verification into the Programme Base is required before assessments and counselling."}
            </p>
            <Button asChild size="sm">
              <Link to={verified ? "/student/assessments" : "/student/profile"}>
                {verified ? "Enter test code & start" : "Check verification"}
              </Link>
            </Button>
          </div>
        </SectionCard>
      )}

      <SectionCard title="Explore your workspace" description="Libraries and tools for deeper planning">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-start gap-2.5 rounded-xl border border-border/80 bg-background/50 p-3 transition-colors hover:border-primary/40 hover:bg-card"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold group-hover:text-primary">{item.title}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">{item.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
