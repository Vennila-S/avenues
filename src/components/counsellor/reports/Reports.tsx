import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { Btn, Panel, Detail } from "@/components/counsellor/ui";
import { downloadGroupSessionReport } from "@/lib/groupSessionPdf";
import { exportGroupSessionSummary, exportMonthlySummaryTable, type ExportFormat } from "@/lib/counsellorReportExports";
import { hasRbacPermission } from "@/lib/rbac";
import {
  COHORTS,
  cohortLabel,
  daysBetween,
  fmtDate,
  journeyIndex,
  labelFor,
  pct,
} from "@/lib/counsellor";

function Row({ label, value, hint }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/60 py-1.5 last:border-0">
      <div className="min-w-0">
        <p className="text-[11.5px]">{label}</p>
        {hint && <p className="text-[9.5px] text-muted-foreground">{hint}</p>}
      </div>
      <p className="shrink-0 text-[12px] font-medium tabular-nums">{value}</p>
    </div>
  );
}

function Block({ title, children, hint }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2">
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{title}</p>
      {hint && <p className="mt-0.5 text-[9.5px] leading-snug text-muted-foreground">{hint}</p>}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

export function MonthlyReport({ students, groups, requests, guidance, followups, mentorship, tickets, availability }) {
  const model = useMemo(() => {
    const eligible = students.length;
    const registered = students.filter((student) => student.student_ref && student.email).length;
    const reached = students.filter(
      (student) => ["completed", "reviewed"].includes(student.assessment_status) || journeyIndex(student.journey_stage) >= 3,
    ).length;
    const completedGroups = groups.filter((group) => group.status === "completed");
    const completedRequests = requests.filter((request) => request.status === "completed");
    const waiting = requests.filter((request) => ["requested", "acknowledged", "under_review"].includes(request.status));
    const averageWait = waiting.length
      ? Math.round(waiting.reduce((sum, request) => sum + daysBetween(request.request_date), 0) / waiting.length)
      : 0;
    const byLanguage = students.reduce((acc, student) => {
      const key = student.preferred_language || "Not recorded";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    return {
      eligible,
      registered,
      reached,
      assessmentAssigned: students.filter((s) => s.assessment_status && s.assessment_status !== "not_assigned").length,
      assessmentCompleted: students.filter((s) => ["completed", "reviewed"].includes(s.assessment_status)).length,
      assessmentReviewed: students.filter((s) => s.assessment_status === "reviewed").length,
      attendance: completedGroups.length
        ? Math.round(completedGroups.reduce((sum, group) => sum + (group.attendance_rate || 0), 0) / completedGroups.length)
        : 0,
      averageWait,
      waitingCount: waiting.length,
      plansGenerated: guidance.length,
      plansDraft: guidance.filter((record) => record.status === "draft").length,
      plansShared: guidance.filter((record) => ["shared", "acknowledged", "action_started", "in_progress", "completed"].includes(record.status)).length,
      plansAcknowledged: guidance.filter((record) => ["acknowledged", "action_started", "in_progress", "completed"].includes(record.status)).length,
      plansActioned: guidance.filter((record) => ["action_started", "in_progress"].includes(record.status)).length,
      plansCompleted: guidance.filter((record) => record.status === "completed").length,
      ticketsReceived: tickets.length,
      ticketsResolved: tickets.filter((ticket) => ticket.status === "resolved").length,
      ticketsOverdue: tickets.filter((ticket) => ticket.status === "overdue").length,
      mentorshipPlanned: mentorship.filter((event) => event.status === "planned").length,
      mentorshipCompleted: mentorship.filter((event) => event.status === "completed").length,
      mentorshipAttendance: mentorship.reduce((sum, event) => sum + (event.participants_attended || 0), 0),
      feedbackCollected: mentorship.filter((event) => event.feedback_summary).length,
      followUpsOpen: followups.filter((item) => item.status !== "closed").length,
      followUpsOverdue: followups.filter((item) => item.status !== "closed" && item.due_date < new Date().toISOString().slice(0, 10)).length,
      byLanguage,
      completedRequests: completedRequests.length,
    };
  }, [students, groups, requests, guidance, followups, mentorship, tickets]);

  const exportRows = useMemo(
    () => [
      { section: "Coverage", indicator: "Eligible cohort", value: model.eligible },
      { section: "Coverage", indicator: "Registered students", value: model.registered },
      { section: "Coverage", indicator: "Students reached", value: model.reached },
      { section: "Assessment", indicator: "Assessments assigned", value: model.assessmentAssigned },
      { section: "Assessment", indicator: "Completed", value: model.assessmentCompleted },
      { section: "Assessment", indicator: "Reports reviewed", value: model.assessmentReviewed },
      { section: "Group counselling", indicator: "Groups formed", value: groups.length },
      { section: "Group counselling", indicator: "Sessions completed", value: groups.filter((g) => g.status === "completed").length },
      { section: "Group counselling", indicator: "Attendance %", value: model.attendance },
      { section: "Individual guidance", indicator: "Requests", value: requests.length },
      { section: "Individual guidance", indicator: "Completed sessions", value: model.completedRequests },
      { section: "Individual guidance", indicator: "Average wait (days)", value: model.averageWait },
      { section: "Pathway plans", indicator: "Plans generated", value: model.plansGenerated },
      { section: "Pathway plans", indicator: "Plans shared", value: model.plansShared },
      { section: "Pathway plans", indicator: "Plans completed", value: model.plansCompleted },
      { section: "Follow-ups", indicator: "Open", value: model.followUpsOpen },
      { section: "Follow-ups", indicator: "Overdue", value: model.followUpsOverdue },
      { section: "Helpdesk", indicator: "Tickets received", value: model.ticketsReceived },
      { section: "Helpdesk", indicator: "Tickets resolved", value: model.ticketsResolved },
      { section: "Mentorship", indicator: "Events completed", value: model.mentorshipCompleted },
      { section: "Staffing", indicator: "Availability", value: availability || "Available" },
      { section: "Staffing", indicator: "Assigned workload", value: students.length },
    ],
    [model, groups, requests, students, availability],
  );

  function handleMonthlyExport(format: ExportFormat) {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    try {
      const result = exportMonthlySummaryTable({ format, rows: exportRows });
      toast.success(`Downloaded ${result.filename}`);
    } catch (error) {
      console.error(error);
      toast.error("Could not export the monthly summary.");
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Download</span>
        {(["pdf", "excel", "csv"] as ExportFormat[]).map((format) => (
          <Btn key={format} variant="outline" onClick={() => handleMonthlyExport(format)}>
            <Download className="h-3 w-3" aria-hidden="true" />
            {format.toUpperCase()}
          </Btn>
        ))}
      </div>

    <div className="grid gap-3 lg:grid-cols-2">
      <Block title="Coverage">
        <Row label="Eligible cohort" value={model.eligible} />
        <Row label="Registered students" value={model.registered} />
        <Row label="Students reached" value={model.reached} hint={`${pct(model.reached, Math.max(model.registered, 1))}% of registered`} />
        <Row label="Institution-wise progress" value={`${new Set(students.map((s) => s.school).filter(Boolean)).size} institutions`} />
        <Row label="Cluster-wise progress" value={`${new Set(students.map((s) => s.block).filter(Boolean)).size} blocks`} />
      </Block>

      <Block title="Assessment">
        <Row label="Assessments assigned" value={model.assessmentAssigned} />
        <Row label="Completed" value={model.assessmentCompleted} />
        <Row label="Pending" value={Math.max(0, model.assessmentAssigned - model.assessmentCompleted)} />
        <Row label="Reports reviewed" value={model.assessmentReviewed} />
        <Row
          label="Completion exceptions"
          value={students.filter((s) => s.assessment_status === "assigned" && s.last_activity && s.last_activity < new Date().toISOString().slice(0, 10)).length}
        />
      </Block>

      <Block title="Group counselling">
        <Row label="Groups formed" value={groups.length} />
        <Row label="Sessions planned" value={groups.filter((g) => ["planned", "scheduled"].includes(g.status)).length} />
        <Row label="Sessions completed" value={groups.filter((g) => g.status === "completed").length} />
        <Row label="Attendance" value={`${model.attendance}%`} />
        <Row label="Institutions covered" value={new Set(groups.map((g) => g.institution).filter(Boolean)).size} />
      </Block>

      <Block title="Individual guidance">
        <Row label="Requests" value={requests.length} />
        <Row label="Student requests" value={requests.filter((r) => !r.referral_source || r.referral_source === "student_request").length} />
        <Row label="Appointments scheduled" value={requests.filter((r) => r.appointment_date).length} />
        <Row label="Completed sessions" value={requests.filter((r) => r.status === "completed").length} />
        <Row label="Average pending waiting time" value={`${model.averageWait} days`} hint={`${model.waitingCount} request(s) waiting`} />
      </Block>

      <Block title="Pathway plans">
        <Row label="Eligible students" value={students.filter((s) => s.cohort !== "ix_x").length} />
        <Row label="Plans generated" value={model.plansGenerated} />
        <Row label="Drafts in progress" value={model.plansDraft} />
        <Row label="Plans shared" value={model.plansShared} />
        <Row label="Student acknowledgements" value={model.plansAcknowledged} />
        <Row label="Action started / in progress" value={model.plansActioned} />
        <Row label="Completed" value={model.plansCompleted} />
      </Block>

      <Block title="Digital engagement">
        <Row label="Registration" value={model.registered} />
        <Row label="Report access" value={students.filter((s) => s.report_viewed).length} />
        <Row label="Career information usage" value={students.filter((s) => journeyIndex(s.journey_stage) >= 8).length} />
        <Row label="Follow-up requests" value={followups.length} />
        <Row label="Dormant students" value={students.filter((s) => s.engagement_status === "dormant").length} />
      </Block>

      <Block title="Staffing">
        <Row label="Counsellor availability" value={availability || "Available"} />
        <Row label="Assigned workload" value={`${students.length} students`} />
        <Row
          label="Utilisation"
          value={`${pct(groups.filter((g) => ["planned", "scheduled"].includes(g.status)).length + requests.filter((r) => r.status === "scheduled").length, 12)}%`}
        />
        <Row label="Session completion" value={`${groups.filter((g) => g.status === "completed").length + requests.filter((r) => r.status === "completed").length}`} />
      </Block>

      <Block title="Helpdesk / Career Cell">
        <Row label="Tickets received" value={model.ticketsReceived} />
        <Row label="Acknowledged" value={tickets.filter((t) => t.status !== "received").length} />
        <Row label="Resolved" value={model.ticketsResolved} />
        <Row label="Overdue cases" value={model.ticketsOverdue} />
        <Row label="Referrals" value={tickets.filter((t) => t.counselling_referral || t.career_cell_referral).length} />
      </Block>

      <Block title="Mentorship">
        <Row label="Events planned" value={model.mentorshipPlanned} />
        <Row label="Events completed" value={model.mentorshipCompleted} />
        <Row label="Student attendance" value={model.mentorshipAttendance} />
        <Row label="Feedback collected" value={model.feedbackCollected} />
      </Block>

      <Block title="Quality">
        <Row label="Plans shared with students" value={model.plansShared} />
        <Row label="Student acknowledgements" value={model.plansAcknowledged} />
        <Row label="Student feedback" value={`${model.feedbackCollected} responses`} hint="Reported in aggregate only" />
        <Row label="Aggregated complaints" value="Not shown at case level" hint="Individual complaints stay with authorised personnel" />
      </Block>

      <Block title="Equity and access">
        <Row label="Coverage by cohort" value={COHORTS.map((c) => `${c.short} ${students.filter((s) => s.cohort === c.key).length}`).join(" · ")} />
        <Row label="Language" value={Object.entries(model.byLanguage).map(([key, value]) => `${key} ${value}`).join(" · ")} />
        <Row label="Geography" value={`${new Set(students.map((s) => s.block).filter(Boolean)).size} blocks`} />
        <Row label="Accessibility requirements" value={students.filter((s) => s.accessibility_support).length} />
      </Block>

      <div className="rounded-lg border border-border px-3 py-2 lg:col-span-2">
        <p className="text-[9.5px] leading-relaxed text-muted-foreground">
          This summary contains aggregated operational information only. It never includes raw assessment responses,
          confidential counselling notes, safeguarding detail or individual complaints. District expenditure, contract
          milestones and district staffing vacancies sit with authorised management and finance roles.
        </p>
      </div>
    </div>
    </div>
  );
}

export function StudentHistoryReport({ students, groups, requests, guidance, followups }) {
  const [ref, setRef] = useState(students[0]?.student_ref || "");
  const student = students.find((row) => row.student_ref === ref);

  if (!student) {
    return <p className="text-[11.5px] text-muted-foreground">No student records available for this report.</p>;
  }

  const studentGroups = groups.filter((group) => (group.member_refs || []).includes(ref));
  const studentRequests = requests.filter((request) => request.student_ref === ref);
  const studentGuidance = guidance.filter((record) => record.student_ref === ref);
  const studentFollowups = followups.filter((item) => item.student_ref === ref);

  return (
    <div className="space-y-3">
      <label className="block max-w-sm">
        <span className="mb-1 block text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Student</span>
        <select
          value={ref}
          onChange={(event) => setRef(event.target.value)}
          className="h-9 w-full rounded-md border border-input bg-card px-2 text-[12px]"
        >
          {students.map((row) => (
            <option key={row.id} value={row.student_ref}>
              {row.full_name} · {row.student_ref}
            </option>
          ))}
        </select>
      </label>

      <Panel eyebrow="Student counselling history" title={student.full_name}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Detail label="Reference" value={student.student_ref} />
          <Detail label="Institution" value={student.school} />
          <Detail label="Cohort" value={cohortLabel(student.cohort)} />
          <Detail label="Interest profile" value={student.interest_cluster || "—"} />
          <Detail label="Assessment" value={labelFor(student.assessment_status)} />
          <Detail label="Current journey status" value={labelFor(student.journey_stage)} />
        </div>

        <div className="mt-3 space-y-2">
          <Block title="Group counselling participation">
            {studentGroups.length === 0 ? (
              <p className="text-[10.5px] text-muted-foreground">No group sessions recorded.</p>
            ) : (
              studentGroups.map((group) => (
                <Row key={group.id} label={`${group.name} · ${fmtDate(group.scheduled_date)}`} value={labelFor(group.status)} />
              ))
            )}
          </Block>
          <Block title="Individual counselling">
            {studentRequests.length === 0 ? (
              <p className="text-[10.5px] text-muted-foreground">No individual counselling requested or referred.</p>
            ) : (
              studentRequests.map((request) => (
                <Row
                  key={request.id}
                  label={`${request.request_ref} · ${labelFor(request.referral_source)} · ${fmtDate(request.request_date)}`}
                  value={labelFor(request.status)}
                />
              ))
            )}
          </Block>
          <Block title="Guidance records">
            {studentGuidance.length === 0 ? (
              <p className="text-[10.5px] text-muted-foreground">No guidance record yet.</p>
            ) : (
              studentGuidance.map((record) => (
                <Row
                  key={record.id}
                  label={`${record.kind === "stream_exploration" ? "Stream & subject exploration" : "Career pathway plan"} · v${record.version || 1}`}
                  value={labelFor(record.status)}
                />
              ))
            )}
          </Block>
          <Block title="Follow-up history">
            {studentFollowups.length === 0 ? (
              <p className="text-[10.5px] text-muted-foreground">No follow-ups recorded.</p>
            ) : (
              studentFollowups.map((item) => (
                <Row key={item.id} label={`${fmtDate(item.due_date)} · ${item.objective || "Follow-up"}`} value={labelFor(item.status)} />
              ))
            )}
          </Block>
        </div>

        <p className="mt-2 text-[9.5px] leading-relaxed text-muted-foreground">
          Confidential counselling notes are excluded. They are released only in a report specifically authorised for the
          intended recipient.
        </p>
      </Panel>
    </div>
  );
}

export function GroupReport({ groups, participants }) {
  const completedGroups = groups.filter((row) => row.status === "completed");
  const choices = completedGroups.length ? completedGroups : groups;
  const [ref, setRef] = useState(choices[0]?.group_ref || "");
  const [downloading, setDownloading] = useState(false);
  const group = choices.find((row) => row.group_ref === ref) || choices[0];

  if (!group) return <p className="text-[11.5px] text-muted-foreground">No group sessions available for this report.</p>;

  const members = participants.filter((participant) => participant.group_ref === group.group_ref);
  const canDownload = group.status === "completed";

  async function handleDownload(format: ExportFormat = "pdf") {
    if (downloading || !canDownload) return;
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    setDownloading(true);
    try {
      if (format === "pdf") {
        const filename = await downloadGroupSessionReport(group, members);
        toast.success(`Downloaded ${filename}`);
      } else {
        exportGroupSessionSummary({ group, participants: members, format });
        toast.success(`Downloaded group session ${format.toUpperCase()}`);
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not generate the group session report");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <label className="block min-w-[220px] flex-1 max-w-sm">
          <span className="mb-1 block text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Group</span>
          <select
            value={group.group_ref}
            onChange={(event) => setRef(event.target.value)}
            className="h-9 w-full rounded-md border border-input bg-card px-2 text-[12px]"
          >
            {choices.map((row) => (
              <option key={row.id} value={row.group_ref}>
                {row.group_ref} · {row.name}
                {row.status === "completed" ? "" : " (not completed)"}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {(["pdf", "excel", "csv"] as ExportFormat[]).map((format) => (
            <Btn key={format} onClick={() => handleDownload(format)} disabled={!canDownload || downloading} variant="outline">
              <Download className="h-3 w-3" aria-hidden="true" />
              {downloading ? "…" : format.toUpperCase()}
            </Btn>
          ))}
        </div>
      </div>

      <Panel eyebrow="Group counselling report" title={group.name}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Detail label="Group ID" value={group.group_ref} />
          <Detail label="Profile category" value={group.profile_theme} />
          <Detail label="Institution" value={group.institution} />
          <Detail label="Cohort" value={cohortLabel(group.cohort)} />
          <Detail label="Date & location" value={`${fmtDate(group.scheduled_date)} · ${group.venue || "—"}`} />
          <Detail label="Counsellor" value={group.counsellor_name} />
        </div>

        <div className="mt-3 space-y-2">
          <Block title="Participants and attendance">
            {members.length === 0 ? (
              <p className="text-[10.5px] text-muted-foreground">Attendance has not been recorded yet.</p>
            ) : (
              members.map((member) => (
                <Row key={member.id} label={`${member.student_name} · ${member.class_year || ""}`} value={labelFor(member.attendance)} />
              ))
            )}
          </Block>
          <Block title="Discussion themes">
            <p className="text-[11px] leading-relaxed">{group.themes || group.common_discussion || "Not recorded."}</p>
          </Block>
          <Block title="Common recommendations">
            <p className="text-[11px] leading-relaxed">{group.recommendations || "Not recorded."}</p>
          </Block>
          <Block title="Follow-up requirements">
            <p className="text-[11px] leading-relaxed">{group.next_steps || "No group-level follow-up recorded."}</p>
          </Block>
        </div>

        <p className="mt-2 text-[9.5px] leading-relaxed text-muted-foreground">
          Individual confidential counselling information and raw assessment responses are never included in a group report.
          {!canDownload && " Complete the session before downloading the PDF report."}
        </p>
      </Panel>
    </div>
  );
}