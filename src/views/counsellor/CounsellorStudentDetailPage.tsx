"use client";

import { Link } from "@/lib/router";
import { Phone, ShieldCheck, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { Panel, Chip } from "@/components/counsellor/ui";
import { ReflectionCard } from "@/components/counsellor/students/ReflectionCard";
import { AssessmentCard } from "@/components/counsellor/students/AssessmentCard";
import { HistoryCard } from "@/components/counsellor/students/HistoryCard";
import { QuickActions } from "@/components/counsellor/students/QuickActions";
import {
  useStudentProfileRecord,
  useStudentProfileRef,
} from "@/components/counsellor/students/StudentProfileChrome";
import { fmtDate, labelFor, toneFor } from "@/lib/counsellor";

function CounsellorStudentDetailPage() {
  const studentRef = useStudentProfileRef();
  const { studentsQ, student } = useStudentProfileRecord(studentRef);

  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);
  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 200 }), []);
  const followupsQ = useCollection(() => base44.entities.FollowUp.list({ sort: "due_date", limit: 200 }), []);

  const assessmentsQ = useCollection(
    () =>
      student?.email
        ? base44.entities.Assessment.filter({ student_email: student.email }, { sort: "-taken_date", limit: 20 })
        : Promise.resolve([]),
    [student?.email],
  );

  if (!student) return null;

  const ref = student.student_ref || student.id;
  const related = {
    groups: groupsQ.items.filter((group) => (group.member_refs || []).includes(ref)),
    requests: requestsQ.items.filter((request) => request.student_ref === ref),
    guidance: guidanceQ.items.filter((record) => record.student_ref === ref),
    followups: followupsQ.items.filter((followup) => followup.student_ref === ref),
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
      <div className="space-y-4">
        <ReflectionCard student={student} onSaved={studentsQ.refresh} />
        <div id="assessment" className="scroll-mt-20">
          <AssessmentCard student={student} assessments={assessmentsQ.items} />
        </div>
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
              Assessment completed but the report has not been opened. Consider walking the student through it on the
              Assessment report tab.
            </p>
          )}
          <Link
            to="/counsellor/students/$studentRef/report"
            params={{ studentRef: ref }}
            className="mt-2 inline-flex text-[11.5px] font-medium text-primary hover:underline"
          >
            Open assessment report →
          </Link>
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
  );
}

export default CounsellorStudentDetailPage;
