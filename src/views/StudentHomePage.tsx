"use client";

import { useMemo, useState } from "react";
import { CalendarClock, ClipboardCheck, Compass, Target } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { useWorkspaceSearch } from "@/lib/workspaceSearch";
import {
  buildDemoCareerReport,
  clusterOptionsForFilters,
  emptyCareerFilters,
  type CareerFilterState,
} from "@/lib/careerReport";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { Loading } from "@/components/common/Loading";
import { EmptyState } from "@/components/common/EmptyState";
import { CareerReportFilters } from "@/components/common/CareerReportFilters";
import { StudentProfileForm } from "@/components/student/StudentProfileForm";
import { SessionTimeline } from "@/components/student/SessionTimeline";
import { AssessmentProfile, ASSESSMENT_TYPE_LABELS } from "@/components/student/AssessmentProfile";
import { PathwayCard } from "@/components/student/PathwayCard";
import { StreamRecommendationList } from "@/components/student/StreamRecommendationList";
import { ClusterScoreList } from "@/components/student/ClusterScoreList";
import { SubjectAffinityPanel } from "@/components/student/SubjectAffinityPanel";
import { formatDate } from "@/lib/format";

const BANDS = { emerging: "Emerging", proficient: "Proficient", advanced: "Advanced" };

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function StudentHomePage() {
  const { user } = useAuth();
  const { query } = useWorkspaceSearch();
  const [showAllPathways, setShowAllPathways] = useState(false);
  const [filters, setFilters] = useState<CareerFilterState>({ ...emptyCareerFilters });
  const email = (user?.email as string) || "";

  const students = useCollection(
    () => (email ? base44.entities.Student.filter({ email }) : []),
    [email],
  );
  const assessments = useCollection(
    () =>
      email
        ? base44.entities.Assessment.filter({ student_email: email }, { sort: "-taken_date", limit: 24 })
        : [],
    [email],
  );
  const sessions = useCollection(
    () =>
      email
        ? base44.entities.Session.filter({ student_email: email }, { sort: "scheduled_for", limit: 24 })
        : [],
    [email],
  );

  const student = students.items[0] as Record<string, any> | undefined;
  const report = student?.career_report || buildDemoCareerReport(0);
  const latest = assessments.items[0] as Record<string, any> | undefined;

  const filteredClusters = useMemo(() => {
    let rows = report.clusterScores || [];
    if (filters.cluster) rows = rows.filter((row) => row.key === filters.cluster);
    if (filters.stream || (filters.gradeBand === "class_9_10" && filters.focus910 !== "all")) {
      const allowed = new Set(clusterOptionsForFilters(filters).map((c) => c.key));
      rows = rows.filter((row) => allowed.has(row.key));
    }
    return rows;
  }, [filters, report.clusterScores]);

  const pathways = useMemo(() => {
    const list = report.pathways || [];
    if (!filters.cluster) return list;
    return list.filter((pathway) => pathway.clusterKey === filters.cluster);
  }, [filters.cluster, report.pathways]);

  const term = query.trim().toLowerCase();
  const searching = term.length > 0;
  const hit = (...fields: Array<string | undefined>) =>
    fields.filter(Boolean).join(" ").toLowerCase().includes(term);

  const upcoming = sessions.items.filter((session: any) => session.status === "scheduled");
  const ordered = [...upcoming, ...sessions.items.filter((session: any) => session.status !== "scheduled")];
  const visibleSessions = searching
    ? ordered.filter((session: any) => hit(session.counsellor_name, session.focus, session.mode, session.status))
    : ordered;

  const listedPathways = searching
    ? pathways.filter((pathway) =>
        hit(pathway.title, pathway.summary, pathway.stream, pathway.subjects, pathway.entrance_exams),
      )
    : pathways;
  const visiblePathways = showAllPathways || searching ? listedPathways : listedPathways.slice(0, 3);

  const firstName = String(student?.full_name || user?.full_name || "there").split(" ")[0];
  const subtitle = [student?.grade, student?.school, student?.district].filter(Boolean).join(" · ");

  if (students.loading) return <Loading label="Loading your record…" />;

  return (
    <div id="dashboard" className="scroll-mt-24 space-y-6">
      <div>
        <p className="text-[11px] text-muted-foreground">
          Avenues <span className="mx-1.5 text-border">/</span> Student workspace{" "}
          <span className="mx-1.5 text-border">/</span> <span className="text-foreground">Dashboard</span>
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-[26px] font-semibold tracking-tight">Student dashboard</h1>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
              {student
                ? `Hello ${firstName}${subtitle ? ` · ${subtitle}` : ""}`
                : "One shared record for your assessments, counselling and pathway planning."}
            </p>
          </div>
          {student && (
            <Button className="rounded-xl" onClick={() => scrollToSection("sessions")}>
              View my sessions
            </Button>
          )}
        </div>
      </div>

      {!student ? (
        <StudentProfileForm user={user} onCreated={students.refresh} />
      ) : (
        <>
          <CareerReportFilters value={filters} onChange={setFilters} />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Top cluster fit"
              value={filteredClusters[0]?.score ?? "—"}
              hint={filteredClusters[0]?.label || "From your career report"}
              icon={Target}
            />
            <StatCard
              label="Upcoming sessions"
              value={upcoming.length}
              hint={
                upcoming[0]
                  ? `Next: ${formatDate((upcoming[0] as any).scheduled_for, "d MMM, HH:mm")}`
                  : "Nothing booked yet"
              }
              icon={CalendarClock}
            />
            <StatCard
              label="Assessments"
              value={assessments.items.length}
              hint={
                latest
                  ? `${BANDS[latest.band as keyof typeof BANDS] || "Latest result"} · ${ASSESSMENT_TYPE_LABELS[latest.type] || latest.type}`
                  : "Results on your record"
              }
              icon={ClipboardCheck}
            />
            <StatCard
              label="Pathways matched"
              value={listedPathways.length}
              hint={`Aligned to ${student.stream || "your stream"}`}
              icon={Compass}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard
              title="Stream recommendation"
              description="Primary and backup streams from your career report (Class 11–12)."
            >
              <StreamRecommendationList items={report.streamRecommendations} />
            </SectionCard>
            <SectionCard
              title="Profile clusters"
              description="All 21 clusters from your report. Top five are highlighted. Stream filters may show fewer."
            >
              <ClusterScoreList items={filteredClusters} />
            </SectionCard>
          </div>

          <SectionCard
            title="Subject affinities"
            description="Science, Commerce, Humanities and Applied & Electives from your report."
          >
            <SubjectAffinityPanel items={report.subjectScores} />
          </SectionCard>

          <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
            <div id="sessions" className="scroll-mt-24">
              <SessionTimeline items={visibleSessions} loading={sessions.loading} searching={searching} />
            </div>
            <div id="assessments" className="scroll-mt-24">
              <AssessmentProfile items={assessments.items} />
            </div>
          </div>

          {listedPathways.length > 3 && !searching && (
            <div>
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={() => {
                  setShowAllPathways((value) => !value);
                  scrollToSection("pathways");
                }}
              >
                {showAllPathways ? "Show fewer pathways" : `View all ${listedPathways.length} pathways`}
              </Button>
            </div>
          )}

          <div id="pathways" className="scroll-mt-24">
            <SectionCard
              title="Plan & pathway"
              description="These pathways come from your assessment results (top profile clusters). The same list is shared with your counsellor."
              bodyClassName="grid gap-3 px-5 py-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {visiblePathways.length === 0 ? (
                <div className="sm:col-span-2 lg:col-span-3">
                  <EmptyState
                    title={searching || filters.cluster ? "No pathways match your filters" : "No pathways yet"}
                    description={
                      searching || filters.cluster
                        ? "Try another cluster or clear filters."
                        : "Your counsellor will open pathway planning after assessment review."
                    }
                  />
                </div>
              ) : (
                visiblePathways.map((pathway) => <PathwayCard key={pathway.id} pathway={pathway} />)
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}

export default StudentHomePage;
