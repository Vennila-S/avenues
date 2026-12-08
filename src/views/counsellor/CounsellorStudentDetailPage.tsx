"use client";

import { useParams } from "next/navigation";
import { useMemo } from "react";
import { Link } from "@/lib/router";
import { ArrowLeft, GraduationCap, MapPin, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { Loading } from "@/components/common/Loading";
import { Panel, Chip, Detail, EmptyRow } from "@/components/counsellor/ui";
import { ReflectionCard } from "@/components/counsellor/students/ReflectionCard";
import { AssessmentCard, MixedProfileCard } from "@/components/counsellor/students/AssessmentCard";
import { HistoryCard } from "@/components/counsellor/students/HistoryCard";
import { QuickActions } from "@/components/counsellor/students/QuickActions";
import { cohortLabel, fmtDate, journeyLabel, labelFor, toneFor } from "@/lib/counsellor";

function CounsellorStudentDetailPage() {
  const {  studentRef  } = useParams();
  const { user } = useAuth();

  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);
  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 200 }), []);
  const followupsQ = useCollection(() => base44.entities.FollowUp.list({ sort: "due_date", limit: 200 }), []);

  const student = useMemo(
    () => studentsQ.items.find((row) => row.student_ref === studentRef || row.id === studentRef),
    [studentsQ.items, studentRef],
  );

  const assessmentsQ = useCollection(
    () =>
      student?.email
        ? base44.entities.Assessment.filter({ student_email: student.email }, { sort: "-taken_date", limit: 20 })
        : Promise.resolve([]),
    [student?.email],
  );

  const related = useMemo(() => {
    const ref = student?.student_ref || studentRef;
    return {
      groups: groupsQ.items.filter((group) => (group.member_refs || []).includes(ref)),
      requests: requestsQ.items.filter((request) => request.student_ref === ref),
      guidance: guidanceQ.items.filter((record) => record.student_ref === ref),
      followups: followupsQ.items.filter((followup) => followup.student_ref === ref),
    };
  }, [student?.student_ref, studentRef, groupsQ.items, requestsQ.items, guidanceQ.items, followupsQ.items]);

  if (studentsQ.loading) return <Loading label="Loading student profile…" />;

  if (!student) {
    return (
      <EmptyRow
        title="Student not found in your caseload"
        description="The reference may belong to another counsellor's caseload, or the record may have been reassigned."
        action={
          <Link to="/counsellor/students" className="text-[11.5px] font-medium text-primary hover:underline">
            Back to assigned students
          </Link>
        }
      />
    );
  }

  const ref = student.student_ref || student.id;

  return (
    <div className="space-y-4">
      <Link
        to="/counsellor/students"
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Assigned students
      </Link>

      <div className="rounded-xl border border-border bg-card px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">
              {cohortLabel(student.cohort)} · {student.student_ref || "No reference"}
            </p>
            <h1 className="mt-1 font-heading text-[24px] font-semibold leading-tight tracking-tight">
              {student.full_name}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="h-3 w-3" aria-hidden="true" /> {student.school || "Institution not recorded"}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" aria-hidden="true" /> {student.block || "Block not recorded"},{" "}
                {student.district || "East Khasi Hills"}
              </span>
              <span>{student.grade || "Class not recorded"}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Chip tone={toneFor(student.assessment_status)} dot>
              Assessment: {labelFor(student.assessment_status)}
            </Chip>
            <Chip tone={toneFor(student.referral_status)} dot>
              Referral: {student.referral_status === "none" ? "None" : labelFor(student.referral_status)}
            </Chip>
            <Chip tone={toneFor(student.follow_up_status)} dot>
              Follow-up: {student.follow_up_status === "none" ? "None" : labelFor(student.follow_up_status)}
            </Chip>
            {student.profile_mixed && <Chip tone="violet">Mixed profile</Chip>}
          </div>
        </div>

        <div className="mt-3 grid gap-3 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <Detail label="Journey stage" value={journeyLabel(student.journey_stage)} />
          <Detail label="Preferred language" value={student.preferred_language || "English"} />
          <Detail label="Accessibility support" value={student.accessibility_support || "None recorded"} />
          <Detail label="Assigned counsellor" value={student.counsellor_email || user?.email} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <ReflectionCard student={student} onSaved={studentsQ.refresh} />
          <div id="assessment" className="scroll-mt-20">
            <AssessmentCard student={student} assessments={assessmentsQ.items} />
          </div>
          <MixedProfileCard student={student} />
          <div id="history" className="scroll-mt-20">
            <HistoryCard
              student={student}
              groups={related.groups}
              requests={related.requests}
              guidance={related.guidance}
              followups={related.followups}
            />
          </div>
        </div>

        <div className="space-y-4">
          <QuickActions student={student} />

          <Panel eyebrow="Access" title="Communication & support">
            <dl className="space-y-2">
              <div>
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Phone</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 text-[12px]">
                  <Phone className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                  {student.phone || "Not recorded"}
                </dd>
              </div>
              <div>
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Guidance language
                </dt>
                <dd className="mt-0.5 text-[12px]">
                  {student.preferred_language
                    ? `Offer guidance in ${student.preferred_language} where possible`
                    : "Language preference not recorded"}
                </dd>
              </div>
              <div>
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Support needs
                </dt>
                <dd className="mt-0.5 text-[12px]">
                  {student.accessibility_support ||
                    "No additional support recorded. Ask the student before assuming a need."}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel eyebrow="Digital engagement" title="Platform activity">
            <div className="space-y-2 text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Engagement status</span>
                <Chip tone={toneFor(student.engagement_status)} dot>
                  {labelFor(student.engagement_status)}
                </Chip>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Assessment report opened</span>
                <span className="font-medium">{student.report_viewed ? "Yes" : "Not yet"}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Last platform activity</span>
                <span className="tabular-nums">{fmtDate(student.last_platform_activity)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Last counsellor contact</span>
                <span className="tabular-nums">{fmtDate(student.last_activity)}</span>
              </div>
            </div>
            {!student.report_viewed && student.assessment_status !== "not_assigned" && (
              <p className="mt-2 flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-[10.5px] leading-snug text-amber-900">
                <Sparkles className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                Assessment completed but the report has not been opened. Consider walking the student through it.
              </p>
            )}
          </Panel>

          <Panel eyebrow="Governance" title="Record access">
            <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              Counselling history stays with this student if they are reassigned. Confidential individual notes are held
              on the counselling record and are not shown on this profile.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export default CounsellorStudentDetailPage;
