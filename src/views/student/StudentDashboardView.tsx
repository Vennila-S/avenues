"use client";

import { useEffect, useState } from "react";
import { Link } from "@/lib/router";
import {
  ArrowRight,
  Banknote,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileText,
  KeyRound,
  Landmark,
  ListChecks,
  ShieldCheck,
  Sparkles,
  UserRound,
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

const QUICK_LINKS = [
  { to: "/student/profile", title: "My profile & verification", desc: "Personal details & Registration Base status", icon: UserRound },
  { to: "/student/assessments", title: "Take assessment & code", desc: "Enter assigned code for 106-question test", icon: Sparkles },
  { to: "/student/reports", title: "Assessment & session reports", desc: "Psychometric profile, history & PDFs", icon: FileText },
  { to: "/student/counselling", title: "Counselling & action plans", desc: "Sessions, recommendations & follow-ups", icon: CalendarClock },
  { to: "/student/careers", title: "Virtual career library", desc: "Careers, courses & career history", icon: Compass },
  { to: "/student/simulation", title: "Career simulation", desc: "Scenario-based 'what-if' pathway explorer", icon: Sparkles },
  { to: "/student/colleges", title: "College library", desc: "Meghalaya & national institutions", icon: Landmark },
  { to: "/student/exams", title: "Entrance exams", desc: "CUET, NEET, JEE, NERIST & timelines", icon: ListChecks },
  { to: "/student/scholarships", title: "Scholarships", desc: "ST Post-Matric, Ishan Uday & merit aid", icon: Banknote },
  { to: "/student/resources", title: "Skills & resources", desc: "NSQF vocational courses & study guides", icon: BookOpen },
];

export default function StudentDashboardView() {
  const { student, assessments, retakeRequests, sessions, groups, guidance, followUps, assignedCounsellor } = useStudent();
  const [liveCareers, setLiveCareers] = useState<ReturnType<typeof getLiveCareers>>([]);
  useEffect(() => {
    setLiveCareers(getLiveCareers());
  }, []);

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

  const latest = assessments[0];
  const upcomingSessions = sessions.filter((s) => s.status === "scheduled" || s.status === "requested");
  const upcomingGroups = groups.filter((g) => g.status === "scheduled" || g.status === "planned");
  const pendingRetake = retakeRequests.find((r) => r.status === "pending_approval");
  const activeGuidance = guidance[0];
  const pendingMilestones = (activeGuidance?.action_steps || []).filter((s: any) => !s.done).length;
  const openFollowUps = followUps.filter((f) => f.status !== "closed");

  const verified = student.registration_status === "verified";
  const hasAssessment = verified && Boolean(latest);
  const codeStatus = student.code_status || (hasAssessment ? "expired" : verified ? "available" : "not_issued");
  const canStartWithCode = verified && (codeStatus === "available" || codeStatus === "in_use");

  const matchedCareers = hasAssessment
    ? liveCareers.filter(
        (c) => c.riasec === latest.interest_primary || c.riasec === latest.interest_secondary,
      )
    : [];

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
            ) : (
              <Button asChild variant="outline" className="w-full rounded-xl sm:w-auto">
                <Link to="/student/assessments">
                  <Sparkles className="mr-1.5 h-4 w-4" />
                  {pendingRetake ? "Retake pending approval" : "Assessments & retake"}
                </Link>
              </Button>
            )}
            {assignedCounsellor ? (
              <Button asChild className="w-full rounded-xl sm:w-auto">
                <Link to="/student/counselling">
                  <CalendarClock className="mr-1.5 h-4 w-4" />
                  Counselling hub
                </Link>
              </Button>
            ) : (
              <Button asChild variant="outline" className="w-full rounded-xl sm:w-auto">
                <Link to="/student/reports">
                  <FileText className="mr-1.5 h-4 w-4" />
                  View reports
                </Link>
              </Button>
            )}
          </>
        }
      />

      {/* Registration Base vs Programme Base Banner */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${verified ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-800"}`}>
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-sm font-semibold">Registration & verification status</h2>
                <Badge variant={verified ? "default" : "secondary"}>
                  {verified ? "Verified · Programme Base" : student.registration_status.replaceAll("_", " ")}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {verified
                  ? `Verified by M&E on ${student.verified_on || "record"}. Active in Programme Base.`
                  : student.registration_status === "returned"
                    ? `Returned by M&E for correction: ${student.verification_note || "Update your profile and resubmit."}`
                    : student.registration_status === "resubmitted"
                      ? "Corrections resubmitted to M&E. Awaiting re-verification."
                      : "Your record is in the Registration Base. An authorised M&E officer uploads your ID proof and completes verification."}
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/student/profile">
              View status details <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <div className="mt-4 border-t border-border/70 pt-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium">Overall student journey progress</span>
            <span className="text-muted-foreground">{completedSteps} of {journeySteps.length} milestones ({progressPct}%)</span>
          </div>
          <Progress value={progressPct} className="h-2" />
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {journeySteps.map((step, i) => (
              <div
                key={step.label}
                className={`rounded-lg border px-2.5 py-2 text-[11px] ${step.done ? "border-primary/30 bg-primary/5" : "border-border bg-background/60"}`}
              >
                <p className="flex items-start gap-1 font-medium">
                  {step.done ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> : <span className="shrink-0 text-muted-foreground">{i + 1}.</span>}
                  <span className="leading-snug">{step.label}</span>
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4 KPI Cards (NO Readiness Score) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Assessment code status"
          value={
            !verified
              ? "Not issued"
              : codeStatus === "available"
                ? "Available"
                : codeStatus === "in_use"
                  ? "In Use"
                  : "Expired"
          }
          hint={
            !verified
              ? "Issued on M&E verification"
              : student.test_code
                ? `Code: ${student.test_code}${pendingRetake ? " · Retake pending" : ""}`
                : "Request code via retake"
          }
          icon={KeyRound}
        />
        <StatCard
          label="Psychometric profile"
          value={hasAssessment ? `${latest.mbti_type || "INFJ"} · ${latest.interest_primary}` : "Pending"}
          hint={hasAssessment ? `${assessments.length} completed report(s)` : verified ? "Use test code to begin" : "Unlocks after M&E"}
          icon={ClipboardCheck}
        />
        <StatCard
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
          label="Pending milestones"
          value={pendingMilestones + openFollowUps.length}
          hint={`${matchedCareers.length} matched pathways · ${openFollowUps.length} follow-up(s)`}
          icon={Compass}
        />
      </div>

      {/* Summary Snapshots */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="Latest assessment & psychometric profile"
          description={latest ? `Attempt #${latest.attempt_number || 1} · Completed ${formatDate(latest.completed_on || latest.taken_date, "d MMM yyyy")}` : "Complete your assessment using your issued test code"}
          action={
            <Link to="/student/reports" className="text-xs font-medium text-primary hover:underline">
              Reports &amp; history ({assessments.length}) →
            </Link>
          }
        >
          {latest ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{latest.mbti_type || "INFJ"}</Badge>
                <Badge variant="outline">Primary: {latest.interest_primary}</Badge>
                <Badge variant="outline">Learning: {latest.learning_style || "Visual"}</Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{latest.summary}</p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs sm:grid-cols-4">
                {[
                  ["Verbal", latest.verbal],
                  ["Numerical", latest.numerical],
                  ["Spatial", latest.spatial],
                  ["Reasoning", latest.reasoning],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-lg bg-secondary/50 p-2.5">
                    <p className="text-[10px] text-muted-foreground">{label}</p>
                    <p className="mt-0.5 font-heading text-sm font-semibold">{val ?? "—"}%</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-4 text-center">
              <p className="text-sm text-muted-foreground">
                {verified
                  ? `Your assessment test code (${student.test_code}) is ready. Enter it on the Assessments page to start.`
                  : "Assessments unlock once M&E uploads your ID proof and verifies you into the Programme Base."}
              </p>
              <Button asChild size="sm" variant={verified ? "default" : "outline"} className="mt-3">
                <Link to={verified ? "/student/assessments" : "/student/profile"}>
                  {verified ? "Enter test code & start" : "Check verification status"}
                </Link>
              </Button>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Counsellor, sessions & follow-up reminders"
          description={assignedCounsellor ? `Assigned coach: ${assignedCounsellor.name}` : "Counsellor assigned after assessment & psychometric profiling"}
          action={
            <Link to="/student/counselling" className="text-xs font-medium text-primary hover:underline">
              Counselling hub →
            </Link>
          }
        >
          <div className="space-y-3">
            {!assignedCounsellor ? (
              <p className="py-3 text-xs text-muted-foreground">
                {!verified
                  ? "Complete M&E verification and your psychometric assessment first. Your coach is assigned after profiling."
                  : !hasAssessment
                    ? "Complete your psychometric assessment so Counsellors can profile and group you before coach assignment."
                    : "Your psychometric profile is generated! Your career coach will appear here once assigned via profiling & cohort grouping."}
              </p>
            ) : upcomingSessions[0] || upcomingGroups[0] ? (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    {upcomingSessions[0]
                      ? `1-on-1 · ${formatDate(upcomingSessions[0].scheduled_for, "d MMM yyyy, HH:mm")}`
                      : `Group · ${upcomingGroups[0].scheduled_date} (${upcomingGroups[0].name})`}
                  </span>
                  <StatusPill value={upcomingSessions[0]?.status || upcomingGroups[0]?.status} />
                </div>
                <p className="mt-1 text-muted-foreground">{upcomingSessions[0]?.focus || upcomingGroups[0]?.objective}</p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No upcoming counselling session scheduled right now.</p>
            )}

            {assignedCounsellor && openFollowUps.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Follow-up reminders ({openFollowUps.length})
                </p>
                {openFollowUps.slice(0, 2).map((fu) => (
                  <div key={fu.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs">
                    <span className="truncate">{fu.objective}</span>
                    <StatusPill value={fu.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      {/* Dedicated Workspace Directory */}
      <SectionCard
        title="Explore your workspace"
        description="Every tool in your sidebar opens a dedicated page for your career planning."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3.5 transition-colors hover:border-primary/50 hover:bg-card"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold group-hover:text-primary">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{item.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
