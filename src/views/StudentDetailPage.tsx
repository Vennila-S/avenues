"use client";

import { useParams } from "next/navigation";
import { Link } from "@/lib/router";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { EmptyState } from "@/components/common/EmptyState";
import { SectionCard } from "@/components/common/SectionCard";
import { StatusPill } from "@/components/common/StatusPill";
import { AssessmentDialog } from "@/components/students/AssessmentDialog";
import { SessionDialog } from "@/components/counsellor/SessionDialog";
import { formatDate, formatDateTime } from "@/lib/format";

const TYPE_LABELS = { aptitude: "Aptitude", interest: "Interest", personality: "Personality", learning: "Learning style" };

function StudentDetailPage() {
  const {  studentId  } = useParams();

  const student = useCollection(
    () => base44.entities.Student.get(studentId).then((record) => [record]),
    [studentId],
  );
  const assessments = useCollection(
    () => base44.entities.Assessment.filter({ student_id: studentId }, { sort: "-taken_date", limit: 50 }),
    [studentId],
  );
  const sessions = useCollection(
    () => base44.entities.Session.filter({ student_id: studentId }, { sort: "-scheduled_for", limit: 50 }),
    [studentId],
  );

  const record = student.items[0];

  if (student.loading) return <Loading label="Opening the student record…" />;
  if (!record) {
    return (
      <EmptyState
        title="Record not available"
        description="This student record is not part of your access."
        action={
          <Link to="/counsellor" className="text-[13px] font-medium text-primary hover:underline">
            Back to caseload
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <Link
        to="/counsellor"
        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to caseload
      </Link>

      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-primary">Shared student record</p>
            <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
              {record.full_name}
            </h1>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              {[record.grade, record.school, record.district].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusPill value={record.status} />
            <AssessmentDialog student={record} onSaved={assessments.refresh} />
            <SessionDialog fixedStudent={record} onSaved={sessions.refresh} triggerLabel="Book session" />
          </div>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-border/70 pt-5 sm:grid-cols-4">
          {[
            { label: "Stream", value: record.stream || "—" },
            { label: "Counsellor", value: record.counsellor_email || "Unassigned" },
            { label: "Phone", value: record.phone || "—" },
            { label: "Goal", value: record.goals || "—" },
          ].map((item) => (
            <div key={item.label}>
              <dt className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{item.label}</dt>
              <dd className="mt-1 text-[12.5px] leading-snug">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Assessments" description="Psychometric history" bodyClassName="px-0 py-0">
          {assessments.items.length === 0 ? (
            <div className="px-5 py-5">
              <EmptyState title="No assessments" description="Record the first assessment to start the picture." />
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {assessments.items.map((assessment) => (
                <li key={assessment.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[13px] font-medium">
                      {TYPE_LABELS[assessment.type] || assessment.type}
                      <span className="ml-2 text-[11px] font-normal text-muted-foreground">
                        {formatDate(assessment.taken_date, "d MMM yyyy")}
                      </span>
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-[13px] font-semibold tabular-nums">
                        {assessment.score ?? "—"}
                      </span>
                      <StatusPill value={assessment.band} />
                    </div>
                  </div>
                  {assessment.summary && (
                    <p className="mt-1 text-[11.5px] leading-snug text-muted-foreground">{assessment.summary}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Counselling sessions" description="Booked and completed" bodyClassName="px-0 py-0">
          {sessions.items.length === 0 ? (
            <div className="px-5 py-5">
              <EmptyState title="No sessions" description="Book the first session from the button above." />
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {sessions.items.map((session) => (
                <li key={session.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[13px] font-medium">{formatDateTime(session.scheduled_for)}</p>
                    <StatusPill value={session.status} />
                  </div>
                  <p className="mt-1 text-[11.5px] text-muted-foreground">
                    {session.counsellor_name || "Counsellor"} · {session.focus || "Counselling session"}
                  </p>
                  {session.notes && (
                    <p className="mt-2 rounded-lg bg-secondary/70 p-2.5 text-[11.5px] leading-relaxed text-secondary-foreground">
                      {session.notes}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

export default StudentDetailPage;
