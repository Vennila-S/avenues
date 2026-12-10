"use client";

import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import {
  Banknote,
  BookOpen,
  Brain,
  Briefcase,
  CalendarClock,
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

      <div className="avenues-grid-3">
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
            tone="sky"
            title="Student result"
            description="Personality, Interest, Motivation, Learning Style & Aptitude from your assessment"
            action={
              <Link to="/student/reports" className="text-xs font-medium text-primary hover:underline">
                Open full report →
              </Link>
            }
          >
            <div className="avenues-grid-nav">
              {resultTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <div key={tile.key} className="avenues-inset-card p-3.5 transition-shadow hover:shadow-[var(--surface-shadow)]">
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
            <SectionCard tone="ember" title="Top 5 suggested suitable careers" description="Ranked from your psychometric & cluster scores">
              <div className="space-y-2">
                {topCareers.map((career, idx) => (
                  <div
                    key={career.id}
                    className="flex items-center gap-3 rounded-xl border border-orange-200/80 bg-gradient-to-r from-orange-50/80 via-card to-card px-3 py-2.5 shadow-[var(--surface-shadow-sm)]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-orange-300 bg-orange-100 text-xs font-bold text-orange-950">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{career.title}</p>
                      <p className="text-[11px] text-muted-foreground">Suitability {career.score}%</p>
                    </div>
                    <Badge className="border-orange-300 bg-orange-100 text-orange-950">
                      {CAREER_STATUS_LABEL[career.status] || "Explored"}
                    </Badge>
                  </div>
                ))}
                {!topCareers.length && <p className="text-sm text-muted-foreground">No career matches yet.</p>}
              </div>
            </SectionCard>

            <SectionCard tone="emerald" title="Streams & subject mapping" description="Primary / secondary stream with strongest subjects">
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
              tone="violet"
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
              tone="sky"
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
              tone="ember"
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
      ) : null}

      <SectionCard tone="amber" title="Explore your workspace" description="Libraries and tools for deeper planning">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {QUICK_LINKS.map((item, index) => (
            <InsetNavCard
              key={item.to}
              to={item.to}
              title={item.title}
              description={item.desc}
              icon={item.icon}
              index={index}
              size="lg"
            />
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
