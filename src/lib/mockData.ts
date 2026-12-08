/**
 * Local demonstration data for EKH-IYEP (multi-district sample for overall admin/counsellor demos).
 * Used when there is no Base44 backend session — role-based login / Next.js local demos.
 *
 * Student career_report fields are shared across every role — never fork per-role copies.
 */

import {
  CAREER_CLUSTERS,
  CLASS_11_12_STREAMS,
  buildDemoCareerReport,
  gradeBandFromGrade,
  streamExplorationOptions,
  subjectExplorationOptions,
  topClusterPathwayPlans,
} from "@/lib/careerReport";

const today = () => new Date().toISOString().slice(0, 10);
const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const iso = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString();
};

const DEMO_COUNSELLOR = "counsellor@demo.avenues.local";

const SCHOOLS = [
  {
    name: "Government Girls Higher Secondary School, Shillong",
    district: "East Khasi Hills",
    block: "Shillong Urban",
    category: "government",
  },
  {
    name: "St. Edmund's Higher Secondary School",
    district: "East Khasi Hills",
    block: "Shillong Urban",
    category: "private",
  },
  {
    name: "Mylliem Higher Secondary School",
    district: "East Khasi Hills",
    block: "Mylliem",
    category: "government",
  },
  {
    name: "Mawphlang Secondary School",
    district: "East Khasi Hills",
    block: "Mawphlang",
    category: "government_aided",
  },
  {
    name: "Pynursla Government Higher Secondary School",
    district: "East Khasi Hills",
    block: "Pynursla",
    category: "government",
  },
  {
    name: "Lady Keane College",
    district: "East Khasi Hills",
    block: "Shillong Urban",
    category: "government",
  },
  {
    name: "Nongpoh Government Higher Secondary School",
    district: "Ri Bhoi",
    block: "Umling",
    category: "government",
  },
  {
    name: "Jowai Government Girls Higher Secondary School",
    district: "West Jaintia Hills",
    block: "Jowai",
    category: "government",
  },
  {
    name: "Tura Government Higher Secondary School",
    district: "West Garo Hills",
    block: "Tura",
    category: "government",
  },
  {
    name: "Williamnagar Government Higher Secondary School",
    district: "East Garo Hills",
    block: "Samanda",
    category: "government",
  },
];

const NAMES = [
  ["Banri", "Khongwir"],
  ["Daphisha", "Lyngdoh"],
  ["Baiamonlang", "Syiem"],
  ["Larisa", "Nongrum"],
  ["Pynshai", "Marbaniang"],
  ["Rida", "Dkhar"],
  ["Wandashisha", "Kharumnuid"],
  ["Kitbok", "Nongkhlaw"],
  ["Badashisha", "Wahlang"],
  ["Emika", "Rynjah"],
  ["Phiralin", "Lyngkhoi"],
  ["Balawan", "Sohkhlet"],
  ["Iadalang", "Kharkongor"],
  ["Ribha", "Kurbah"],
  ["Saphira", "Mylliem"],
  ["Tiewkor", "Nongbri"],
  ["Unique", "Lyngdoh"],
  ["Valarie", "Kharkongor"],
  ["Wansalan", "Nongbet"],
  ["Yarisa", "Dkhar"],
  ["Aibanshan", "Syiemlieh"],
  ["Banteilang", "Khongjee"],
  ["Chandrika", "Passah"],
  ["Darilin", "Marbaniang"],
];

/** DBDA-style eight aptitudes (matches client ABILITY_ORDER / career report). */
const APTITUDES = [
  "numerical",
  "verbal",
  "spatial",
  "clerical",
  "closure",
  "psychomotor",
  "reasoning",
  "mechanical",
];

function aptitudeScoresFor(index) {
  const scores = {
    numerical: 50 + (index % 45),
    verbal: 55 + (index % 40),
    spatial: 48 + (index % 42),
    clerical: 46 + (index % 41),
    closure: 49 + (index % 39),
    psychomotor: 44 + (index % 43),
    reasoning: 52 + (index % 38),
    mechanical: 47 + (index % 40),
  };
  const top = [...APTITUDES].sort((a, b) => scores[b] - scores[a])[0];
  const aptitude_scores = APTITUDES.map((key) => `${key}=${scores[key]}`).join(";");
  return { ...scores, aptitude_top: top, aptitude_scores };
}
const GRADES = [
  { grade: "Class IX", cohort: "ix_x" },
  { grade: "Class X", cohort: "ix_x" },
  { grade: "Class XI", cohort: "xi_xii" },
  { grade: "Class XII", cohort: "xi_xii" },
  { grade: "B.A 1st year", cohort: "college" },
  { grade: "B.Sc 2nd year", cohort: "college" },
];

function qualityFor(index) {
  if (index % 11 === 0) return { status: "duplicate", missing: [], issues: [{ code: "duplicate_ref", label: "Duplicate student reference" }], corrections: 0, reverification: false, last_correction: "" };
  if (index % 9 === 0) return { status: "missing", missing: ["Date of birth"], issues: [], corrections: 0, reverification: false, last_correction: "" };
  if (index % 7 === 0) return { status: "reverification", missing: [], issues: [], corrections: 2, reverification: true, last_correction: daysFromNow(-3) };
  if (index % 5 === 0) return { status: "incorrect", missing: [], issues: [{ code: "block_mismatch", label: "Block does not match institution" }], corrections: 0, reverification: false, last_correction: "" };
  if (index % 4 === 0) return { status: "correction_completed", missing: [], issues: [], corrections: 1, reverification: false, last_correction: daysFromNow(-10) };
  if (index % 3 === 0) return { status: "needs_review", missing: [], issues: [], corrections: 0, reverification: false, last_correction: "" };
  return { status: "verified", missing: [], issues: [], corrections: 0, reverification: false, last_correction: "" };
}

function registrationFor(index) {
  if (index % 11 === 0) return "exception";
  if (index % 8 === 0) return "returned";
  if (index % 6 === 0) return "pending_verification";
  if (index % 5 === 0) return "submitted";
  return "verified";
}

function verificationMeta(status) {
  if (status === "verified") return { key: "verified", label: "Verified", tone: "positive" };
  if (status === "pending_verification") return { key: "under_review", label: "Under M&E review", tone: "info" };
  if (status === "returned") return { key: "returned", label: "Returned for correction", tone: "caution" };
  if (status === "exception") return { key: "exception", label: "Registration exception", tone: "critical" };
  return { key: "pending", label: "Pending verification", tone: "neutral" };
}

function assessmentStatusFor(index) {
  if (index % 6 === 0) return "not_assigned";
  if (index % 5 === 0) return "assigned";
  if (index % 4 === 0) return "reviewed";
  return "completed";
}

/** Raw entity-shaped students (counsellor / Base44 entity API). */
export function buildMockStudents(counsellorEmail = DEMO_COUNSELLOR) {
  return NAMES.map(([first, last], index) => {
    const school = SCHOOLS[index % SCHOOLS.length];
    const { grade, cohort } = GRADES[index % GRADES.length];
    const gender = index % 3 === 0 ? "male" : index % 7 === 0 ? "other" : "female";
    const year = 2006 + (index % 8);
    const ref = `EKH-2026-${String(index + 1).padStart(3, "0")}`;
    const email = `${first.toLowerCase()}.${last.toLowerCase()}@student.demo`;
    const registration_status = registrationFor(index);
    const assessment_status = assessmentStatusFor(index);
    const gradeBand = cohort === "ix_x" ? "class_9_10" : cohort === "xi_xii" ? "class_11_12" : "college";
    // Shared career report for every role — same student profile everywhere.
    const career_report = buildDemoCareerReport(index, gradeBand);
    const topCluster = career_report.clusterScores[0];
    const streamDef =
      cohort === "xi_xii"
        ? CLASS_11_12_STREAMS[index % CLASS_11_12_STREAMS.length]
        : null;
    const stream_key =
      career_report.recommendedStreamKey === "arts_humanities"
        ? "arts"
        : streamDef?.key || (cohort === "xi_xii" ? "arts" : "");

    return {
      id: `stu-${index + 1}`,
      student_ref: ref,
      full_name: `${first} ${last}`,
      email,
      phone: `98${String(10000000 + index * 137).slice(0, 8)}`,
      school: school.name,
      district: school.district,
      block: school.block,
      institution_category: school.category,
      grade,
      cohort,
      grade_band: gradeBandFromGrade(grade),
      stream: streamDef?.label || (cohort === "xi_xii" ? "Class 11/12 Arts" : ""),
      stream_key,
      gender,
      date_of_birth: `${year}-0${(index % 9) + 1}-${String((index % 27) + 1).padStart(2, "0")}`,
      registration_status,
      registered_on: daysFromNow(-(40 - (index % 30))),
      verified_on: registration_status === "verified" ? daysFromNow(-(20 - (index % 15))) : "",
      status: "active",
      assessment_status,
      group_status: index % 3 === 0 ? "assigned" : index % 4 === 0 ? "completed" : "not_assigned",
      referral_status: index % 5 === 0 ? "requested" : index % 7 === 0 ? "scheduled" : "none",
      pathway_status: index % 6 === 0 ? "shared" : index % 8 === 0 ? "in_progress" : "not_started",
      follow_up_status: index % 5 === 0 ? "open" : index % 9 === 0 ? "overdue" : "none",
      engagement_status: index % 4 === 0 ? "low" : "active",
      counsellor_email: counsellorEmail,
      interest_cluster: topCluster?.label || CAREER_CLUSTERS[index % CAREER_CLUSTERS.length].label,
      career_cluster_key: topCluster?.key || CAREER_CLUSTERS[index % CAREER_CLUSTERS.length].key,
      career_report,
      journey_stage:
        assessment_status === "reviewed"
          ? "assessment_reviewed"
          : assessment_status === "completed"
            ? "assessment_completed"
            : assessment_status === "assigned"
              ? "assessment_assigned"
              : "registered",
      report_viewed: index % 3 !== 0,
      last_activity: iso(-(index % 12)),
      created_date: iso(-(50 - index)),
      updated_date: iso(-(index % 10)),
    };
  });
}

/** Admin portal transformed student rows. */
export function buildAdminStudents(rawStudents = buildMockStudents()) {
  return rawStudents.map((student, index) => {
    const verification = verificationMeta(student.registration_status);
    const quality = qualityFor(index);
    const age = new Date().getFullYear() - Number(String(student.date_of_birth).slice(0, 4));
    let age_group = "not_recorded";
    if (age <= 14) age_group = "13-14";
    else if (age <= 16) age_group = "15-16";
    else if (age <= 18) age_group = "17-18";
    else if (age <= 21) age_group = "19-21";
    else age_group = "22+";

    return {
      id: student.id,
      ref: student.student_ref,
      name: student.full_name,
      email: student.email,
      phone: student.phone,
      institution: student.school,
      district: student.district,
      block: student.block,
      category: student.institution_category,
      gender: student.gender,
      dob: student.date_of_birth,
      age_group,
      grade: student.grade,
      cohort: student.cohort,
      grade_band: student.grade_band,
      stream: student.stream,
      stream_key: student.stream_key,
      career_cluster_key: student.career_cluster_key,
      career_report: student.career_report,
      registration_status: student.registration_status,
      registration_date: student.registered_on,
      verification: verification.key,
      verification_label: verification.label,
      verification_tone: verification.tone,
      programme_base: verification.key === "verified",
      verified_on: student.verified_on,
      assessment_status: student.assessment_status,
      assessment_completed_on: ["completed", "reviewed"].includes(student.assessment_status) ? daysFromNow(-(index % 14)) : "",
      assessment_type: "psychometric",
      report_available: ["completed", "reviewed"].includes(student.assessment_status),
      profile: student.interest_cluster,
      aptitude_top: aptitudeScoresFor(index).aptitude_top,
      counselling_status: student.referral_status === "none" ? "none" : student.referral_status,
      group_status: student.group_status,
      guidance_status: student.pathway_status === "not_started" ? "none" : "in_progress",
      pathway_status: student.pathway_status,
      follow_up_status: student.follow_up_status,
      counsellor_ref: student.counsellor_email,
      last_updated: student.updated_date,
      id_documents: [],
      quality,
    };
  });
}

export function buildMockAssessments(students = buildMockStudents()) {
  return students
    .filter((s) => ["completed", "reviewed"].includes(s.assessment_status))
    .map((student, index) => ({
      id: `asm-${index + 1}`,
      student_id: student.id,
      student_email: student.email,
      student_ref: student.student_ref,
      type: "psychometric",
      status: student.assessment_status === "reviewed" ? "completed" : "completed",
      taken_date: daysFromNow(-(index % 20 + 2)),
      completed_on: daysFromNow(-(index % 20 + 1)),
      report_available: true,
      interest_primary: student.interest_cluster,
      interest_secondary: CAREER_CLUSTERS[(index + 2) % CAREER_CLUSTERS.length].label,
      ...aptitudeScoresFor(index),
      created_date: iso(-(index % 20 + 2)),
    }));
}

export function buildMockGroups(students = buildMockStudents(), counsellorEmail = DEMO_COUNSELLOR) {
  return [
    {
      id: "grp-1",
      group_ref: "GRP-EKH-001",
      name: "Investigative explorers · Class XI",
      status: "scheduled",
      scheduled_date: daysFromNow(2),
      start_time: "10:00",
      end_time: "12:00",
      venue: "School hall",
      mode: "in_person",
      institution: SCHOOLS[1].name,
      district: "East Khasi Hills",
      block: SCHOOLS[1].block,
      cohort: "xi_xii",
      profile_theme: "Investigative",
      objective: "Profile-based career exploration from shared assessment clusters",
      purpose: "Help students understand top assessment clusters and shortlist pathway options together.",
      counsellor_email: counsellorEmail,
      counsellor_name: "Counsellor Demo",
      documentation_status: "pending",
      attendance_rate: 0,
      member_refs: students.slice(0, 6).map((s) => s.student_ref),
      topics: "Assessment clusters · stream choices · next steps",
      created_date: iso(-8),
    },
    {
      id: "grp-2",
      group_ref: "GRP-EKH-002",
      name: "Stream exploration · Class X Mylliem",
      status: "completed",
      scheduled_date: daysFromNow(-5),
      start_time: "11:30",
      end_time: "13:00",
      venue: "Classroom 4",
      mode: "in_person",
      institution: SCHOOLS[2].name,
      district: "East Khasi Hills",
      block: SCHOOLS[2].block,
      cohort: "ix_x",
      profile_theme: "Social / Artistic",
      objective: "Career awareness and subject exploration",
      purpose: "Explore Class 9–10 interest areas without locking a permanent stream.",
      counsellor_email: counsellorEmail,
      counsellor_name: "Counsellor Demo",
      documentation_status: "submitted",
      attendance_rate: 88,
      member_refs: students.slice(6, 14).map((s) => s.student_ref),
      present_refs: students.slice(6, 13).map((s) => s.student_ref),
      absent_refs: students.slice(13, 14).map((s) => s.student_ref),
      topics: "Subjects to explore · arts / commerce / science interest",
      themes: "Curiosity, communication, service",
      common_discussion: "Students compared subject affinities from their assessment reports.",
      group_notes: "Strong interest in media, language and people-facing roles.",
      recommendations: "Keep English, Social Science and one creative elective open; revisit after Class X boards.",
      next_steps: "Share stream exploration note with guardians; schedule optional follow-up for two students.",
      feedback: "Students found the assessment cluster language easy to understand.",
      created_date: iso(-20),
    },
    {
      id: "grp-3",
      group_ref: "GRP-EKH-003",
      name: "College progression clinic",
      status: "planned",
      scheduled_date: daysFromNow(7),
      start_time: "14:00",
      end_time: "15:30",
      venue: "Online",
      mode: "online",
      institution: SCHOOLS[5].name,
      district: "East Khasi Hills",
      block: SCHOOLS[5].block,
      cohort: "college",
      profile_theme: "Enterprising",
      objective: "Higher education and employment pathways from assessment results",
      counsellor_email: counsellorEmail,
      counsellor_name: "Counsellor Demo",
      documentation_status: "not_submitted",
      attendance_rate: 0,
      member_refs: students.filter((s) => s.cohort === "college").slice(0, 5).map((s) => s.student_ref),
      created_date: iso(-3),
    },
  ];
}

export function buildMockRequests(students = buildMockStudents(), counsellorEmail = DEMO_COUNSELLOR) {
  return students.slice(0, 10).map((student, index) => {
    const statuses = ["requested", "acknowledged", "scheduled", "completed", "requested", "scheduled", "under_review", "completed", "escalated", "closed"];
    const status = statuses[index];
    const top = student.career_report?.clusterScores?.[0];
    return {
      id: `req-${index + 1}`,
      request_ref: `REQ-EKH-${String(index + 1).padStart(3, "0")}`,
      student_ref: student.student_ref,
      student_name: student.full_name,
      student_id: student.id,
      institution: student.school,
      district: student.district,
      block: student.block,
      cohort: student.cohort,
      status,
      priority: index % 4 === 0 ? "urgent" : index % 3 === 0 ? "high" : "routine",
      source: index % 2 ? "student_request" : "assessment_observation",
      referral_source: index % 2 ? "student_request" : "assessment_observation",
      presenting_concern: index % 2
        ? `Career confusion after assessment — top cluster ${top?.label || "profile"} (${top?.score || "—"}%)`
        : "Subject / stream choice support from assessment affinities",
      objective: "Clarify options and next steps using the shared assessment report",
      request_date: daysFromNow(-(12 - index)),
      appointment_date: ["scheduled", "completed"].includes(status) ? daysFromNow(index % 2 ? 1 : -2) : "",
      start_time: "10:30",
      mode: index % 3 === 0 ? "online" : "in_person",
      counsellor_email: counsellorEmail,
      counsellor_name: "Counsellor Demo",
      session_notes:
        status === "completed"
          ? `Discussed assessment pathways for ${top?.label || "primary cluster"}; agreed two shortlist options and one follow-up.`
          : "",
      recommendations:
        status === "completed"
          ? (student.career_report?.pathways || []).slice(0, 2).map((p) => p.title).join("; ")
          : "",
      escalation_flag: status === "escalated",
      escalation_status: status === "escalated" ? "open" : "resolved",
      waiting_days: Math.max(0, 12 - index),
      created_date: iso(-(12 - index)),
      updated_date: iso(-(index % 5)),
    };
  });
}

export function buildMockGuidance(students = buildMockStudents(), counsellorEmail = DEMO_COUNSELLOR) {
  return students.slice(0, 8).map((student, index) => {
    const report = student.career_report || buildDemoCareerReport(index);
    const selected_pathways = topClusterPathwayPlans(report.clusterScores || [], "undecided");
    const selected_streams = streamExplorationOptions(report.streamRecommendations);
    const selected_subjects = subjectExplorationOptions(report.subjectScores);
    const pathways = selected_pathways.filter((row) => row.selected);
    return {
      id: `gdn-${index + 1}`,
      student_ref: student.student_ref,
      student_name: student.full_name,
      institution: student.school,
      cohort: student.cohort,
      kind: student.cohort === "ix_x" ? "stream_exploration" : "pathway_plan",
      status: ["draft", "shared", "acknowledged", "shared", "action_started", "in_progress", "completed", "shared"][index],
      counsellor_email: counsellorEmail,
      // Same pathways the student sees on Plan & pathway — shared across roles.
      summary: `${student.interest_cluster} pathway options discussed with student and guardian.`,
      recommended_stream: report.streamRecommendations?.find((s) => s.status === "primary")?.title || student.stream,
      backup_stream: report.streamRecommendations?.find((s) => s.status === "backup")?.title || "",
      top_clusters: (report.clusterScores || []).slice(0, 5).map((c) => c.label),
      selected_pathways,
      selected_streams,
      selected_subjects,
      pathways,
      career_report: report,
      updated_date: iso(-(index + 1)),
      updated_on: daysFromNow(-(index + 1)),
      created_date: iso(-(index + 8)),
    };
  });
}

export function buildMockFollowUps(students = buildMockStudents(), counsellorEmail = DEMO_COUNSELLOR) {
  return students.slice(0, 8).map((student, index) => ({
    id: `fu-${index + 1}`,
    student_ref: student.student_ref,
    student_name: student.full_name,
    institution: student.school,
    objective: index % 2 ? "Confirm pathway next step" : "Check assessment report understood",
    status: ["open", "due", "overdue", "awaiting_student", "closed", "open", "overdue", "closed"][index],
    due_date: daysFromNow(index - 3),
    mode: index % 2 ? "phone" : "in_person",
    counsellor_email: counsellorEmail,
    created_date: iso(-(index + 4)),
  }));
}

export function buildMockMentorship(counsellorEmail = DEMO_COUNSELLOR) {
  return [
    {
      id: "men-1",
      title: "Healthcare careers mentor circle",
      mentor_name: "Dr. Iba Lyngdoh",
      institution: SCHOOLS[0].name,
      event_date: daysFromNow(4),
      start_time: "15:00",
      mode: "in_person",
      status: "planned",
      counsellor_email: counsellorEmail,
      feedback_summary: "",
      created_date: iso(-2),
    },
    {
      id: "men-2",
      title: "Entrepreneurship clinic",
      mentor_name: "Banrilang Nongkhlaw",
      institution: SCHOOLS[5].name,
      event_date: daysFromNow(-6),
      start_time: "16:00",
      mode: "online",
      status: "completed",
      counsellor_email: counsellorEmail,
      feedback_summary: "Students valued practical examples from local enterprises.",
      created_date: iso(-12),
    },
  ];
}

export function buildMockParticipants(groups = buildMockGroups()) {
  const rows = [];
  groups.forEach((group) => {
    (group.member_refs || []).forEach((ref, index) => {
      rows.push({
        id: `gp-${group.id}-${index + 1}`,
        group_ref: group.group_ref,
        student_ref: ref,
        attendance: group.status === "completed" ? (index % 5 === 0 ? "absent" : "present") : "not_confirmed",
        notes: "",
        created_date: group.created_date,
      });
    });
  });
  return rows;
}

export function buildMockTickets() {
  return [
    {
      id: "tkt-1",
      subject: "Student cannot open assessment link",
      status: "open",
      priority: "high",
      received_date: daysFromNow(-1),
      institution: SCHOOLS[2].name,
      student_ref: "EKH-2026-003",
      created_date: iso(-1),
    },
    {
      id: "tkt-2",
      subject: "Request to reschedule group session",
      status: "in_progress",
      priority: "routine",
      received_date: daysFromNow(-3),
      institution: SCHOOLS[1].name,
      student_ref: "EKH-2026-007",
      created_date: iso(-3),
    },
  ];
}

export function buildMockSessions(students = buildMockStudents()) {
  return students.slice(0, 6).map((student, index) => ({
    id: `ses-${index + 1}`,
    student_id: student.id,
    student_email: student.email,
    student_ref: student.student_ref,
    status: index % 2 ? "completed" : "scheduled",
    scheduled_for: `${daysFromNow(index - 1)}T10:00:00.000Z`,
    mode: "in_person",
    notes: "Operational note only",
    created_date: iso(-(index + 2)),
  }));
}

export function buildMockPathways() {
  // Shared catalogue = report pathways (same source used on student Plan & pathway).
  const report = buildDemoCareerReport(0);
  return report.pathways.map((pathway, index) => ({
    ...pathway,
    cluster: pathway.clusterLabel,
    created_date: iso(-(30 - index)),
  }));
}

export function buildMockProgrammes() {
  return [
    {
      id: "prg-1",
      name: "EKH-IYEP 2025–26",
      status: "active",
      students_target: 2400,
      start_date: "2025-06-01",
      end_date: "2026-05-31",
      district: "East Khasi Hills",
      created_date: iso(-120),
    },
  ];
}

export function buildMockCorrections(adminStudents = buildAdminStudents()) {
  return adminStudents
    .filter((s) => s.quality.corrections > 0)
    .slice(0, 6)
    .map((student, index) => ({
      id: `cor-${index + 1}`,
      student_ref: student.ref,
      student_name: student.name,
      institution: student.institution,
      field: index % 2 ? "block" : "date_of_birth",
      field_label: index % 2 ? "Block" : "Date of birth",
      previous: index % 2 ? "Mylliem" : "2007-01-01",
      next: index % 2 ? student.block : student.dob,
      reason: "Institution reported correction after verification check",
      group: `COR-DEMO-${index + 1}`,
      eligibility: true,
      reverification: student.quality.reverification ? "required" : "not_required",
      record_status: student.quality.reverification ? "under_review" : "applied",
      by: "Admin Demo",
      at: daysFromNow(-(index + 2)),
    }));
}

export function buildMockBatches() {
  return [
    {
      id: "bat-1",
      batch_id: "IMP-20260301-A1",
      file_name: "mylliem-class-x.csv",
      file_type: "csv",
      file_size: 48200,
      uploaded_by: "Admin Demo",
      uploaded_at: iso(-4),
      total: 48,
      imported: 44,
      skipped: 2,
      failed: 2,
      duplicates: 1,
      review: 0,
      status: "processed_with_errors",
      notes: "Two rows failed class validation",
      error_summary: "[]",
    },
    {
      id: "bat-2",
      batch_id: "IMP-20260220-B2",
      file_name: "shillong-urban.xlsx",
      file_type: "xlsx",
      file_size: 91000,
      uploaded_by: "Admin Demo",
      uploaded_at: iso(-12),
      total: 120,
      imported: 120,
      skipped: 0,
      failed: 0,
      duplicates: 0,
      review: 0,
      status: "processed",
      notes: "Clean import",
      error_summary: "[]",
    },
  ];
}

export function buildMockTasks() {
  return [
    {
      id: "task-1",
      title: "Clear duplicate refs in Pynursla upload",
      detail: "Three students share the same reference after school re-entry.",
      category: "data_quality",
      priority: "high",
      due_date: daysFromNow(1),
      status: "open",
      assigned_to: "admin@demo.avenues.local",
      completion_note: "",
      completed_on: "",
      link_to: "/admin/students",
    },
    {
      id: "task-2",
      title: "Confirm returned registrations for Mylliem",
      detail: "Institutions have resent corrected forms.",
      category: "registration",
      priority: "routine",
      due_date: daysFromNow(3),
      status: "in_progress",
      assigned_to: "admin@demo.avenues.local",
      completion_note: "",
      completed_on: "",
      link_to: "/admin/registration",
    },
    {
      id: "task-3",
      title: "Prepare monthly registration annexure",
      detail: "For district review meeting.",
      category: "reporting",
      priority: "routine",
      due_date: daysFromNow(-1),
      status: "completed",
      assigned_to: "admin@demo.avenues.local",
      completion_note: "Annexure shared with M&E",
      completed_on: today(),
      link_to: "/admin/reports",
    },
  ];
}

export function buildMockAdminReports() {
  return [
    {
      id: "ar-1",
      key: "registration_base",
      name: "Registration Base summary",
      type: "Programme",
      period: "Mar 2026",
      filters: "East Khasi Hills",
      formats: "CSV, XLSX",
      records: 24,
      status: "downloaded",
      by: "Admin Demo",
      at: iso(-2),
    },
  ];
}

export function buildMockClientExtras() {
  return {
    deliverables: [
      { id: "del-1", title: "Monthly progress dashboard", status: "accepted", due_date: daysFromNow(-10), accepted_on: daysFromNow(-8) },
      { id: "del-2", title: "Quarterly equity brief", status: "in_progress", due_date: daysFromNow(12), accepted_on: "" },
    ],
    milestones: [
      { id: "ms-1", title: "Baseline registration complete", status: "accepted", target_date: daysFromNow(-40) },
      { id: "ms-2", title: "First counselling wave", status: "in_progress", target_date: daysFromNow(20) },
    ],
    incidents: [
      { id: "inc-1", title: "Brief assessment outage", severity: "low", status: "closed", recorded_on: daysFromNow(-15) },
    ],
    health: {
      period: "March 2026",
      uptime: 99.4,
      supportTickets: 2,
      exportsSuccessful: 14,
      exportsFailed: 0,
      exportsPending: 1,
      sync: "healthy",
      security: "verified",
      dataProtection: "scheduled",
      lastSync: iso(-1),
      recordedOn: today(),
    },
    finance: [
      {
        period: "Q4 2025–26",
        contractValue: 4800000,
        approvedExpenditure: 2100000,
        forecast: 2500000,
        currency: "INR",
        reportingDate: daysFromNow(-7),
        acceptedMilestones: 2,
        notes: "Illustrative figures for demonstration",
      },
    ],
  };
}

/** Full in-memory store used by mock entities + portal fns. */
export function createMockStore(options = {}) {
  const counsellorEmail = options.counsellorEmail || DEMO_COUNSELLOR;
  const students = buildMockStudents(counsellorEmail);
  const adminStudents = buildAdminStudents(students);
  const groups = buildMockGroups(students, counsellorEmail);
  const extras = buildMockClientExtras();

  return {
    Student: students,
    Assessment: buildMockAssessments(students),
    CounsellingGroup: groups,
    CounsellingRequest: buildMockRequests(students, counsellorEmail),
    GuidanceRecord: buildMockGuidance(students, counsellorEmail),
    FollowUp: buildMockFollowUps(students, counsellorEmail),
    MentorshipEvent: buildMockMentorship(counsellorEmail),
    GroupParticipant: buildMockParticipants(groups),
    SupportTicket: buildMockTickets(),
    Session: buildMockSessions(students),
    Pathway: buildMockPathways(),
    Programme: buildMockProgrammes(),
    User: [
      { id: "u-1", email: "student@demo.avenues.local", full_name: "Student Demo", role: "user", workspace: "student" },
      { id: "u-2", email: counsellorEmail, full_name: "Counsellor Demo", role: "counsellor", workspace: "counsellor" },
      { id: "u-3", email: "admin@demo.avenues.local", full_name: "Admin Demo", role: "admin", workspace: "admin" },
      { id: "u-4", email: "client@demo.avenues.local", full_name: "Client Demo", role: "user", workspace: "client" },
    ],
    ClientReportLog: [
      { id: "crl-1", report_key: "impact", report_name: "Impact summary", status: "downloaded", generated_by_email: "client@demo.avenues.local", created_date: iso(-2) },
    ],
    StudentCorrection: [],
    BulkUploadBatch: [],
    AdminTask: [],
    AdminReportLog: [],
    // portal helpers
    _adminStudents: adminStudents,
    _corrections: buildMockCorrections(adminStudents),
    _batches: buildMockBatches(),
    _tasks: buildMockTasks(),
    _adminReports: buildMockAdminReports(),
    _verificationEvents: [],
    _clientExtras: extras,
  };
}

let cachedStore = null;

export function getMockStore() {
  if (!cachedStore) cachedStore = createMockStore();
  return cachedStore;
}

export function resetMockStore(options = {}) {
  cachedStore = createMockStore(options);
  return cachedStore;
}

export { DEMO_COUNSELLOR, SCHOOLS };
