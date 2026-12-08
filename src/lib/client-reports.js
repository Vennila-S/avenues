// The report catalogue and the data annexures behind every chart and figure.
// Each annexure is produced from the same model that renders the dashboards.

import { CATEGORY_LABEL, COHORT_LABEL, GENDER_LABEL, num } from "@/lib/client-model";

const pctText = (value) => `${Math.round((Number(value) || 0) * 10) / 10}%`;

const ANNEXURES = {
  indicator_register: {
    name: "Indicator register",
    description: "Every headline indicator with its value, denominator and reporting period.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "indicator", label: "Indicator" },
        { key: "value", label: "Value" },
        { key: "denominator", label: "Denominator" },
        { key: "percent", label: "Percent" },
        { key: "period", label: "Reporting period" },
        { key: "definition", label: "Definition" },
      ],
      rows: model.kpis.map((kpi) => ({
        indicator: kpi.label,
        value: kpi.value,
        denominator: kpi.denominator ?? "—",
        percent: kpi.percent != null ? pctText(kpi.percent) : "—",
        period: model.meta.period.label,
        definition: kpi.hint,
      })),
    }),
  },
  registration_status: {
    name: "Registration status",
    description: "Registration Base by verification status, with the Programme Base separated.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "status", label: "Registration status" },
        { key: "count", label: "Records" },
        { key: "percent", label: "Share of Registration Base" },
        { key: "programme_base", label: "Counted in Programme Base" },
        { key: "definition", label: "Definition" },
      ],
      rows: model.registration.byStatus.map((status) => ({
        status: status.label,
        count: status.value,
        percent: pctText(status.percent),
        programme_base: status.key === "verified" ? "Yes" : "No",
        definition: status.definition,
      })),
    }),
  },
  institution_participation: {
    name: "Institution-wise participation",
    description: "Registration, verification, assessment, counselling and pathway progress per institution.",
    level: "Institution",
    build: (model) => ({
      columns: [
        { key: "institution", label: "Institution" },
        { key: "category", label: "Institution category" },
        { key: "district", label: "District" },
        { key: "block", label: "Block" },
        { key: "registered", label: "Registered students" },
        { key: "verified", label: "Verified students" },
        { key: "assessment", label: "Assessment completion" },
        { key: "counselling", label: "Counselling participation" },
        { key: "pathway", label: "Pathway plan progress" },
        { key: "status", label: "Operational status" },
      ],
      rows: model.institutions.map((row) => ({
        institution: row.name,
        category: CATEGORY_LABEL[row.category] || row.category,
        district: row.district,
        block: row.block,
        registered: row.students,
        verified: row.verified,
        assessment: pctText(row.assessmentRate),
        counselling: pctText(row.counsellingRate),
        pathway: pctText(row.pathwayRate),
        status: row.status,
      })),
    }),
  },
  district_participation: {
    name: "District-wise participation",
    description: "Verified Programme Base by district.",
    level: "District",
    build: (model) => ({
      columns: [
        { key: "district", label: "District" },
        { key: "students", label: "Verified students" },
        { key: "percent", label: "Share of Programme Base" },
      ],
      rows: model.coverage.byDistrict.map((row) => ({
        district: row.label,
        students: row.value,
        percent: pctText(row.percent),
      })),
    }),
  },
  block_participation: {
    name: "Block-wise participation",
    description: "Verified Programme Base by block.",
    level: "Block",
    build: (model) => ({
      columns: [
        { key: "block", label: "Block" },
        { key: "students", label: "Verified students" },
        { key: "percent", label: "Share of Programme Base" },
      ],
      rows: model.coverage.byBlock.map((row) => ({
        block: row.label,
        students: row.value,
        percent: pctText(row.percent),
      })),
    }),
  },
  class_participation: {
    name: "Class-wise participation",
    description: "Verified Programme Base by class or year of study.",
    level: "Class",
    build: (model) => ({
      columns: [
        { key: "class_year", label: "Class / year" },
        { key: "students", label: "Verified students" },
        { key: "percent", label: "Share of Programme Base" },
      ],
      rows: model.coverage.byClass.map((row) => ({
        class_year: row.label,
        students: row.value,
        percent: pctText(row.percent),
      })),
    }),
  },
  gender_participation: {
    name: "Gender distribution",
    description: "Verified Programme Base by gender. Small groups are suppressed.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "gender", label: "Gender" },
        { key: "students", label: "Verified students" },
        { key: "percent", label: "Share of Programme Base" },
      ],
      rows: model.coverage.byGender.map((row) => ({
        gender: GENDER_LABEL[row.key] || row.label,
        students: row.display,
        percent: pctText(row.percent),
      })),
    }),
  },
  age_participation: {
    name: "Age group distribution",
    description: "Verified Programme Base by age group. Small groups are suppressed.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "age_group", label: "Age group" },
        { key: "students", label: "Verified students" },
        { key: "percent", label: "Share of Programme Base" },
      ],
      rows: model.coverage.byAge.map((row) => ({
        age_group: row.label,
        students: row.display,
        percent: pctText(row.percent),
      })),
    }),
  },
  category_participation: {
    name: "Institution category distribution",
    description: "Verified Programme Base by institution category.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "category", label: "Institution category" },
        { key: "students", label: "Verified students" },
        { key: "percent", label: "Share of Programme Base" },
      ],
      rows: model.coverage.byCategory.map((row) => ({
        category: row.label,
        students: row.value,
        percent: pctText(row.percent),
      })),
    }),
  },
  cohort_participation: {
    name: "Cohort distribution",
    description: "Verified Programme Base by student cohort.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "cohort", label: "Cohort" },
        { key: "students", label: "Verified students" },
        { key: "percent", label: "Share of Programme Base" },
      ],
      rows: model.coverage.byCohort.map((row) => ({
        cohort: COHORT_LABEL[row.key] || row.label,
        students: row.value,
        percent: pctText(row.percent),
      })),
    }),
  },
  assessment_completion: {
    name: "Assessment completion by institution",
    description: "Eligible students, assessments assigned, completed and pending.",
    level: "Institution",
    build: (model) => ({
      columns: [
        { key: "institution", label: "Institution" },
        { key: "eligible", label: "Eligible students" },
        { key: "assigned", label: "Assessments assigned" },
        { key: "completed", label: "Assessments completed" },
        { key: "pending", label: "Assessments pending" },
        { key: "rate", label: "Completion rate" },
      ],
      rows: model.assessment.institutionRows.map((row) => ({
        institution: row.institution,
        eligible: row.eligible,
        assigned: row.assigned,
        completed: row.completed,
        pending: row.pending,
        rate: pctText(row.rate),
      })),
    }),
  },
  assessment_pending: {
    name: "Pending assessment report",
    description: "Institutions and classes with assessments still outstanding.",
    level: "Institution",
    build: (model) => ({
      columns: [
        { key: "institution", label: "Institution" },
        { key: "eligible", label: "Eligible students" },
        { key: "assigned", label: "Assigned" },
        { key: "completed", label: "Completed" },
        { key: "pending", label: "Pending" },
        { key: "rate", label: "Completion rate" },
      ],
      rows: model.assessment.institutionRows
        .filter((row) => row.pending > 0)
        .map((row) => ({
          institution: row.institution,
          eligible: row.eligible,
          assigned: row.assigned,
          completed: row.completed,
          pending: row.pending,
          rate: pctText(row.rate),
        })),
    }),
  },
  interest_distribution: {
    name: "Career interest distribution",
    description: "Aggregate RIASEC interest categories for verified students.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "category", label: "Career interest category" },
        { key: "students", label: "Students" },
        { key: "percent", label: "Share of assessed students" },
      ],
      rows: model.profiles.interest.map((row) => ({
        category: row.label,
        students: row.value,
        percent: pctText(row.percent),
      })),
    }),
  },
  aptitude_distribution: {
    name: "Aptitude profile distribution",
    description: "Strongest recorded aptitude ability across completed assessments.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "ability", label: "Aptitude ability" },
        { key: "students", label: "Students" },
        { key: "percent", label: "Share of completed assessments" },
      ],
      rows: model.profiles.aptitude.map((row) => ({
        ability: row.label,
        students: row.value,
        percent: pctText(row.percent),
      })),
    }),
  },
  ability_averages: {
    name: "Aptitude ability averages",
    description: "Mean score per ability across completed assessments.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "ability", label: "Ability" },
        { key: "average", label: "Mean score" },
        { key: "sample", label: "Assessments scored" },
      ],
      rows: model.profiles.abilities.map((row) => ({
        ability: row.label,
        average: row.value,
        sample: row.sample,
      })),
    }),
  },
  personality_distribution: {
    name: "Personality preference distribution",
    description: "Aggregate personality preference classification.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "type", label: "Personality classification" },
        { key: "students", label: "Students" },
        { key: "percent", label: "Share of completed assessments" },
      ],
      rows: model.profiles.personality.map((row) => ({
        type: row.label,
        students: row.value,
        percent: pctText(row.percent),
      })),
    }),
  },
  profile_categorisation: {
    name: "Profile-based categorisation and grouping",
    description: "Profile categories, students categorised and profile-based group formation.",
    level: "Institution",
    build: (model) => ({
      columns: [
        { key: "institution", label: "Institution" },
        { key: "groups", label: "Profile-based groups" },
        { key: "assigned", label: "Students assigned" },
        { key: "unassigned", label: "Eligible students unassigned" },
      ],
      rows: model.profiles.grouping.byInstitution.map((row) => ({
        institution: row.institution,
        groups: row.groups,
        assigned: row.assigned,
        unassigned: row.unassigned,
      })),
    }),
  },
  group_sessions: {
    name: "Group counselling sessions",
    description: "Group sessions with attendance, excluding discussion notes.",
    level: "Session",
    build: (model) => ({
      columns: [
        { key: "group", label: "Group ID" },
        { key: "institution", label: "Institution" },
        { key: "cohort", label: "Cohort" },
        { key: "students", label: "Students" },
        { key: "date", label: "Scheduled date" },
        { key: "status", label: "Status" },
        { key: "attendance", label: "Attendance" },
        { key: "attendance_rate", label: "Attendance rate" },
        { key: "documentation", label: "Documentation" },
      ],
      rows: model.counselling.groupRows.map((row) => ({
        group: row.group_ref,
        institution: row.institution,
        cohort: row.cohortLabel,
        students: row.member_count,
        date: row.scheduled_date,
        status: row.statusLabel,
        attendance: row.attendanceSummary,
        attendance_rate: pctText(row.attendancePercent),
        documentation: row.documentation_status === "submitted" ? "Submitted" : "Pending",
      })),
    }),
  },
  individual_requests: {
    name: "Individual guidance activity",
    description: "Aggregate request and referral activity. No case notes are included.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "status", label: "Request status" },
        { key: "count", label: "Requests" },
        { key: "percent", label: "Share of requests" },
      ],
      rows: model.counselling.requests.byStatus.map((row) => ({
        status: row.label,
        count: row.value,
        percent: pctText(row.percent),
      })),
    }),
  },
  counsellor_activity: {
    name: "Counsellor activity summary",
    description: "Operational delivery metrics by institution.",
    level: "Institution",
    build: (model) => ({
      columns: [
        { key: "institution", label: "Institution" },
        { key: "group_sessions", label: "Group sessions completed" },
        { key: "individual_sessions", label: "Individual sessions completed" },
        { key: "requests", label: "Requests processed" },
        { key: "follow_ups", label: "Follow-ups closed" },
        { key: "reached", label: "Students reached" },
      ],
      rows: model.counselling.counsellors.map((row) => ({
        institution: row.name,
        group_sessions: row.groupSessions,
        individual_sessions: row.sessions,
        requests: row.requests,
        follow_ups: row.followUps,
        reached: row.reached,
      })),
    }),
  },
  engagement_followups: {
    name: "Student engagement and follow-up status",
    description: "Engagement indicators and follow-up queue by status.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "measure", label: "Measure" },
        { key: "value", label: "Value" },
        { key: "basis", label: "Basis" },
      ],
      rows: [
        { measure: "Assessment reports opened", value: model.counselling.engagement.reportViewed, basis: "Verified Programme Base" },
        { measure: "Report access rate", value: pctText(model.counselling.engagement.reportViewedRate), basis: "Verified Programme Base" },
        { measure: "Actively engaged students", value: model.counselling.engagement.active, basis: "Verified Programme Base" },
        { measure: "Low engagement students", value: model.counselling.engagement.low, basis: "Verified Programme Base" },
        { measure: "Dormant students", value: model.counselling.engagement.dormant, basis: "Verified Programme Base" },
        { measure: "Counselling participation", value: model.counselling.engagement.participation, basis: "Distinct verified students" },
        { measure: "Open follow-ups", value: model.counselling.followUps.open, basis: "Follow-up records in period" },
        { measure: "Overdue follow-ups", value: model.counselling.followUps.overdue, basis: "Follow-up records in period" },
        { measure: "Closed follow-ups", value: model.counselling.followUps.closed, basis: "Follow-up records in period" },
      ],
    }),
  },
  pathway_status: {
    name: "Career pathway plan progress",
    description: "Pathway planning indicators for eligible students.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "stage", label: "Pathway stage" },
        { key: "count", label: "Count" },
        { key: "denominator", label: "Eligible students" },
      ],
      rows: [
        { stage: "Students eligible for pathway planning", count: model.impact.pathway.eligible, denominator: model.impact.pathway.eligible },
        { stage: "Plans generated", count: model.impact.pathway.generated, denominator: model.impact.pathway.eligible },
        { stage: "Plans shared", count: model.impact.pathway.shared, denominator: model.impact.pathway.generated },
        { stage: "Plans acknowledged", count: model.impact.pathway.acknowledged, denominator: model.impact.pathway.generated },
        { stage: "Actions started", count: model.impact.pathway.actionsStarted, denominator: model.impact.pathway.generated },
        { stage: "Actions in progress", count: model.impact.pathway.actionsInProgress, denominator: model.impact.pathway.generated },
        { stage: "Actions completed", count: model.impact.pathway.actionsCompleted, denominator: model.impact.pathway.generated },
      ],
    }),
  },
  pathway_options: {
    name: "Courses and opportunities recommended",
    description: "Courses and opportunities named in generated pathway plans.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "option", label: "Course or opportunity" },
        { key: "plans", label: "Plans recommending it" },
      ],
      rows: model.impact.pathway.options.map((row) => ({ option: row.label, plans: row.value })),
    }),
  },
  monthly_series: {
    name: "Monthly programme series",
    description: "Monthly registration, verification, assessment, counselling and plan activity.",
    level: "Month",
    build: (model) => ({
      columns: [
        { key: "month", label: "Month" },
        { key: "registrations", label: "Registrations" },
        { key: "verifications", label: "Verifications" },
        { key: "assessments", label: "Assessments completed" },
        { key: "groups", label: "Group sessions" },
        { key: "requests", label: "Guidance requests" },
        { key: "plans", label: "Pathway plans" },
        { key: "attendance", label: "Student attendances" },
      ],
      rows: model.monthly.map((row) => ({ ...row, label: row.label })),
    }),
  },
  programme_outcomes: {
    name: "Programme outcomes summary",
    description: "Outputs, participation and short-term outcomes, with longer-term evidence status.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "group", label: "Outcome group" },
        { key: "measure", label: "Measure" },
        { key: "value", label: "Value" },
      ],
      rows: [
        ...model.impact.outputs.map((row) => ({ group: "Programme output", measure: row.label, value: row.value })),
        ...model.impact.participation.map((row) => ({ group: "Student participation", measure: row.label, value: row.value })),
        ...model.impact.shortTerm.map((row) => ({ group: "Short-term outcome", measure: row.label, value: row.value })),
        { group: "Longer-term outcome", measure: "Progression evidence recorded", value: "Not recorded" },
      ],
    }),
  },
  verification_progress: {
    name: "Verification progress",
    description: "Registration Base against the verified Programme Base.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "measure", label: "Measure" },
        { key: "value", label: "Value" },
        { key: "percent", label: "Share of Registration Base" },
      ],
      rows: [
        { measure: "Registration Base", value: model.registration.base, percent: "100%" },
        { measure: "Verified Programme Base", value: model.registration.verified, percent: pctText(model.registration.verificationRate) },
        { measure: "Pending verification", value: model.registration.pending, percent: pctText((model.registration.pending / (model.registration.base || 1)) * 100) },
        { measure: "Returned for correction", value: model.registration.returned, percent: pctText((model.registration.returned / (model.registration.base || 1)) * 100) },
        { measure: "Recorded exceptions", value: model.registration.exceptions, percent: pctText((model.registration.exceptions / (model.registration.base || 1)) * 100) },
      ],
    }),
  },
};

Object.assign(ANNEXURES, {
  mentorship_events: {
    name: "Mentorship and career exposure events",
    description: "Recorded events against the twelve-event programme target.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "event_date", label: "Event date" },
        { key: "institution", label: "Institution" },
        { key: "district", label: "District" },
        { key: "cohort", label: "Cohort" },
        { key: "status", label: "Status" },
        { key: "invited", label: "Students invited" },
        { key: "attended", label: "Students attended" },
        { key: "attendance", label: "Attendance %" },
      ],
      rows: (model.mentorship.rows || []).map((row) => ({
        event_date: row.event_date,
        institution: row.institution,
        district: row.district,
        cohort: row.cohortLabel,
        status: row.statusLabel,
        invited: row.participants_planned,
        attended: row.participants_attended,
        attendance: row.attendanceRate,
      })),
    }),
  },
  helpdesk_summary: {
    name: "Career Cell and helpdesk summary",
    description: "Ticket and referral position by institution. No case descriptions.",
    level: "Programme",
    build: (model) => {
      const map = new Map();
      (model.helpdesk.rows || []).forEach((row) => {
        if (!map.has(row.institution)) {
          map.set(row.institution, { institution: row.institution, received: 0, resolved: 0, pending: 0, referrals: 0 });
        }
        const target = map.get(row.institution);
        target.received += 1;
        if (row.status === "resolved") target.resolved += 1;
        else target.pending += 1;
        if (row.counselling_referral || row.career_cell_referral) target.referrals += 1;
      });
      return {
        columns: [
          { key: "institution", label: "Institution" },
          { key: "received", label: "Received" },
          { key: "resolved", label: "Resolved" },
          { key: "pending", label: "Pending" },
          { key: "referrals", label: "Referrals" },
        ],
        rows: [...map.values()],
      };
    },
  },
  staffing_summary: {
    name: "Counsellor staffing and utilisation",
    description: "Aggregated counsellor workload by reference.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "ref", label: "Counsellor reference" },
        { key: "institutions", label: "Assigned institution" },
        { key: "students", label: "Assigned students" },
        { key: "planned", label: "Sessions planned" },
        { key: "completed", label: "Sessions completed" },
        { key: "pending", label: "Pending activities" },
        { key: "availability", label: "Availability" },
      ],
      rows: model.staffing.rows || [],
    }),
  },
  equity_language: {
    name: "Language and accessibility coverage",
    description: "Students by preferred language with assessment and guidance coverage.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "language", label: "Preferred language" },
        { key: "students", label: "Students" },
        { key: "share", label: "Share of programme base %" },
        { key: "required", label: "Support required" },
        { key: "arranged", label: "Support arranged" },
      ],
      rows: (model.equity.language.buckets || []).map((row) => ({
        language: row.label,
        students: row.value,
        share: row.percent,
        required: model.equity.accessibility.required,
        arranged: model.equity.accessibility.arranged,
      })),
    }),
  },
  governance_deliverables: {
    name: "Deliverables and milestones",
    description: "Contractual deliverables D1–D7 with status, acceptance and milestones.",
    level: "Programme",
    build: (model) => ({
      columns: [
        { key: "id", label: "Deliverable ID" },
        { key: "title", label: "Deliverable" },
        { key: "planned", label: "Planned date" },
        { key: "actual", label: "Actual date" },
        { key: "status", label: "Status" },
        { key: "completion", label: "Completion %" },
        { key: "acceptance", label: "Acceptance" },
      ],
      rows: (model.governance.deliverables.rows || []).map((row) => ({
        id: row.id,
        title: row.title,
        planned: row.planned_date,
        actual: row.actual_date,
        status: row.status,
        completion: row.completion,
        acceptance: row.acceptance,
      })),
    }),
  },
});

export function buildAnnexure(key, model) {
  const definition = ANNEXURES[key];
  if (!definition) return null;
  const built = definition.build(model);
  return {
    key,
    name: definition.name,
    description: definition.description,
    level: definition.level,
    columns: built.columns,
    rows: built.rows,
  };
}

export const REPORT_CATEGORIES = [
  { key: "all", label: "All reports" },
  { key: "registration", label: "Registration & verification" },
  { key: "participation", label: "Institutions & participation" },
  { key: "assessment", label: "Assessment" },
  { key: "counselling", label: "Counselling" },
  { key: "progress", label: "Student progress" },
  { key: "consolidated", label: "Consolidated" },
];

export const REPORTS = [
  {
    key: "impact",
    name: "Overall Programme Impact Report",
    category: "consolidated",
    description:
      "Infographic-style programme report: reach, verification, participation, assessment, counselling, pathway progress and recorded outcomes.",
    annexures: [
      "indicator_register",
      "institution_participation",
      "district_participation",
      "gender_participation",
      "age_participation",
      "assessment_completion",
      "interest_distribution",
      "aptitude_distribution",
      "group_sessions",
      "pathway_status",
      "programme_outcomes",
    ],
    featured: true,
  },
  {
    key: "registration_base",
    name: "Student Registration Report",
    category: "registration",
    description: "Every successfully submitted registration with status, institution and cohort.",
    annexures: ["registration_status", "institution_participation", "class_participation", "cohort_participation"],
  },
  {
    key: "programme_base",
    name: "Programme Base Report",
    category: "registration",
    description: "Verified eligible students only — the Programme Base used across every indicator.",
    annexures: ["verification_progress", "institution_participation", "class_participation", "cohort_participation"],
  },
  {
    key: "verification_progress",
    name: "Verification Progress Report",
    category: "registration",
    description: "Registration Base against the verified Programme Base, with pending and returned records.",
    annexures: ["verification_progress", "registration_status", "institution_participation"],
  },
  {
    key: "institution_participation",
    name: "Institution-wise Report",
    category: "participation",
    description: "Institution-level registration, verification, assessment, counselling and pathway progress.",
    annexures: ["institution_participation", "assessment_completion"],
  },
  {
    key: "district_participation",
    name: "District-wise Report",
    category: "participation",
    description: "Verified participation by district.",
    annexures: ["district_participation", "institution_participation"],
  },
  {
    key: "block_participation",
    name: "Block-wise Report",
    category: "participation",
    description: "Verified participation by block.",
    annexures: ["block_participation", "institution_participation"],
  },
  {
    key: "class_participation",
    name: "Class-wise Report",
    category: "participation",
    description: "Verified participation by class or year of study.",
    annexures: ["class_participation", "cohort_participation"],
  },
  {
    key: "demographics",
    name: "Gender and Age Group Report",
    category: "participation",
    description: "Aggregate demographic distribution of the verified Programme Base.",
    annexures: ["gender_participation", "age_participation", "category_participation"],
  },
  {
    key: "assessment_completion",
    name: "Assessment Completion Report",
    category: "assessment",
    description: "Assessments assigned, completed and pending, with completion rates.",
    annexures: ["assessment_completion", "indicator_register"],
  },
  {
    key: "assessment_pending",
    name: "Pending Assessment Report",
    category: "assessment",
    description: "Institutions with outstanding assessments and their eligible student counts.",
    annexures: ["assessment_pending"],
  },
  {
    key: "profile_categorisation",
    name: "Psychometric Profile Categorisation Report",
    category: "assessment",
    description: "Aggregate career interest, aptitude and personality distributions.",
    annexures: ["interest_distribution", "aptitude_distribution", "personality_distribution", "ability_averages"],
  },
  {
    key: "group_counselling",
    name: "Group Counselling Summary",
    category: "counselling",
    description: "Group sessions with attendance and documentation status — no discussion notes.",
    annexures: ["group_sessions", "counsellor_activity"],
  },
  {
    key: "individual_counselling",
    name: "Individual Counselling Activity Summary",
    category: "counselling",
    description: "Aggregate request, referral and completion activity. No case notes or case histories.",
    annexures: ["individual_requests", "counsellor_activity"],
  },
  {
    key: "counsellor_activity",
    name: "Counsellor Activity Report",
    category: "counselling",
    description: "Operational delivery metrics by institution.",
    annexures: ["counsellor_activity", "group_sessions"],
  },
  {
    key: "engagement",
    name: "Student Engagement Report",
    category: "counselling",
    description: "Report access, participation and follow-up status.",
    annexures: ["engagement_followups"],
  },
  {
    key: "pathway_status",
    name: "Pathway Plan Status Report",
    category: "progress",
    description: "Plans generated, shared, acknowledged and actions started.",
    annexures: ["pathway_status", "pathway_options"],
  },
  {
    key: "outcomes",
    name: "Recorded Outcomes Report",
    category: "progress",
    description: "Outputs, participation and short-term outcomes with longer-term evidence status.",
    annexures: ["programme_outcomes", "pathway_status"],
  },
  {
    key: "student_level",
    name: "Identifiable Student Progress Report",
    category: "progress",
    description:
      "Student-level records with identifiable details. Available only under a separately assigned permission.",
    annexures: [],
    restricted: true,
  },
  {
    key: "monthly",
    name: "Monthly Programme Report",
    category: "consolidated",
    description: "Monthly registration, verification, assessment, counselling and plan activity.",
    annexures: ["monthly_series", "indicator_register"],
  },
  {
    key: "quarterly",
    name: "Quarterly Programme Report",
    category: "consolidated",
    description: "Quarterly progress across every programme workstream.",
    annexures: ["monthly_series", "indicator_register", "institution_participation"],
  },
  {
    key: "overall_progress",
    name: "Overall Programme Progress Report",
    category: "consolidated",
    description: "Consolidated delivery progress across all monitored workstreams.",
    annexures: ["indicator_register", "institution_participation", "assessment_completion", "counsellor_activity"],
  },
];

REPORTS.push(
  {
    key: "mentorship",
    name: "Mentorship & Career Exposure Report",
    category: "counselling",
    description: "Events delivered against the twelve-event target, with participation and recorded follow-through.",
    annexures: ["mentorship_events"],
  },
  {
    key: "helpdesk",
    name: "Career Cell & Helpdesk Report",
    category: "counselling",
    description: "Tickets received, resolved and pending, with referral tracking by institution.",
    annexures: ["helpdesk_summary"],
  },
  {
    key: "staffing",
    name: "Counsellor Staffing Report",
    category: "counselling",
    description: "Counsellor coverage, workload and availability by reference.",
    annexures: ["staffing_summary"],
  },
  {
    key: "equity_access",
    name: "Equity, Language & Access Report",
    category: "participation",
    description: "Language coverage and accessibility arrangements across the programme base.",
    annexures: ["equity_language", "gender_participation", "age_participation"],
  },
  {
    key: "governance",
    name: "Deliverables & Governance Report",
    category: "consolidated",
    description: "Contractual deliverables, acceptance status and milestone position.",
    annexures: ["governance_deliverables", "indicator_register"],
  },
);

export function reportByKey(key) {
  return REPORTS.find((report) => report.key === key) || REPORTS[0];
}

export function annexuresForReport(report, model) {
  return report.annexures.map((key) => buildAnnexure(key, model)).filter(Boolean);
}

export function reportSummaryRows(model) {
  return model.kpis.slice(0, 8).map((kpi) => ({
    indicator: kpi.label,
    value: num(kpi.value),
    denominator: kpi.denominator ? num(kpi.denominator) : "—",
    percent: kpi.percent != null ? `${kpi.percent}%` : "—",
  }));
}