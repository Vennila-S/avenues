"use client";

import { useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { Segmented } from "@/components/counsellor/ui";
import { FollowUpBoard } from "@/components/counsellor/followups/FollowUpBoard";
import { MentorshipBoard } from "@/components/counsellor/followups/MentorshipBoard";
import { EngagementBoard } from "@/components/counsellor/followups/EngagementBoard";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { scopedStudents } from "@/lib/counsellor";

const TABS = [
  { key: "followups", label: "Follow-ups" },
  { key: "mentorship", label: "Mentorship" },
  { key: "engagement", label: "Digital engagement" },
];

function CounsellorFollowupsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("followups");

  const followupsQ = useCollection(() => base44.entities.FollowUp.list({ sort: "due_date", limit: 200 }), []);
  const mentorshipQ = useCollection(() => base44.entities.MentorshipEvent.list({ sort: "event_date", limit: 100 }), []);
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);

  const caseload = useMemo(() => scopedStudents(studentsQ.items, user), [studentsQ.items, user]);
  const caseloadRefs = useMemo(() => new Set(caseload.map((s) => s.student_ref)), [caseload]);
  const followups = useMemo(() => {
    const isAdmin = user?.role === "admin";
    return followupsQ.items.filter(
      (row) => isAdmin || !row.counsellor_email || row.counsellor_email === user?.email || caseloadRefs.has(row.student_ref),
    );
  }, [followupsQ.items, user, caseloadRefs]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Follow-ups & mentorship queue"
        title="Continuity of support"
        description="Follow-ups, mentorship activities and engagement signals in one place. A closed follow-up does not close the student's whole counselling journey."
      />

      <OfflineNotice />

      <Segmented options={TABS} value={tab} onChange={setTab} />

      {tab === "followups" && (
        <FollowUpBoard
          followups={followups}
          students={caseload}
          user={user}
          onChanged={() => {
            followupsQ.refresh();
            studentsQ.refresh();
          }}
        />
      )}

      {tab === "mentorship" && (
        <MentorshipBoard events={mentorshipQ.items} students={caseload} onChanged={mentorshipQ.refresh} />
      )}

      {tab === "engagement" && <EngagementBoard students={caseload} />}
    </div>
  );
}

export default CounsellorFollowupsPage;
