import { useMemo, useState } from "react";
import { toast } from "sonner";
import { KpiFigure } from "@/components/common/KpiFigure";
import { PageRoleSummary } from "@/components/common/PageRoleSummary";
import { Panel, Detail } from "@/components/counsellor/ui";
import { FormatDownloadGroup } from "@/components/counsellor/reports/FormatDownloadGroup";
import { EMPTY_REPORT_FILTERS } from "@/components/counsellor/reports/ReportExportBar";
import { downloadGroupSessionReport } from "@/lib/groupSessionPdf";
import {
  exportGroupSessionSummary,
  exportIndividualReportsPack,
  exportMonthlySummaryTable,
  type ExportFormat,
} from "@/lib/counsellorReportExports";
import type { KpiCardTone } from "@/lib/kpi-tones";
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

const SECTION_TONES: KpiCardTone[] = ["ember", "info", "positive", "violet", "caution", "neutral"];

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

type MetricItem = {
  label: string;
  value: string | number;
  hint?: string;
  tone?: KpiCardTone;
};

function MetricSection({ title, items }: { title: string; items: MetricItem[] }) {
  return (
    <section className="space-y-2">
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{title}</p>
      <div className="avenues-grid-kpi">
        {items.map((item, index) => (
          <KpiFigure
            key={item.label}
            label={item.label}
            value={item.value}
            hint={item.hint}
            tone={item.tone || SECTION_TONES[index % SECTION_TONES.length]}
            size="lg"
          />
        ))}
      </div>
    </section>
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

  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);

  async function handleMonthlyExport(format: ExportFormat) {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    if (busyFormat) return;
    setBusyFormat(format);
    try {
      const result = await exportMonthlySummaryTable({ format, rows: exportRows });
      toast.success(`Downloaded ${result.filename}`);
    } catch (error) {
      console.error(error);
      toast.error("Could not export the monthly summary.");
    } finally {
      setBusyFormat(null);
    }
  }

  const assessmentPending = Math.max(0, model.assessmentAssigned - model.assessmentCompleted);
  const completionExceptions = students.filter(
    (s) => s.assessment_status === "assigned" && s.last_activity && s.last_activity < new Date().toISOString().slice(0, 10),
  ).length;
  const institutionCount = new Set(students.map((s) => s.school).filter(Boolean)).size;
  const blockCount = new Set(students.map((s) => s.block).filter(Boolean)).size;
  const sessionsPlanned = groups.filter((g) => ["planned", "scheduled"].includes(g.status)).length;
  const sessionsCompleted = groups.filter((g) => g.status === "completed").length;
  const groupInstitutions = new Set(groups.map((g) => g.institution).filter(Boolean)).size;
  const studentRequests = requests.filter((r) => !r.referral_source || r.referral_source === "student_request").length;
  const appointmentsScheduled = requests.filter((r) => r.appointment_date).length;
  const completedSessions = requests.filter((r) => r.status === "completed").length;
  const pathwayEligible = students.filter((s) => s.cohort !== "ix_x").length;
  const reportAccess = students.filter((s) => s.report_viewed).length;
  const careerInfoUsage = students.filter((s) => journeyIndex(s.journey_stage) >= 8).length;
  const dormantStudents = students.filter((s) => s.engagement_status === "dormant").length;
  const utilisationPct = pct(
    sessionsPlanned + requests.filter((r) => r.status === "scheduled").length,
    12,
  );
  const sessionCompletionTotal = sessionsCompleted + completedSessions;
  const ticketsAcknowledged = tickets.filter((t) => t.status !== "received").length;
  const ticketReferrals = tickets.filter((t) => t.counselling_referral || t.career_cell_referral).length;
  const accessibilityCount = students.filter((s) => s.accessibility_support).length;

  return (
    <div className="space-y-4">
      <FormatDownloadGroup
        onDownload={handleMonthlyExport}
        busyFormat={busyFormat}
        hint="Monthly operational summary"
      />
      <PageRoleSummary>
        Monthly caseload summary — review coverage, assessment, sessions and engagement metrics for your assigned students, then download the pack.
      </PageRoleSummary>

      <MetricSection
        title="Coverage"
        items={[
          { label: "Eligible cohort", value: model.eligible, tone: "ember" },
          { label: "Registered students", value: model.registered, tone: "info" },
          {
            label: "Students reached",
            value: model.reached,
            hint: `${pct(model.reached, Math.max(model.registered, 1))}% of registered`,
            tone: "positive",
          },
          { label: "Institution-wise progress", value: institutionCount, hint: "institutions", tone: "violet" },
          { label: "Cluster-wise progress", value: blockCount, hint: "blocks", tone: "caution" },
        ]}
      />

      <MetricSection
        title="Assessment"
        items={[
          { label: "Assessments assigned", value: model.assessmentAssigned, tone: "info" },
          { label: "Completed", value: model.assessmentCompleted, tone: "positive" },
          { label: "Pending", value: assessmentPending, tone: assessmentPending > 0 ? "caution" : "neutral" },
          { label: "Reports reviewed", value: model.assessmentReviewed, tone: "violet" },
          {
            label: "Completion exceptions",
            value: completionExceptions,
            tone: completionExceptions > 0 ? "critical" : "neutral",
          },
        ]}
      />

      <MetricSection
        title="Group counselling"
        items={[
          { label: "Groups formed", value: groups.length, tone: "ember" },
          { label: "Sessions planned", value: sessionsPlanned, tone: "info" },
          { label: "Sessions completed", value: sessionsCompleted, tone: "positive" },
          { label: "Attendance", value: `${model.attendance}%`, tone: "violet" },
          { label: "Institutions covered", value: groupInstitutions, tone: "caution" },
        ]}
      />

      <MetricSection
        title="Individual guidance"
        items={[
          { label: "Requests", value: requests.length, tone: "ember" },
          { label: "Student requests", value: studentRequests, tone: "info" },
          { label: "Appointments scheduled", value: appointmentsScheduled, tone: "violet" },
          { label: "Completed sessions", value: completedSessions, tone: "positive" },
          {
            label: "Average pending waiting time",
            value: `${model.averageWait}d`,
            hint: `${model.waitingCount} request(s) waiting`,
            tone: model.waitingCount > 0 ? "caution" : "neutral",
          },
        ]}
      />

      <MetricSection
        title="Pathway plans"
        items={[
          { label: "Eligible students", value: pathwayEligible, tone: "neutral" },
          { label: "Plans generated", value: model.plansGenerated, tone: "ember" },
          { label: "Drafts in progress", value: model.plansDraft, tone: "caution" },
          { label: "Plans shared", value: model.plansShared, tone: "info" },
          { label: "Student acknowledgements", value: model.plansAcknowledged, tone: "positive" },
          { label: "Action started / in progress", value: model.plansActioned, tone: "violet" },
          { label: "Completed", value: model.plansCompleted, tone: "positive" },
        ]}
      />

      <MetricSection
        title="Digital engagement"
        items={[
          { label: "Registration", value: model.registered, tone: "ember" },
          { label: "Report access", value: reportAccess, tone: "info" },
          { label: "Career information usage", value: careerInfoUsage, tone: "violet" },
          { label: "Follow-up requests", value: followups.length, tone: "caution" },
          {
            label: "Dormant students",
            value: dormantStudents,
            tone: dormantStudents > 0 ? "critical" : "neutral",
          },
        ]}
      />

      <MetricSection
        title="Staffing"
        items={[
          { label: "Counsellor availability", value: availability || "Available", tone: "positive" },
          { label: "Assigned workload", value: students.length, hint: "students", tone: "ember" },
          { label: "Utilisation", value: `${utilisationPct}%`, tone: "info" },
          { label: "Session completion", value: sessionCompletionTotal, tone: "violet" },
        ]}
      />

      <MetricSection
        title="Helpdesk / Career Cell"
        items={[
          { label: "Tickets received", value: model.ticketsReceived, tone: "ember" },
          { label: "Acknowledged", value: ticketsAcknowledged, tone: "info" },
          { label: "Resolved", value: model.ticketsResolved, tone: "positive" },
          {
            label: "Overdue cases",
            value: model.ticketsOverdue,
            tone: model.ticketsOverdue > 0 ? "critical" : "neutral",
          },
          { label: "Referrals", value: ticketReferrals, tone: "violet" },
        ]}
      />

      <MetricSection
        title="Mentorship"
        items={[
          { label: "Events planned", value: model.mentorshipPlanned, tone: "info" },
          { label: "Events completed", value: model.mentorshipCompleted, tone: "positive" },
          { label: "Student attendance", value: model.mentorshipAttendance, tone: "ember" },
          { label: "Feedback collected", value: model.feedbackCollected, tone: "violet" },
        ]}
      />

      <MetricSection
        title="Quality"
        items={[
          { label: "Plans shared with students", value: model.plansShared, tone: "info" },
          { label: "Student acknowledgements", value: model.plansAcknowledged, tone: "positive" },
          {
            label: "Student feedback",
            value: model.feedbackCollected,
            hint: "Reported in aggregate only",
            tone: "violet",
          },
          {
            label: "Aggregated complaints",
            value: "—",
            hint: "Not shown at case level",
            tone: "neutral",
          },
        ]}
      />

      <MetricSection
        title="Equity and access"
        items={[
          {
            label: "Coverage by cohort",
            value: COHORTS.map((c) => `${c.short} ${students.filter((s) => s.cohort === c.key).length}`).join(" · "),
            tone: "ember",
          },
          {
            label: "Language",
            value: Object.entries(model.byLanguage)
              .map(([key, value]) => `${key} ${value}`)
              .join(" · "),
            tone: "info",
          },
          { label: "Geography", value: blockCount, hint: "blocks", tone: "violet" },
          { label: "Accessibility requirements", value: accessibilityCount, tone: "caution" },
        ]}
      />

      <p className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-[9.5px] leading-relaxed text-muted-foreground">
        This summary contains aggregated operational information only. It never includes raw assessment responses,
        confidential counselling notes, safeguarding detail or individual complaints. District expenditure, contract
        milestones and district staffing vacancies sit with authorised management and finance roles.
      </p>
    </div>
  );
}

export function StudentHistoryReport({ students, groups, requests, guidance, followups }) {
  const [ref, setRef] = useState(students[0]?.student_ref || "");
  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);
  const student = students.find((row) => row.student_ref === ref);

  if (!student) {
    return <p className="text-[11.5px] text-muted-foreground">No student records available for this report.</p>;
  }

  const studentGroups = groups.filter((group) => (group.member_refs || []).includes(ref));
  const studentRequests = requests.filter((request) => request.student_ref === ref);
  const studentGuidance = guidance.filter((record) => record.student_ref === ref);
  const studentFollowups = followups.filter((item) => item.student_ref === ref);

  async function handleStudentExport(format: ExportFormat) {
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    if (busyFormat || !ref) return;
    setBusyFormat(format);
    try {
      const result = await exportIndividualReportsPack({
        students,
        requests,
        groups,
        guidance,
        followups,
        filters: { ...EMPTY_REPORT_FILTERS, studentRef: ref },
        format,
      });
      if (result?.filename) {
        toast.success(`Downloaded ${result.filename}${result.count != null ? ` · ${result.count} record(s)` : ""}`);
      } else {
        toast.success("Download ready");
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not export the student history.");
    } finally {
      setBusyFormat(null);
    }
  }

  return (
    <div className="space-y-3">
      <FormatDownloadGroup
        onDownload={handleStudentExport}
        busyFormat={busyFormat}
        hint={`${student.full_name || "Student"} · counselling history`}
      />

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
  const [busyFormat, setBusyFormat] = useState<ExportFormat | null>(null);
  const group = choices.find((row) => row.group_ref === ref) || choices[0];

  if (!group) return <p className="text-[11.5px] text-muted-foreground">No group sessions available for this report.</p>;

  const members = participants.filter((participant) => participant.group_ref === group.group_ref);
  const canDownload = group.status === "completed";

  async function handleDownload(format: ExportFormat = "pdf") {
    if (busyFormat || !canDownload) return;
    if (!hasRbacPermission("counsellor", "programme_settings", "export")) {
      toast.error("Report export is restricted for Counsellor in Super Admin RBAC.");
      return;
    }
    setBusyFormat(format);
    try {
      if (format === "pdf") {
        const filename = await downloadGroupSessionReport(group, members);
        toast.success(`Downloaded ${filename}`);
      } else {
        await exportGroupSessionSummary({ group, participants: members, format });
        toast.success(`Downloaded group session ${format.toUpperCase()}`);
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not generate the group session report");
    } finally {
      setBusyFormat(null);
    }
  }

  return (
    <div className="space-y-3">
      <FormatDownloadGroup
        onDownload={handleDownload}
        busyFormat={busyFormat}
        disabled={!canDownload}
        hint={
          canDownload
            ? `${group.name || "Group session"} · ready to export`
            : "Complete the session before downloading"
        }
      />

      <label className="block min-w-[220px] max-w-sm">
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