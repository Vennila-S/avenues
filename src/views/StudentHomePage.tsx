"use client";

import { useState } from "react";
import { CalendarClock, ClipboardCheck, Compass, Target } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { useWorkspaceSearch } from "@/lib/workspaceSearch";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/common/SectionCard";
import { StatCard } from "@/components/common/StatCard";
import { Loading } from "@/components/common/Loading";
import { EmptyState } from "@/components/common/EmptyState";
import { StudentProfileForm } from "@/components/student/StudentProfileForm";
import { SessionTimeline } from "@/components/student/SessionTimeline";
import { AssessmentProfile, ASSESSMENT_TYPE_LABELS } from "@/components/student/AssessmentProfile";
import { PathwayCard } from "@/components/student/PathwayCard";
import { formatDate } from "@/lib/format";

const BANDS = { emerging: "Emerging", proficient: "Proficient", advanced: "Advanced" };

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function StudentHomePage() {
  const { user } = useAuth();
  const { query } = useWorkspaceSearch();
  const [showAllPathways, setShowAllPathways] = useState(false);
  const email = user?.email || "";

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
  const pathways = useCollection(() => base44.entities.Pathway.list({ sort: "-created_date", limit: 60 }), []);

  const student = students.items[0];
  const latest = assessments.items[0];

  const term = query.trim().toLowerCase();
  const searching = term.length > 0;
  const hit = (...fields) => fields.filter(Boolean).join(" ").toLowerCase().includes(term);

  const upcoming = sessions.items.filter((session) => session.status === "scheduled");
  const ordered = [...upcoming, ...sessions.items.filter((session) => session.status !== "scheduled")];
  const visibleSessions = searching
    ? ordered.filter((session) => hit(session.counsellor_name, session.focus, session.mode, session.status))
    : ordered;

  const matched = pathways.items.filter(
    (pathway) =>
      !student?.stream || student.stream === "Undecided" || pathway.stream === student.stream,
  );
  const catalogue = matched.length ? matched : pathways.items;
  const listedPathways = searching
    ? catalogue.filter((pathway) => hit(pathway.title, pathway.summary, pathway.stream, pathway.subjects, pathway.entrance_exams))
    : catalogue;
  const visiblePathways = showAllPathways || searching ? listedPathways : listedPathways.slice(0, 3);

  const firstName = (student?.full_name || user?.full_name || "there").split(" ")[0];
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Readiness score"
              value={latest?.score ?? "—"}
              hint={
                latest
                  ? `${BANDS[latest.band] || "Latest result"} · ${ASSESSMENT_TYPE_LABELS[latest.type] || latest.type}`
                  : "No results recorded yet"
              }
              icon={Target}
            />
            <StatCard
              label="Upcoming sessions"
              value={upcoming.length}
              hint={
                upcoming[0]
                  ? `Next: ${formatDate(upcoming[0].scheduled_for, "d MMM, HH:mm")}`
                  : "Nothing booked yet"
              }
              icon={CalendarClock}
            />
            <StatCard
              label="Assessments"
              value={assessments.items.length}
              hint="Results on your record"
              icon={ClipboardCheck}
            />
            <StatCard
              label="Pathways matched"
              value={catalogue.length}
              hint={`Aligned to ${student.stream || "your stream"}`}
              icon={Compass}
            />
          </div>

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
              title="Recommended pathways"
              description={`Chosen for a ${student.stream || "undecided"} student in ${student.district || "Meghalaya"}`}
              bodyClassName="grid gap-3 px-5 py-5 sm:grid-cols-2 lg:grid-cols-3"
            >
              {visiblePathways.length === 0 ? (
                <div className="sm:col-span-2 lg:col-span-3">
                  <EmptyState
                    title={searching ? "No pathways match your search" : "No pathways yet"}
                    description={
                      searching
                        ? "Try a stream, a subject or an entrance exam."
                        : "The careers catalogue is being set up."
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
