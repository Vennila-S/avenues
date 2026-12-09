import { useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useCollection } from "@/hooks/useCollection";
import { daysBetween, isBeforeToday, isToday, journeyIndex, pct, scopedStudents } from "@/lib/counsellor";
import {
  buildFilterOptions,
  filterStudentsByGeo,
  type ReportGeoFilters,
} from "@/lib/counsellorReportExports";

function matchesLocation(
  row: { district?: string; block?: string; institution?: string; school?: string },
  filters: ReportGeoFilters,
) {
  const institution = row.institution || row.school || "";
  if (filters.district && row.district && row.district !== filters.district) return false;
  if (filters.block && row.block && row.block !== filters.block) return false;
  if (filters.institution && institution && institution !== filters.institution) return false;
  if (filters.institution && !institution) return false;
  return true;
}

function inScopeByRefsOrLocation(row: any, filters: ReportGeoFilters, refs: Set<string>) {
  if (row.student_ref && refs.has(row.student_ref)) return true;
  if ((row.member_refs || []).some((ref: string) => refs.has(ref))) return true;
  return matchesLocation(row, filters);
}

// Loads the counsellor's operational data once and derives every overview figure from it.
export function useOverview(user, filters: ReportGeoFilters = {}) {
  const studentsQ = useCollection(() => base44.entities.Student.list({ sort: "full_name", limit: 400 }), []);
  const groupsQ = useCollection(() => base44.entities.CounsellingGroup.list({ sort: "-scheduled_date", limit: 200 }), []);
  const requestsQ = useCollection(() => base44.entities.CounsellingRequest.list({ sort: "-request_date", limit: 200 }), []);
  const followupsQ = useCollection(() => base44.entities.FollowUp.list({ sort: "due_date", limit: 200 }), []);
  const mentorshipQ = useCollection(() => base44.entities.MentorshipEvent.list({ sort: "event_date", limit: 100 }), []);
  const guidanceQ = useCollection(() => base44.entities.GuidanceRecord.list({ sort: "-updated_date", limit: 200 }), []);

  const loading =
    studentsQ.loading || groupsQ.loading || requestsQ.loading || followupsQ.loading || mentorshipQ.loading || guidanceQ.loading;

  const model = useMemo(() => {
    const isAdmin = user?.role === "admin";
    const email = user?.email;
    const mine = (list) => (isAdmin ? list : list.filter((row) => !row.counsellor_email || row.counsellor_email === email));

    const fullCaseload = scopedStudents(studentsQ.items, user);
    const filterOptions = buildFilterOptions(fullCaseload);
    const caseload = filterStudentsByGeo(fullCaseload, filters);
    const refs = new Set(caseload.map((student) => student.student_ref).filter(Boolean));
    const locationActive = Boolean(
      filters.district || filters.block || filters.institution || filters.cohort || filters.grade || filters.q,
    );

    const groups = mine(groupsQ.items).filter((group) =>
      locationActive ? inScopeByRefsOrLocation(group, filters, refs) : true,
    );
    const requests = mine(requestsQ.items).filter((request) =>
      locationActive ? inScopeByRefsOrLocation(request, filters, refs) : true,
    );
    const followups = mine(followupsQ.items).filter((followup) =>
      locationActive ? inScopeByRefsOrLocation(followup, filters, refs) : true,
    );
    const mentorship = mentorshipQ.items.filter((event) =>
      locationActive ? matchesLocation(event, filters) : true,
    );
    const guidance = guidanceQ.items.filter((record) => refs.has(record.student_ref));

    const eligible = caseload.length;
    const registered = caseload.filter((student) => student.student_ref && student.email).length;
    const reached = caseload.filter(
      (student) =>
        ["completed", "reviewed"].includes(student.assessment_status) ||
        journeyIndex(student.journey_stage) >= 3,
    ).length;
    const notReached = Math.max(0, registered - reached);

    const byInstitution = Object.values(
      caseload.reduce((acc, student) => {
        const key = student.school || "Institution not recorded";
        acc[key] = acc[key] || { name: key, eligible: 0, registered: 0, reached: 0 };
        acc[key].eligible += 1;
        if (student.email) acc[key].registered += 1;
        if (["completed", "reviewed"].includes(student.assessment_status)) acc[key].reached += 1;
        return acc;
      }, {}),
    ).sort((a, b) => b.eligible - a.eligible);

    const byCluster = Object.values(
      caseload.reduce((acc, student) => {
        const key = student.block || "Unassigned";
        acc[key] = acc[key] || { name: key, eligible: 0, reached: 0 };
        acc[key].eligible += 1;
        if (["completed", "reviewed"].includes(student.assessment_status)) acc[key].reached += 1;
        return acc;
      }, {}),
    ).sort((a, b) => b.eligible - a.eligible);

    const assessmentAssigned = caseload.filter(
      (student) => student.assessment_status && student.assessment_status !== "not_assigned",
    ).length;
    const assessmentCompleted = caseload.filter((student) =>
      ["completed", "reviewed"].includes(student.assessment_status),
    ).length;
    const assessmentReviewed = caseload.filter((student) => student.assessment_status === "reviewed").length;
    const assessmentPending = Math.max(0, assessmentAssigned - assessmentCompleted);
    const assessmentExceptions = caseload.filter(
      (student) => student.assessment_status === "assigned" && student.last_activity && isBeforeToday(student.last_activity),
    );
    const reportsUnopened = caseload.filter(
      (student) => ["completed", "reviewed"].includes(student.assessment_status) && !student.report_viewed,
    );

    const schedule = [
      ...groups
        .filter((group) => group.scheduled_date && ["planned", "scheduled", "completed"].includes(group.status))
        .map((group) => ({
          key: `group-${group.id}`,
          kind: "Group counselling",
          title: group.name,
          subtitle: group.profile_theme || group.objective || "Profile-based group session",
          institution: group.institution,
          date: group.scheduled_date,
          time: group.start_time,
          location: group.venue || (group.mode === "online" ? "Online" : "Institution venue"),
          status: group.status,
          href: `/counsellor/groups/${group.group_ref || group.id}`,
          tone: "violet",
        })),
      ...requests
        .filter((request) => request.appointment_date && request.status === "scheduled")
        .map((request) => ({
          key: `request-${request.id}`,
          kind: "Individual counselling",
          title: request.student_name,
          subtitle: request.presenting_concern || request.objective || "Individual counselling",
          institution: request.institution,
          date: request.appointment_date,
          time: request.start_time,
          location: request.mode === "in_person" ? "Institution counselling room" : "Online / phone",
          status: request.status,
          href: `/counsellor/counselling/${request.request_ref || request.id}`,
          tone: "info",
        })),
      ...followups
        .filter((followup) => followup.status !== "closed")
        .map((followup) => ({
          key: `followup-${followup.id}`,
          kind: "Follow-up",
          title: followup.student_name,
          subtitle: followup.objective || "Student follow-up",
          institution: followup.institution,
          date: followup.due_date,
          time: "",
          location: followup.mode === "in_person" ? "Institution" : "Online / phone",
          status: followup.status,
          href: "/counsellor/followups",
          tone: "caution",
        })),
      ...mentorship
        .filter((event) => event.status === "planned")
        .map((event) => ({
          key: `mentor-${event.id}`,
          kind: "Mentorship",
          title: event.title,
          subtitle: `Mentor: ${event.mentor_name || "To be assigned"}`,
          institution: event.institution,
          date: event.event_date,
          time: event.start_time,
          location: event.mode === "online" ? "Online" : event.institution,
          status: event.status,
          href: "/counsellor/followups",
          tone: "ember",
        })),
    ].sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const priority = [];
    requests
      .filter((request) => request.escalation_flag && request.escalation_status !== "resolved")
      .forEach((request) =>
        priority.push({
          key: `esc-${request.id}`,
          title: "Safeguarding escalation in progress",
          detail: "Restricted case — open the record to review within your authorisation.",
          tag: "Restricted",
          tone: "critical",
          href: `/counsellor/counselling/${request.request_ref || request.id}`,
        }),
      );
    requests
      .filter((request) => request.status === "requested")
      .forEach((request) =>
        priority.push({
          key: `new-${request.id}`,
          title: `Student request awaiting acceptance · ${request.student_name}`,
          detail: `${request.request_ref} · received ${daysBetween(request.request_date)} day(s) ago`,
          tag: "Accept",
          tone: "caution",
          href: `/counsellor/counselling/${request.request_ref || request.id}`,
        }),
      );
    followups
      .filter((followup) => followup.status === "overdue" || (followup.status !== "closed" && isBeforeToday(followup.due_date)))
      .forEach((followup) =>
        priority.push({
          key: `fu-${followup.id}`,
          title: `Overdue follow-up · ${followup.student_name}`,
          detail: followup.objective || "Follow-up was due and has not been closed",
          tag: "Overdue",
          tone: "critical",
          href: "/counsellor/followups",
        }),
      );
    groups
      .filter((group) => group.status === "completed" && group.documentation_status !== "submitted")
      .forEach((group) =>
        priority.push({
          key: `doc-${group.id}`,
          title: `Session record outstanding · ${group.name}`,
          detail: `${group.institution} · attendance and outcomes not yet submitted`,
          tag: "Documentation",
          tone: "caution",
          href: `/counsellor/groups/${group.group_ref || group.id}`,
        }),
      );
    const openReferrals = requests.filter((request) => !["closed", "completed"].includes(request.status)).length;
    const openFollowUps = followups.filter((followup) => followup.status !== "closed").length;
    const overdueFollowUps = followups.filter(
      (followup) => followup.status !== "closed" && (followup.status === "overdue" || isBeforeToday(followup.due_date)),
    ).length;
    const waitingRequests = requests.filter((request) =>
      ["requested", "acknowledged", "under_review"].includes(request.status),
    );
    const averageWaitDays = waitingRequests.length
      ? Math.round(
          waitingRequests.reduce((sum, request) => sum + daysBetween(request.request_date), 0) / waitingRequests.length,
        )
      : 0;
    const pendingReview = caseload.filter((student) => student.assessment_status === "completed").length;
    const groupsPlanned = groups.filter((group) => ["draft", "planned", "scheduled"].includes(group.status)).length;
    const completedGroups = groups.filter((group) => group.status === "completed");
    const attendanceAverage = completedGroups.length
      ? Math.round(completedGroups.reduce((sum, group) => sum + (group.attendance_rate || 0), 0) / completedGroups.length)
      : 0;
    const assessmentCompletionPct = pct(assessmentCompleted, Math.max(assessmentAssigned, 1));

    return {
      caseload,
      fullCaseload,
      filterOptions,
      groups,
      requests,
      followups,
      mentorship,
      guidance,
      coverage: { eligible, registered, reached, notReached, byInstitution, byCluster },
      assessment: {
        assigned: assessmentAssigned,
        completed: assessmentCompleted,
        pending: assessmentPending,
        reviewed: assessmentReviewed,
        exceptions: assessmentExceptions,
        reportsUnopened,
      },
      kpis: {
        assignedStudents: eligible,
        assessmentsReviewed: assessmentReviewed,
        assessmentCompletionPct,
        assessmentPendingReview: Math.max(pendingReview, reportsUnopened.length),
        counsellingQueue: openReferrals,
        averageWaitDays,
        followUpsOverdue: overdueFollowUps,
        groupsPlanned,
        groupsCompleted: completedGroups.length,
        openReferrals,
        upcomingAppointments: requests.filter((request) => request.status === "scheduled").length,
        pendingPlans: guidance.filter((record) => record.status === "draft").length,
        openFollowUps,
      },
      schedule,
      today: schedule.filter((item) => isToday(item.date)),
      priority,
      activity: {
        attendanceAverage,
        individualCompleted: requests.filter((request) => request.status === "completed").length,
        individualTotal: requests.length,
        plansGenerated: guidance.length,
        plansShared: guidance.filter((record) =>
          ["shared", "acknowledged", "action_started", "in_progress", "completed"].includes(record.status),
        ).length,
        plansActioned: guidance.filter((record) => ["action_started", "in_progress", "completed"].includes(record.status)).length,
        plansCompleted: guidance.filter((record) => record.status === "completed").length,
        mentorshipCompleted: mentorship.filter((event) => event.status === "completed").length,
        feedbackCollected: mentorship.filter((event) => event.feedback_summary).length,
      },
      urgentCount: requests.filter(
        (request) => (request.priority === "urgent" || request.escalation_flag) && !["closed", "completed"].includes(request.status),
      ).length,
    };
  }, [
    studentsQ.items,
    groupsQ.items,
    requestsQ.items,
    followupsQ.items,
    mentorshipQ.items,
    guidanceQ.items,
    user,
    filters,
  ]);

  const refreshAll = () => {
    studentsQ.refresh();
    groupsQ.refresh();
    requestsQ.refresh();
    followupsQ.refresh();
    mentorshipQ.refresh();
    guidanceQ.refresh();
  };

  return { ...model, loading, refreshAll };
}