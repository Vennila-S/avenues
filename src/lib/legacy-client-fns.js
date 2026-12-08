import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { normalisePermissions } from "@/lib/client-permissions";

// The Client Portal never reads counselling or assessment entities directly: this
// function assembles a privacy-safe dataset for the client role. Confidential
// notes, escalation notes, raw responses and personal identifiers never leave it.
const CLIENT_WORKSPACES = new Set(["client", "me"]);
const AUTHORISED_DISTRICTS = new Set(["East Khasi Hills"]);

function dayOf(value) {
  const text = value ? String(value) : "";
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : "";
}

function ageGroupOf(dob) {
  const day = dayOf(dob);
  if (!day) return "not_recorded";
  const born = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(born.getTime())) return "not_recorded";
  const now = new Date();
  let age = now.getUTCFullYear() - born.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - born.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < born.getUTCDate())) age -= 1;
  if (age <= 14) return "13-14";
  if (age <= 16) return "15-16";
  if (age <= 18) return "17-18";
  if (age <= 21) return "19-21";
  return "22+";
}

async function readAll(entity, cap = 1000) {
  const rows = [];
  let cursor = null;
  for (let index = 0; index < 8 && rows.length < cap; index += 1) {
    const page = await entity.list({
      sort: "-created_date",
      limit: 200,
      ...(cursor ? { cursor } : {}),
    });
    const items = Array.isArray(page) ? page : page?.items || [];
    rows.push(...items);
    if (Array.isArray(page) || !page?.has_more || !page?.next_cursor) break;
    cursor = page.next_cursor;
  }
  return rows.slice(0, cap);
}

function optionsOf(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

export const getClientDataset = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const user = context.user;
    const workspace = user?.data?.workspace;
    if (user?.role !== "admin" && !CLIENT_WORKSPACES.has(workspace)) {
      throw Object.assign(new Error("Restricted"), { status: 403, code: "FORBIDDEN" });
    }

    const service = context.getBase44().asServiceRole;
    const [
      rawStudents,
      rawAssessments,
      rawGroups,
      rawRequests,
      rawGuidance,
      rawFollowUps,
      rawMentorship,
      rawProgrammes,
      rawTickets,
      rawDeliverables,
      rawMilestones,
      rawIncidents,
      rawHealth,
      rawPermissions,
      rawExports,
    ] = await Promise.all([
      readAll(service.entities.Student),
      readAll(service.entities.Assessment),
      readAll(service.entities.CounsellingGroup),
      readAll(service.entities.CounsellingRequest),
      readAll(service.entities.GuidanceRecord),
      readAll(service.entities.FollowUp),
      readAll(service.entities.MentorshipEvent),
      readAll(service.entities.Programme),
      readAll(service.entities.SupportTicket),
      readAll(service.entities.ProgrammeDeliverable),
      readAll(service.entities.ProgrammeMilestone),
      readAll(service.entities.PlatformIncident),
      readAll(service.entities.PlatformHealthRecord),
      readAll(service.entities.ClientPermission),
      readAll(service.entities.ClientReportLog),
    ]);

    // Permissions are resolved here, server-side: the browser only ever receives
    // the caller's own permission set, never another client's.
    const callerEmail = String(user?.email || "").toLowerCase();
    const permissionRecord = rawPermissions.find(
      (row) => String(row.client_email || "").toLowerCase() === callerEmail && row.active !== false,
    );
    const permissions = normalisePermissions(permissionRecord, user?.role === "admin");
    const rawFinance = permissions.finance ? await readAll(service.entities.FinancialSummary, 60) : [];

    // Geographical scope comes from the permission set, never from the browser.
    const allowedDistricts = permissions.scope.districts.length
      ? new Set(permissions.scope.districts)
      : AUTHORISED_DISTRICTS;
    const allowedBlocks = new Set(permissions.scope.blocks);
    const allowedInstitutions = new Set(permissions.scope.institutions);

    const inScopeStudents = rawStudents.filter((student) => {
      const district = student.district || "East Khasi Hills";
      if (!allowedDistricts.has(district)) return false;
      if (allowedBlocks.size && !allowedBlocks.has(student.block || "Not recorded")) return false;
      if (allowedInstitutions.size && !allowedInstitutions.has(student.school || "Not recorded")) return false;
      return true;
    });

    const byId = new Map(inScopeStudents.map((student) => [student.id, student]));
    const byEmail = new Map(
      inScopeStudents.filter((student) => student.email).map((student) => [String(student.email).toLowerCase(), student]),
    );
    const institutionMeta = new Map();
    inScopeStudents.forEach((student) => {
      if (!student.school) return;
      institutionMeta.set(student.school, {
        district: student.district || "East Khasi Hills",
        block: student.block || "Not recorded",
        category: student.institution_category || "government",
      });
    });

    const students = inScopeStudents.map((student) => {
      const registeredOn = dayOf(student.registered_on) || dayOf(student.created_date);
      const verified = optionsOf(student.registration_status, ["submitted", "pending_verification", "returned", "verified", "exception"], "");
      return {
        ref: student.student_ref || student.id,
        gender: optionsOf(student.gender, ["female", "male", "other", "not_recorded"], "not_recorded"),
        age_group: ageGroupOf(student.date_of_birth),
        cohort: optionsOf(student.cohort, ["ix_x", "xi_xii", "college"], student.institution_type === "college" ? "college" : "ix_x"),
        class_year: student.grade || "Not recorded",
        institution: student.school || "Not recorded",
        institution_type: student.institution_type || "school",
        institution_category: optionsOf(student.institution_category, ["government", "government_aided", "private", "other"], "government"),
        district: student.district || "East Khasi Hills",
        block: student.block || "Not recorded",
        stream: student.stream || "Undecided",
        registration_status: verified || (student.status === "active" ? "verified" : "pending_verification"),
        registered_on: registeredOn,
        verified_on: dayOf(student.verified_on),
        assessment_status: student.assessment_status || "not_assigned",
        group_status: student.group_status || "not_assigned",
        referral_status: student.referral_status || "none",
        pathway_status: student.pathway_status || "not_started",
        follow_up_status: student.follow_up_status || "none",
        engagement_status: student.engagement_status || "low",
        report_viewed: Boolean(student.report_viewed),
        interest_primary: student.interest_cluster || "Not recorded",
        interest_secondary: student.secondary_clusters || "",
        profile_mixed: Boolean(student.profile_mixed),
        preferred_language: student.preferred_language || "Not recorded",
        accessibility_support: student.accessibility_support || "",
        counsellor: student.counsellor_email || "",
        last_activity: student.last_activity || student.last_platform_activity || "",
      };
    });

    const scopedInstitutions = new Set(students.map((student) => student.institution));
    const inScope = (row) => scopedInstitutions.has(row.institution || "Not recorded");

    const dimsOf = (student) =>
      student
        ? {
            cohort: student.cohort,
            class_year: student.grade || "Not recorded",
            institution: student.school || "Not recorded",
            institution_category: optionsOf(student.institution_category, ["government", "government_aided", "private", "other"], "government"),
            district: student.district || "East Khasi Hills",
            block: student.block || "Not recorded",
            gender: optionsOf(student.gender, ["female", "male", "other", "not_recorded"], "not_recorded"),
            age_group: ageGroupOf(student.date_of_birth),
            preferred_language: student.preferred_language || "Not recorded",
            student_ref: student.student_ref || student.id,
          }
        : {};

    const assessments = rawAssessments.map((assessment) => {
      const student =
        byId.get(assessment.student_id) ||
        byEmail.get(String(assessment.student_email || "").toLowerCase()) ||
        null;
      const status = optionsOf(assessment.status, ["assigned", "completed", "exception"], assessment.taken_date ? "completed" : "assigned");
      return {
        type: assessment.type || "interest",
        status,
        assigned_on: dayOf(assessment.assigned_on) || dayOf(assessment.taken_date) || dayOf(assessment.created_date),
        completed_on: dayOf(assessment.completed_on) || (status === "completed" ? dayOf(assessment.taken_date) : ""),
        report_available: assessment.report_available ?? status === "completed",
        band: assessment.band || "",
        score: typeof assessment.score === "number" ? assessment.score : null,
        interest_primary: assessment.interest_primary || student?.interest_cluster || "Not recorded",
        aptitude_top: assessment.aptitude_top || "",
        aptitude_scores: assessment.aptitude_scores || "",
        personality_type: assessment.personality_type || "",
        ...dimsOf(student),
      };
    }).filter((assessment) => assessment.student_ref);

    const groups = rawGroups.filter(inScope).map((group) => {
      const present = Array.isArray(group.present_refs) ? group.present_refs : [];
      const members = Number(group.member_count) || (Array.isArray(group.member_refs) ? group.member_refs.length : 0);
      const rate = Number(group.attendance_rate) || 0;
      return {
        group_ref: group.group_ref || group.id,
        profile_theme: group.profile_theme || "",
        cohort: optionsOf(group.cohort, ["ix_x", "xi_xii", "college"], "ix_x"),
        institution: group.institution || "Not recorded",
        district: group.district || "East Khasi Hills",
        block: group.block || "Not recorded",
        status: group.status || "planned",
        scheduled_date: dayOf(group.scheduled_date) || dayOf(group.created_date),
        member_count: members,
        present_count: present.length || Math.round((rate / 100) * members),
        present_refs: present,
        documentation_status: group.documentation_status || "pending",
        mode: group.mode || "in_person",
        counsellor: group.counsellor_email || "",
      };
    });

    const requests = rawRequests.filter(inScope).map((request) => {
      const meta = institutionMeta.get(request.institution) || {};
      return {
        request_ref: request.request_ref || request.id,
        cohort: optionsOf(request.cohort, ["ix_x", "xi_xii", "college"], "ix_x"),
        institution: request.institution || "Not recorded",
        district: meta.district || "East Khasi Hills",
        block: meta.block || "Not recorded",
        status: request.status || "requested",
        priority: request.priority || "routine",
        request_date: dayOf(request.request_date) || dayOf(request.created_date),
        appointment_date: dayOf(request.appointment_date),
        waiting_days: Number(request.waiting_days) || 0,
        escalation_flag: Boolean(request.escalation_flag),
        follow_up_required: Boolean(request.follow_up_required),
        referral_source: request.referral_source || "student_request",
        mode: request.mode || "in_person",
        student_ref: request.student_ref || "",
        counsellor: request.counsellor_email || "",
      };
    });

    const guidance = rawGuidance.filter(inScope).map((record) => {
      const options = [record.option_1_name, record.option_2_name, record.option_3_name].filter(Boolean);
      return {
        kind: record.kind || "pathway_plan",
        student_ref: record.student_ref || "",
        cohort: optionsOf(record.cohort, ["ix_x", "xi_xii", "college"], "xi_xii"),
        institution: record.institution || "Not recorded",
        district: record.district || "East Khasi Hills",
        block: record.block || "Not recorded",
        status: record.status || "draft",
        action_status: record.action_status || "not_started",
        prepared_on: dayOf(record.prepared_on) || dayOf(record.session_date) || dayOf(record.created_date),
        plan_shared: Boolean(record.plan_shared),
        student_acknowledged: Boolean(record.student_acknowledged),
        supervisor_status: record.supervisor_status || "not_submitted",
        follow_up_date: dayOf(record.follow_up_date),
        accessible_copy: Boolean(record.accessible_copy),
        option_names: options,
        // Quality checks are derived from what the record actually contains.
        quality: {
          reflection: Boolean(record.stated_interests || record.career_aspirations || record.personal_preferences),
          limitations: Boolean(record.assessment_limitations),
          multiple_options: options.length >= 2,
          entry_requirements: Boolean(record.entry_qualifications || record.entry_exams || record.entry_subjects),
          cost_source: Boolean(record.cost_estimate && record.cost_source),
          scholarship: Boolean(record.scholarship_1_name),
          next_steps: Boolean(record.step_1_action),
          barriers: Boolean(
            record.barrier_accessibility ||
              record.barrier_financial ||
              record.barrier_educational ||
              record.barrier_guidance ||
              record.barrier_family ||
              record.barrier_referral ||
              record.barrier_follow_up,
          ),
          acknowledgement: Boolean(record.student_acknowledged),
          counsellor_details: Boolean(record.counsellor_name || record.counsellor_ref),
        },
      };
    });

    const followUps = rawFollowUps.filter(inScope).map((item) => {
      const meta = institutionMeta.get(item.institution) || {};
      return {
        student_ref: item.student_ref || "",
        cohort: optionsOf(item.cohort, ["ix_x", "xi_xii", "college"], "ix_x"),
        institution: item.institution || "Not recorded",
        district: meta.district || "East Khasi Hills",
        block: meta.block || "Not recorded",
        status: item.status || "open",
        due_date: dayOf(item.due_date) || dayOf(item.created_date),
        source: item.source || "group_session",
        closed_on: dayOf(item.closed_on),
        counsellor: item.counsellor_email || "",
      };
    });

    const mentorship = rawMentorship.filter(inScope).map((event) => ({
      cohort: optionsOf(event.cohort, ["ix_x", "xi_xii", "college", "mixed"], "mixed"),
      institution: event.institution || "Not recorded",
      district: event.district || "East Khasi Hills",
      block: event.block || "Not recorded",
      status: event.status || "planned",
      event_date: dayOf(event.event_date) || dayOf(event.created_date),
      participants_planned: Number(event.participants_planned) || 0,
      participants_attended: Number(event.participants_attended) || 0,
    }));

    const programmes = rawProgrammes.filter((programme) =>
      allowedDistricts.has(programme.district || "East Khasi Hills"),
    ).map((programme) => ({
      name: programme.name || "Programme",
      district: programme.district || "East Khasi Hills",
      cohort: programme.cohort || "",
      students_target: Number(programme.students_target) || 0,
      students_enrolled: Number(programme.students_enrolled) || 0,
      status: programme.status || "active",
      start_date: dayOf(programme.start_date),
      end_date: dayOf(programme.end_date),
    }));

    // Operational records are reduced to what a client may see: category, status and
    // counts. Subject lines, resolution notes and case descriptions never leave the
    // server.
    const tickets = rawTickets.filter(inScope).map((ticket) => {
      const meta = institutionMeta.get(ticket.institution) || {};
      return {
        source: optionsOf(ticket.source, ["student", "institution", "career_cell", "other"], "other"),
        institution: ticket.institution || "Not recorded",
        district: meta.district || "East Khasi Hills",
        block: meta.block || "Not recorded",
        status: ticket.status || "received",
        priority: ticket.priority || "routine",
        received_date: dayOf(ticket.received_date) || dayOf(ticket.created_date),
        closed_on: dayOf(ticket.closed_on),
        counselling_referral: Boolean(ticket.counselling_referral),
        career_cell_referral: Boolean(ticket.career_cell_referral),
        assigned: Boolean(ticket.responsible_person || ticket.assigned_to),
      };
    });

    const deliverables = rawDeliverables
      .map((row) => ({
        id: row.deliverable_id || row.id,
        title: row.title || "Deliverable",
        description: row.description || "",
        planned_date: dayOf(row.planned_date),
        actual_date: dayOf(row.actual_date),
        responsible: row.responsible || "",
        status: row.status || "not_started",
        completion: Number(row.completion_percent) || 0,
        acceptance: row.acceptance_status || "pending",
        evidence: row.evidence || "",
        period: row.reporting_period || "",
        last_updated: dayOf(row.last_updated) || dayOf(row.updated_date),
      }))
      .sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }));

    const milestones = rawMilestones
      .map((row) => ({
        ref: row.milestone_ref || row.id,
        title: row.title || "Milestone",
        deliverable: row.deliverable_id || "",
        month: Number(row.month_index) || 0,
        planned_date: dayOf(row.planned_date),
        actual_date: dayOf(row.actual_date),
        status: row.status || "not_started",
      }))
      .sort((a, b) => (a.planned_date < b.planned_date ? -1 : 1));

    const incidents = rawIncidents
      .map((row) => ({
        ref: row.incident_ref || row.id,
        category: row.category || "other",
        reported_on: dayOf(row.reported_on),
        resolved_on: dayOf(row.resolved_on),
        status: row.status || "open",
        service: row.affected_service || "",
      }))
      .sort((a, b) => (a.reported_on < b.reported_on ? 1 : -1));

    const health =
      rawHealth
        .map((row) => ({
          period: row.period_label || "",
          uptime: Number(row.uptime_percent) || 0,
          supportTickets: Number(row.support_tickets) || 0,
          exportsSuccessful: Number(row.exports_successful) || 0,
          exportsFailed: Number(row.exports_failed) || 0,
          exportsPending: Number(row.exports_pending) || 0,
          sync: row.sync_status || "healthy",
          security: row.security_status || "verified",
          dataProtection: row.data_protection_review || "scheduled",
          lastSync: row.last_sync_at || "",
          recordedOn: dayOf(row.recorded_on),
        }))
        .sort((a, b) => (a.recordedOn < b.recordedOn ? 1 : -1))[0] || null;

    const finance = rawFinance
      .map((row) => ({
        period: row.period_label || "",
        contractValue: Number(row.contract_value) || 0,
        approvedExpenditure: Number(row.approved_expenditure) || 0,
        forecast: Number(row.forecast_expenditure) || 0,
        currency: row.currency || "INR",
        reportingDate: dayOf(row.reporting_date),
        acceptedMilestones: Number(row.accepted_milestones) || 0,
        notes: row.notes || "",
      }))
      .sort((a, b) => (a.reportingDate < b.reportingDate ? 1 : -1));

    // Export activity is limited to this representative's own downloads.
    const ownExports = rawExports.filter(
      (row) => String(row.generated_by_email || "").toLowerCase() === callerEmail,
    );
    const exportLog = {
      generated: ownExports.length,
      downloaded: ownExports.filter((row) => row.status === "downloaded").length,
      prepared: ownExports.filter((row) => row.status === "prepared").length,
      lastActivity:
        ownExports
          .map((row) => row.created_date)
          .filter(Boolean)
          .sort()
          .slice(-1)[0] || "",
    };

    // Data-quality counts are computed where the identifying fields live, so the
    // browser only ever receives the totals.
    const quality = (() => {
      const emails = new Map();
      const names = new Map();
      inScopeStudents.forEach((student) => {
        const email = String(student.email || "").trim().toLowerCase();
        if (email) emails.set(email, (emails.get(email) || 0) + 1);
        const name = String(student.full_name || "").trim().toLowerCase();
        if (name) {
          const key = `${name}|${String(student.school || "").trim().toLowerCase()}`;
          names.set(key, (names.get(key) || 0) + 1);
        }
      });
      return {
        duplicateEmails: [...emails.values()].filter((count) => count > 1).length,
        duplicateNames: [...names.values()].filter((count) => count > 1).length,
        incomplete: inScopeStudents.filter(
          (student) => !student.school || !student.grade || !student.date_of_birth || !student.cohort,
        ).length,
      };
    })();

    const districts = [...new Set(students.map((student) => student.district))].sort();

    return {
      generated_at: new Date().toISOString(),
      scope: {
        programme: "EKH-IYEP",
        programme_name: "East Khasi Hills District Integrated Youth Empowerment Programme",
        districts,
        target: programmes.reduce((total, programme) => total + programme.students_target, 0),
        period_start: programmes.map((programme) => programme.start_date).filter(Boolean).sort()[0] || "",
        period_end: programmes.map((programme) => programme.end_date).filter(Boolean).sort().slice(-1)[0] || "",
      },
      permissions: {
        views: permissions.views,
        downloads: permissions.downloads,
        finance: permissions.finance,
        scope: permissions.scope,
        source: permissions.source,
        organisation: permissions.organisation || "",
      },
      students,
      assessments,
      groups,
      requests,
      guidance,
      followUps,
      mentorship,
      programmes,
      tickets,
      deliverables,
      milestones,
      incidents,
      health,
      finance,
      exportLog,
      quality,
    };
  });