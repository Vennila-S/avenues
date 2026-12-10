"use client";

import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useCollection } from "@/hooks/useCollection";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, Segmented } from "@/components/counsellor/ui";
import { MonthlyReport, StudentHistoryReport, GroupReport } from "@/components/counsellor/reports/Reports";
import { DownloadsPanel } from "@/components/counsellor/reports/DownloadsPanel";
import { OfflineNotice } from "@/components/counsellor/SyncStatus";
import { scopedStudents, todayISO } from "@/lib/counsellor";
import { hasRbacPermission } from "@/lib/rbac";
import { toast } from "sonner";

const TABS = [
  { key: "downloads", label: "Downloads" },
  { key: "monthly", label: "Monthly summary" },
  { key: "student", label: "Student history" },
  { key: "group", label: "Group session" },
];

function CounsellorReportsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("downloads");

  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);
  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 300 }), []);
  const followupsQ = useCollection(() => base44.entities.FollowUp.list({ sort: "due_date", limit: 200 }), []);
  const mentorshipQ = useCollection(() => base44.entities.MentorshipEvent.list({ sort: "event_date", limit: 100 }), []);
  const ticketsQ = useCollection(() => base44.entities.SupportTicket.list({ sort: "-received_date", limit: 100 }), []);
  const participantsQ = useCollection(() => base44.entities.GroupParticipant.list({ limit: 400 }), []);
  const assessmentsQ = useCollection(() => base44.entities.Assessment.list({ sort: "-taken_date", limit: 400 }), []);
  const macroSessionsQ = useCollection(
    () => base44.entities.MacroMentorshipSession.list({ sort: "-created_date", limit: 200 }),
    [],
  );

  const caseload = useMemo(() => scopedStudents(studentsQ.items, user), [studentsQ.items, user]);
  const refs = useMemo(() => new Set(caseload.map((student) => student.student_ref)), [caseload]);
  const assessments = useMemo(
    () =>
      assessmentsQ.items.filter(
        (row) => refs.has(row.student_ref) || caseload.some((s) => s.id === row.student_id || s.email === row.student_email),
      ),
    [assessmentsQ.items, refs, caseload],
  );
  const macroSessions = useMemo(
    () =>
      macroSessionsQ.items.filter(
        (session) =>
          !session.counsellor_email ||
          session.counsellor_email === user?.email ||
          user?.role === "admin" ||
          (session.member_refs || []).some((ref: string) => refs.has(ref)),
      ),
    [macroSessionsQ.items, user, refs],
  );
  const groups = useMemo(
    () => groupsQ.items.filter((group) => !group.counsellor_email || group.counsellor_email === user?.email || user?.role === "admin"),
    [groupsQ.items, user],
  );
  const guidance = useMemo(() => guidanceQ.items.filter((record) => refs.has(record.student_ref)), [guidanceQ.items, refs]);
  const requests = useMemo(
    () =>
      requestsQ.items.filter(
        (request) => !request.counsellor_email || request.counsellor_email === user?.email || user?.role === "admin" || refs.has(request.student_ref),
      ),
    [requestsQ.items, user, refs],
  );
  const followups = useMemo(
    () =>
      followupsQ.items.filter(
        (item) => !item.counsellor_email || item.counsellor_email === user?.email || user?.role === "admin" || refs.has(item.student_ref),
      ),
    [followupsQ.items, user, refs],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports"
        actions={
          <button
            type="button"
            onClick={() => {
              if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
                toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
                return;
              }
              window.print();
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-[11.5px] font-medium hover:border-primary/50 hover:text-primary"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" /> Print view
          </button>
        }
      />

      <OfflineNotice />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented options={TABS} value={tab} onChange={setTab} />
        <p className="text-[10.5px] text-muted-foreground">Reporting period: current cycle · as at {todayISO()}</p>
      </div>

      {tab === "downloads" ? (
        <Panel eyebrow="Bulk & filtered exports" title="Report downloads">
          <DownloadsPanel
            students={caseload}
            groups={groups}
            requests={requests}
            guidance={guidance}
            followups={followups}
            participants={participantsQ.items}
            assessments={assessments}
            macroSessions={macroSessions}
          />
        </Panel>
      ) : (
        <Panel
          eyebrow={tab === "monthly" ? "Annexure F" : tab === "student" ? "Permitted report" : "Session report"}
          title={
            tab === "monthly"
              ? "Monthly operational summary"
              : tab === "student"
                ? "Individual student counselling history"
                : "Group counselling session report"
          }
          description={
            tab === "monthly"
              ? "Coverage, assessment, counselling, pathway and programme indicators for your authorised scope."
              : tab === "student"
                ? "A printable summary of one student's counselling journey, excluding confidential notes."
                : "A printable session report with attendance and shared discussion themes."
          }
        >
          {tab === "monthly" && (
            <MonthlyReport
              students={caseload}
              groups={groups}
              requests={requests}
              guidance={guidance}
              followups={followups}
              mentorship={mentorshipQ.items}
              tickets={ticketsQ.items}
              availability={user?.data?.counsellor_availability}
            />
          )}
          {tab === "student" && (
            <StudentHistoryReport
              students={caseload}
              groups={groups}
              requests={requests}
              guidance={guidance}
              followups={followups}
            />
          )}
          {tab === "group" && <GroupReport groups={groups} participants={participantsQ.items} />}
        </Panel>
      )}

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        District expenditure, contract milestones, financial forecasting and district-level staffing vacancies are not part
        of the counsellor workspace. They remain with authorised management and finance roles.
      </p>
    </div>
  );
}

export default CounsellorReportsPage;
