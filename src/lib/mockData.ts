/**
 * Local demonstration data for EKH-IYEP (multi-district sample for overall admin/counsellor demos).
 * Used when there is no Base44 backend session — role-based login / Next.js local demos.
 *
 * Student career_report fields are shared across every role — never fork per-role copies.
 * Persists mutations to localStorage so all 6 roles share the live student journey.
 */

import {
  CAREER_CLUSTERS,
  CLASS_11_12_STREAMS,
  buildCareerReportFromAssessment,
  buildDemoCareerReport,
  gradeBandFromGrade,
  streamExplorationOptions,
  subjectExplorationOptions,
  topClusterPathwayPlans,
} from "@/lib/careerReport";
import { macroForCluster } from "@/lib/macroProfiling";
import {
  ageGroupFromDob,
  migrateStudentCollection,
  migrateStudentRow,
  verificationDisplay,
} from "@/lib/studentFields";

const STORE_STORAGE_KEY = "avenues.demo.store.v12";
const LEGACY_STORE_KEYS = ["avenues.demo.store.v11", "avenues.demo.store.v10", "avenues.demo.store.v9"];

const today = () => new Date().toISOString().slice(0, 10);
const daysFromNow = (n: number) => {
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
const DEMO_COUNSELLOR_NAME = "Dr. Ibadahun Lyngdoh";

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
const INTERESTS = ["Investigative", "Social", "Artistic", "Enterprising", "Realistic", "Conventional"];
const MBTI_TYPES = ["INFJ", "ENFJ", "INTJ", "ISTP", "ISFP", "ENTP", "ISFJ", "ESTJ"];
const LEARNING_STYLES = ["Visual", "Auditory", "Read & Write", "Kinesthetic"];
const GRADES = [
  { grade: "Class IX", cohort: "ix_x" },
  { grade: "Class X", cohort: "ix_x" },
  { grade: "Class XI", cohort: "xi_xii" },
  { grade: "Class XII", cohort: "xi_xii" },
  { grade: "B.A 1st year", cohort: "college" },
  { grade: "B.Sc 2nd year", cohort: "college" },
];

function qualityFor(index: number) {
  if (index % 11 === 0 && index > 0) return { status: "duplicate", missing: [], issues: [{ code: "duplicate_ref", label: "Duplicate student reference" }], corrections: 0, reverification: false, last_correction: "" };
  if (index % 9 === 0 && index > 0) return { status: "missing", missing: ["Date of birth"], issues: [], corrections: 0, reverification: false, last_correction: "" };
  if (index % 7 === 0 && index > 0) return { status: "reverification", missing: [], issues: [], corrections: 2, reverification: true, last_correction: daysFromNow(-3) };
  if (index % 5 === 0 && index > 0) return { status: "incorrect", missing: [], issues: [{ code: "block_mismatch", label: "Block does not match institution" }], corrections: 0, reverification: false, last_correction: "" };
  if (index % 4 === 0 && index > 0) return { status: "correction_completed", missing: [], issues: [], corrections: 1, reverification: false, last_correction: daysFromNow(-10) };
  if (index % 3 === 0 && index > 0) return { status: "needs_review", missing: [], issues: [], corrections: 0, reverification: false, last_correction: "" };
  return { status: "verified", missing: [], issues: [], corrections: 0, reverification: false, last_correction: "" };
}

function registrationFor(index: number) {
  // Student 0 (Banri Khongwir) starts as "submitted" so the M&E verification -> Programme Base demo works cleanly out of the box.
  if (index === 0) return "submitted";
  if (index === 11 || index === 22) return "exception";
  if (index === 8 || index === 16) return "returned";
  if (index === 6 || index === 18) return "pending_verification";
  if (index === 5 || index === 15) return "submitted";
  return "verified";
}

/** Display helper — key matches stored registration_status (pending_verification, not under_review). */
export function verificationMeta(status: string) {
  return verificationDisplay(status);
}

function assessmentStatusFor(index: number) {
  if (index % 6 === 0 && index > 0) return "not_assigned";
  if (index % 5 === 0) return "assigned";
  if (index % 4 === 0) return "reviewed";
  return "completed";
}

/** Raw entity-shaped students (counsellor / student / M&E / Base44 entity API). */
export function buildMockStudents(counsellorEmail = DEMO_COUNSELLOR) {
  return NAMES.map(([first, last], index) => {
    const school = SCHOOLS[index % SCHOOLS.length];
    const { grade, cohort } = GRADES[index % GRADES.length];
    const gender = index % 3 === 0 && index > 0 ? "male" : index % 7 === 0 && index > 0 ? "other" : "female";
    const year = 2006 + (index % 8);
    const ref = `EKH-2026-${String(index + 1).padStart(3, "0")}`;
    const email = index === 0 ? "student@demo.avenues.local" : `${first.toLowerCase()}.${last.toLowerCase()}@student.demo`;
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
    const isVerified = registration_status === "verified";
    const verifiedAssessmentStatus = isVerified ? assessment_status : "not_assigned";
    const interest = INTERESTS[index % INTERESTS.length];
    const mbti = MBTI_TYPES[index % MBTI_TYPES.length];

    return {
      id: `stu-${index + 1}`,
      student_ref: ref,
      full_name: `${first} ${last}`,
      email,
      phone: `98${String(10000000 + index * 137).slice(0, 8)}`,
      institution: school.name,
      district: school.district,
      block: school.block,
      institution_category: school.category,
      grade,
      cohort,
      grade_band: gradeBandFromGrade(grade),
      stream:
        streamDef?.label ||
        (cohort === "xi_xii"
          ? index % 2
            ? "Science"
            : "Arts"
          : cohort === "college"
            ? "Science & Humanities"
            : "General"),
      stream_key,
      gender,
      date_of_birth: `${year}-0${(index % 9) + 1}-${String((index % 27) + 1).padStart(2, "0")}`,
      goals: index === 0 ? "Allied health sciences or community nutrition in Shillong" : "Explore higher education and skill pathways",
      registration_status,
      registered_on: daysFromNow(-(40 - (index % 30))),
      verified_on: isVerified ? daysFromNow(-(20 - (index % 15))) : "",
      id_document:
        isVerified
          ? {
              name: `${ref.toLowerCase()}-school-id.pdf`,
              type: "School ID Card",
              uploaded_by: "M&E Coordinator",
              uploaded_at: daysFromNow(-(20 - (index % 15))),
            }
          : null,
      documents:
        isVerified
          ? [
              {
                id: `doc-${index + 1}`,
                name: `${ref.toLowerCase()}-school-id.pdf`,
                type: "School ID Card",
                uploaded_by: "M&E Coordinator",
                uploaded_at: daysFromNow(-(20 - (index % 15))),
              },
            ]
          : [],
      // Demo: a few verified, not-yet-assessed students are Paper submit (portal code locked).
      ...(() => {
        const paper =
          isVerified &&
          !["completed", "reviewed"].includes(verifiedAssessmentStatus) &&
          index % 11 === 2;
        return {
          submission_mode: paper ? "paper" : isVerified ? "student" : "",
          paper_submit: paper,
          test_code: paper ? "" : isVerified ? `AVN-EKH-${String(index + 1).padStart(3, "0")}` : "",
          code_status: !isVerified
            ? "not_issued"
            : ["completed", "reviewed"].includes(verifiedAssessmentStatus)
              ? "expired"
              : paper
                ? "revoked"
                : "available",
        };
      })(),
      active_attempt_started_at: "",
      verification_note:
        registration_status === "returned"
          ? "Date of birth does not match school register; please confirm."
          : registration_status === "exception"
            ? "Possible duplicate entry detected during batch check."
            : isVerified
              ? "School ID verified against institution roster."
              : "",
      status: "active",
      assessment_status: verifiedAssessmentStatus,
      group_status: isVerified
        ? index === 1
          ? "completed"
          : index === 3
            ? "not_assigned"
            : index % 3 === 0
              ? "assigned"
              : index % 4 === 0
                ? "completed"
                : "not_assigned"
        : "not_assigned",
      referral_status: isVerified
        ? index === 1
          ? "scheduled"
          : index === 3
            ? "none"
            : index % 5 === 0
              ? "requested"
              : index % 7 === 0
                ? "scheduled"
                : "none"
        : "none",
      pathway_status: isVerified
        ? index === 1
          ? "shared"
          : index === 3
            ? "not_started"
            : index % 6 === 0
              ? "shared"
              : index % 8 === 0
                ? "in_progress"
                : "not_started"
        : "not_started",
      follow_up_status: isVerified
        ? index === 1
          ? "open"
          : index === 3
            ? "none"
            : index % 5 === 0
              ? "open"
              : index % 9 === 0
                ? "overdue"
                : "none"
        : "none",
      engagement_status: index % 4 === 0 && index > 0 ? "low" : "active",
      counsellor_email:
        isVerified && ["completed", "reviewed"].includes(verifiedAssessmentStatus) && index !== 3
          ? counsellorEmail
          : "",
      counsellor_name:
        isVerified && ["completed", "reviewed"].includes(verifiedAssessmentStatus) && index !== 3
          ? DEMO_COUNSELLOR_NAME
          : "",
      profile: topCluster?.label || interest || CAREER_CLUSTERS[index % CAREER_CLUSTERS.length].label,
      /** @deprecated alias — prefer profile */
      interest_cluster: topCluster?.label || interest || CAREER_CLUSTERS[index % CAREER_CLUSTERS.length].label,
      career_cluster_key: topCluster?.key || CAREER_CLUSTERS[index % CAREER_CLUSTERS.length].key,
      age_group: ageGroupFromDob(`${year}-0${(index % 9) + 1}-${String((index % 27) + 1).padStart(2, "0")}`),
      archived: false,
      archived_at: "",
      archived_by: "",
      quality: qualityFor(index),
      macro_profile_key:
        isVerified && ["completed", "reviewed"].includes(verifiedAssessmentStatus)
          ? macroForCluster(topCluster?.key)?.key || null
          : null,
      macro_profile_source:
        isVerified && ["completed", "reviewed"].includes(verifiedAssessmentStatus) ? "assessment" : null,
      career_report,
      mbti_type: isVerified ? mbti : "",
      learning_style: isVerified ? LEARNING_STYLES[index % LEARNING_STYLES.length] : "",
      profile_mixed: index % 10 === 0 && index > 0,
      journey_stage: !isVerified
        ? "registered"
        : verifiedAssessmentStatus === "reviewed"
          ? "assessment_reviewed"
          : verifiedAssessmentStatus === "completed"
            ? "assessment_completed"
            : verifiedAssessmentStatus === "assigned"
              ? "assessment_assigned"
              : "registered",
      report_viewed: isVerified && index % 3 !== 0,
      last_activity: iso(-(index % 12)),
      created_date: iso(-(50 - index)),
      updated_date: iso(-(index % 10)),
    };
  });
}

/** Enrich a canonical Student for list UIs (no second stored copy). */
export function enrichStudentRecord(student: any, index = 0) {
  const row = migrateStudentRow(student);
  const verification = verificationMeta(row.registration_status);
  return {
    ...row,
    age_group: row.age_group || ageGroupFromDob(row.date_of_birth),
    verification_label: verification.label,
    verification_tone: verification.tone,
    assessment_completed_on: ["completed", "reviewed"].includes(row.assessment_status)
      ? row.assessment_completed_on || daysFromNow(-(index % 14))
      : "",
    assessment_type: row.assessment_type || "psychometric",
    report_available: ["completed", "reviewed"].includes(row.assessment_status),
    aptitude_top: row.aptitude_top || aptitudeScoresFor(index).aptitude_top,
    counselling_status: row.referral_status === "none" ? "none" : row.referral_status,
    // Same vocabulary as Counsellor — no collapse to none/in_progress
    guidance_status: row.pathway_status || "not_started",
    pathway_status: row.pathway_status || "not_started",
    profile: row.profile || row.interest_cluster || "",
    last_updated: row.updated_date,
    registered_on: row.registered_on || row.registration_date || "",
    quality: row.quality || qualityFor(index),
  };
}

/** @deprecated Use enrichStudentRecord — kept for import sites during migration. */
export function studentToAdminRow(student: any, index = 0) {
  return enrichStudentRecord(student, index);
}

export function buildAdminStudents(rawStudents = buildMockStudents()) {
  return rawStudents.map((student, index) => enrichStudentRecord(student, index));
}

function assessmentPayloadFor(student: any, index: number, attemptNumber: number, overrides: Record<string, unknown> = {}) {
  const score = 74 + (index % 20) + (attemptNumber - 1) * 3;
  const band = score >= 82 ? "advanced" : score >= 65 ? "proficient" : "emerging";
  const aptitudes = aptitudeScoresFor(index + attemptNumber);
  const interest_primary = String(overrides.interest_primary || student.profile || student.interest_cluster || "Investigative");
  const interest_secondary = String(overrides.interest_secondary || INTERESTS[(index + 2 + attemptNumber) % INTERESTS.length]);
  const mbti_type = String(overrides.mbti_type || student.mbti_type || "INFJ");
  const riasec_scores = (overrides.riasec_scores as Record<string, number>) || {
    Realistic: 54 + ((index * 5) % 30),
    Investigative: interest_primary === "Investigative" ? 86 + attemptNumber : 64 + ((index * 7) % 24),
    Artistic: interest_primary === "Artistic" ? 84 : 58 + ((index * 3) % 28),
    Social: interest_primary === "Social" ? 88 + attemptNumber : 68 + ((index * 6) % 24),
    Enterprising: interest_primary === "Enterprising" ? 82 : 55 + ((index * 4) % 28),
    Conventional: interest_primary === "Conventional" ? 80 : 52 + ((index * 5) % 26),
  };
  const result = {
    mbti_type,
    interest_primary,
    interest_secondary,
    riasec_scores,
    verbal: aptitudes.verbal,
    numerical: aptitudes.numerical,
    spatial: aptitudes.spatial,
    reasoning: aptitudes.reasoning,
    aptitude_top: aptitudes.aptitude_top,
    motivation_top: String(overrides.motivation_top || ["Social Impact", "Mastery & Learning", "Stability & Security"][index % 3]),
    learning_style: String(overrides.learning_style || student.learning_style || "Visual"),
  };
  const career_report = buildCareerReportFromAssessment(student, result);
  const topClusterKey = career_report.clusterScores?.[0]?.key || null;
  const macro = macroForCluster(topClusterKey);
  return {
    id: `asm-${index + 1}${attemptNumber > 1 ? `-a${attemptNumber}` : ""}`,
    student_id: student.id,
    student_email: student.email,
    student_ref: student.student_ref,
    title: "Comprehensive Psychometric & Career Readiness",
    type: "psychometric",
    status: "completed",
    score,
    band,
    mbti_type,
    attempt_number: attemptNumber,
    taken_date: daysFromNow(-(index % 20 + 2) - (attemptNumber === 1 ? 14 : 0)),
    completed_on: daysFromNow(-(index % 20 + 1) - (attemptNumber === 1 ? 14 : 0)),
    report_generated_at: daysFromNow(-(index % 20 + 1) - (attemptNumber === 1 ? 14 : 0)),
    test_code: `AVN-EKH-${String(index + 1).padStart(3, "0")}${attemptNumber > 1 ? `-R${attemptNumber}` : ""}`,
    report_available: true,
    interest_primary,
    interest_secondary,
    interest_tertiary: INTERESTS[(index + 4) % INTERESTS.length],
    riasec_scores,
    ...aptitudes,
    motivation_top: result.motivation_top,
    learning_style: result.learning_style,
    career_report,
    career_cluster_key: topClusterKey,
    macro_profile_key: macro?.key || null,
    summary: `Attempt #${attemptNumber}: ${mbti_type} · ${interest_primary} / ${interest_secondary}. Recommended for guided pathway exploration.`,
    created_date: iso(-(index % 20 + 2) - (attemptNumber === 1 ? 14 : 0)),
  };
}

export function buildMockAssessments(students = buildMockStudents()) {
  const rows: any[] = [];
  students
    .filter((s) => ["completed", "reviewed"].includes(s.assessment_status))
    .forEach((student, index) => {
      rows.push(assessmentPayloadFor(student, index, 1));
      // Demo retake: Daphisha (EKH-2026-002) has two completed attempts — latest drives profile / macro / grouping.
      if (student.student_ref === "EKH-2026-002") {
        rows.push(
          assessmentPayloadFor(student, index, 2, {
            mbti_type: "ENFP",
            interest_primary: "Enterprising",
            interest_secondary: "Social",
            motivation_top: "Autonomy & Freedom",
            learning_style: "Kinesthetic",
            riasec_scores: {
              Realistic: 48,
              Investigative: 62,
              Artistic: 70,
              Social: 78,
              Enterprising: 91,
              Conventional: 55,
            },
          }),
        );
      }
    });
  return rows;
}

/** Keep Student.career_report + macro aligned with the latest completed assessment attempt. */
export function syncStudentsToLatestAssessments(students: any[], assessments: any[]) {
  for (const student of students) {
    const mine = assessments.filter(
      (row) => row.student_ref === student.student_ref || row.student_id === student.id,
    );
    if (!mine.length) continue;
    const latest = [...mine].sort((a, b) => {
      const attemptDelta = (Number(b.attempt_number) || 0) - (Number(a.attempt_number) || 0);
      if (attemptDelta) return attemptDelta;
      return String(b.completed_on || b.taken_date || "").localeCompare(String(a.completed_on || a.taken_date || ""));
    })[0];
    if (!latest) continue;
    if (latest.career_report) student.career_report = latest.career_report;
    if (latest.career_cluster_key) student.career_cluster_key = latest.career_cluster_key;
    if (latest.mbti_type) student.mbti_type = latest.mbti_type;
    if (latest.interest_primary) {
      student.interest_cluster = latest.interest_primary;
      student.profile = latest.interest_primary;
    }
    if (latest.learning_style) student.learning_style = latest.learning_style;
    if (latest.macro_profile_key) {
      student.macro_profile_key = latest.macro_profile_key;
      student.macro_profile_source = "assessment";
      student.macro_profile_notes = `From assessment attempt #${latest.attempt_number || 1}`;
    } else if (student.career_cluster_key) {
      const macro = macroForCluster(student.career_cluster_key);
      if (macro) {
        student.macro_profile_key = macro.key;
        student.macro_profile_source = "assessment";
      }
    }
    student.assessment_status = "completed";
    student.assessment_completed_on = latest.completed_on || student.assessment_completed_on;
    student.report_available = true;
  }
  return students;
}

export function buildMockGroups(students = buildMockStudents(), counsellorEmail = DEMO_COUNSELLOR) {
  const eligible = students.filter(
    (s) =>
      s.registration_status === "verified" &&
      ["completed", "reviewed"].includes(s.assessment_status) &&
      s.student_ref !== "EKH-2026-004",
  );
  const daphishaRef = "EKH-2026-002";
  return [
    {
      id: "grp-1",
      group_ref: "GRP-EKH-001",
      name: "Investigative explorers · Class IX–X",
      status: "scheduled",
      scheduled_date: daysFromNow(2),
      start_time: "10:00",
      end_time: "12:00",
      venue: "School hall, Govt. Girls HSS Shillong",
      mode: "in_person",
      institution: SCHOOLS[0].name,
      district: "East Khasi Hills",
      block: SCHOOLS[0].block,
      cohort: "ix_x",
      profile_theme: "Investigative",
      objective: "Profile-based career exploration from shared assessment clusters",
      purpose: "Help students understand top assessment clusters and shortlist pathway options together.",
      counsellor_email: counsellorEmail,
      counsellor_name: DEMO_COUNSELLOR_NAME,
      documentation_status: "pending",
      attendance_rate: 0,
      member_refs: eligible.slice(0, 5).map((s) => s.student_ref),
      topics: "Assessment clusters · stream choices · next steps",
      created_date: iso(-8),
    },
    {
      id: "grp-2",
      group_ref: "GRP-EKH-002",
      name: "Stream & career exploration · Shillong & Mylliem",
      status: "completed",
      scheduled_date: daysFromNow(-5),
      completed_on: daysFromNow(-5),
      start_time: "11:30",
      end_time: "13:00",
      venue: "Classroom 4, St. Edmund's / Mylliem Cluster",
      mode: "in_person",
      institution: SCHOOLS[2].name,
      district: "East Khasi Hills",
      block: SCHOOLS[2].block,
      cohort: "ix_x",
      profile_theme: "Social / Investigative",
      topics: "Subjects to explore · arts / commerce / science interest",
      themes: "Curiosity, communication, service",
      common_discussion:
        "Reviewed how RIASEC Social & Investigative interests connect to Science/Arts subject combinations, state merit scholarships, and local degree options in Shillong.",
      group_notes: "Strong interest in media, language and people-facing roles.",
      recommendations:
        "Compare MBOSE Class XI–XII subject prerequisites for B.Sc. Nursing, B.A. Psychology/Education, and NSQF Healthcare Skill certificates before finalising stream choices.",
      next_steps:
        "1. Review your individual RIASEC & Aptitude report with parents.\n2. Shortlist 2 target courses and check CUET subject requirements.\n3. Bring shortlisted questions to your 1-on-1 check-in.",
      feedback: "Students found the assessment cluster language easy to understand.",
      objective: "Career awareness and subject exploration",
      purpose: "Explore Class 9–10 interest areas without locking a permanent stream.",
      counsellor_email: counsellorEmail,
      counsellor_name: DEMO_COUNSELLOR_NAME,
      documentation_status: "submitted",
      attendance_rate: 88,
      member_refs: Array.from(new Set([daphishaRef, ...eligible.slice(3, 8).map((s) => s.student_ref)])),
      present_refs: Array.from(new Set([daphishaRef, ...eligible.slice(3, 7).map((s) => s.student_ref)])),
      absent_refs: eligible.slice(7, 8).map((s) => s.student_ref),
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
      venue: "Lady Keane Seminar Hall",
      mode: "in_person",
      institution: SCHOOLS[5].name,
      district: "East Khasi Hills",
      block: SCHOOLS[5].block,
      cohort: "college",
      profile_theme: "Enterprising",
      objective: "Higher education and employment pathways from assessment results",
      counsellor_email: counsellorEmail,
      counsellor_name: DEMO_COUNSELLOR_NAME,
      documentation_status: "not_submitted",
      attendance_rate: 0,
      member_refs: eligible.filter((s) => s.cohort === "college").slice(0, 5).map((s) => s.student_ref),
      created_date: iso(-3),
    },
  ];
}

export function buildMockRequests(students = buildMockStudents(), counsellorEmail = DEMO_COUNSELLOR) {
  const eligible = students.filter(
    (s) =>
      s.registration_status === "verified" &&
      ["completed", "reviewed"].includes(s.assessment_status) &&
      s.student_ref !== "EKH-2026-004",
  );
  return eligible.slice(0, 7).map((student, index) => {
    const statuses = ["scheduled", "completed", "requested", "scheduled", "requested", "scheduled", "scheduled"];
    const status = statuses[index];
    const top = student.career_report?.clusterScores?.[0];
    return {
      id: `req-${index + 1}`,
      request_ref: `REQ-EKH-${String(index + 1).padStart(3, "0")}`,
      student_ref: student.student_ref,
      student_name: student.full_name,
      student_id: student.id,
      student_email: student.email,
      institution: student.institution,
      district: student.district,
      block: student.block,
      cohort: student.cohort,
      status,
      priority: index % 4 === 0 ? "urgent" : index % 3 === 0 ? "high" : "routine",
      source: "student_request",
      referral_source: "student_request",
      presenting_concern:
        index === 0
          ? "Reviewing Social & Investigative profile & allied health options"
          : index % 2
            ? `Career confusion after assessment — top cluster ${top?.label || "profile"} (${top?.score || "—"}%)`
            : "Subject / stream choice support from assessment affinities",
      objective: "Clarify options and next steps using the shared assessment report",
      request_date: daysFromNow(-(12 - index)),
      appointment_date: ["scheduled", "completed"].includes(status) ? daysFromNow(index === 0 ? 2 : index % 2 ? 1 : -2) : "",
      start_time: "10:30",
      mode: index % 2 === 0 ? "online" : "in_person",
      counsellor_email: counsellorEmail,
      counsellor_name: DEMO_COUNSELLOR_NAME,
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
      institution: student.institution,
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
  const eligible = students.filter(
    (s) =>
      s.registration_status === "verified" &&
      ["completed", "reviewed"].includes(s.assessment_status) &&
      s.student_ref !== "EKH-2026-004",
  );
  return eligible.slice(0, 5).map((student, index) => ({
    id: `gdn-${index + 1}`,
    student_ref: student.student_ref,
    student_email: student.email,
    student_name: student.full_name,
    institution: student.institution,
    cohort: student.cohort,
    kind: student.cohort === "ix_x" ? "stream_exploration" : "pathway_plan",
    status: index === 0 ? "shared" : ["draft", "in_review", "reviewed", "shared", "action_started"][index],
    supervisor_status: index % 3 === 0 ? "reviewed" : "pending",
    counsellor_email: counsellorEmail,
    counsellor_name: DEMO_COUNSELLOR_NAME,
    summary: `${student.interest_cluster} pathway options discussed with student. Focus on balancing subject readiness with regional colleges and vocational bridges.`,
    recommended_courses: ["B.Sc. Nursing / Allied Health", "B.Sc. Biotechnology", "Diploma in Medical Lab Technology"],
    recommended_institutions: ["NEIGRIHMS Shillong", "Lady Keane College", "St. Edmund's College"],
    vocational_options: ["Healthcare Assistant Certification (NSQF Level 4)", "Community Health & First Aid Track"],
    action_steps: [
      { step: "Review psychometric report top 3 clusters and shortlist 2 priority careers", timeline: "This week", done: true },
      { step: "Compare Science / Allied Health entry criteria across Shillong colleges", timeline: "Next 2 weeks", done: false },
      { step: "Attend follow-up 1-on-1 review with guardian", timeline: "In 3 weeks", done: false },
    ],
    updated_date: iso(-(index + 1)),
    created_date: iso(-(index + 8)),
  }));
}

export function buildMockFollowUps(students = buildMockStudents(), counsellorEmail = DEMO_COUNSELLOR) {
  const eligible = students.filter(
    (s) =>
      s.registration_status === "verified" &&
      ["completed", "reviewed"].includes(s.assessment_status) &&
      s.student_ref !== "EKH-2026-004",
  );
  return eligible.slice(0, 5).map((student, index) => ({
    id: `fu-${index + 1}`,
    student_ref: student.student_ref,
    student_email: student.email,
    student_name: student.full_name,
    institution: student.institution,
    objective: index === 0 ? "Confirm Science/Allied Health subject readiness & check college shortlist" : index % 2 ? "Confirm pathway next step" : "Check assessment report understood",
    status: ["open", "due", "overdue", "awaiting_student", "closed"][index],
    due_date: daysFromNow(index === 0 ? 4 : index - 3),
    mode: index % 2 ? "phone" : "in_person",
    counsellor_email: counsellorEmail,
    counsellor_name: DEMO_COUNSELLOR_NAME,
    outcome_note: index === 4 ? "Student shortlisted two colleges and started exam prep." : "",
    created_date: iso(-(index + 4)),
  }));
}

export function buildMockMentorship(counsellorEmail = DEMO_COUNSELLOR) {
  return [
    {
      id: "men-1",
      session_ref: "MMS-EKH-001",
      title: "Healthcare careers mentor circle",
      mentor_name: "Dr. Iba Lyngdoh",
      institution: SCHOOLS[0].name,
      event_date: daysFromNow(4),
      start_time: "15:00",
      mode: "in_person",
      status: "planned",
      macro_profile_key: "biology",
      objective: "Macro mentorship for Health, Life Sciences & Agro-Ecology pathways",
      common_discussion:
        "Explore allied-health and life-science pathways linked to Macro 2 profiling, including GNM/ANM options and Meghalaya health-skill certificates.",
      recommendations: "Shortlist 2 health / life-science courses and bring eligibility questions to the next 1-on-1.",
      next_steps: "1. Review Macro 2 soft skills checklist.\n2. Compare NEIGRIHMS / state diploma options.\n3. Confirm parent discussion notes.",
      counsellor_email: counsellorEmail,
      counsellor_name: DEMO_COUNSELLOR_NAME,
      member_refs: ["EKH-2026-001", "EKH-2026-002", "EKH-2026-003", "EKH-2026-005"],
      feedback_summary: "",
      created_date: iso(-2),
    },
    {
      id: "men-2",
      session_ref: "MMS-EKH-002",
      title: "Entrepreneurship clinic",
      mentor_name: "Banrilang Nongkhlaw",
      institution: SCHOOLS[5].name,
      event_date: daysFromNow(-6),
      start_time: "16:00",
      mode: "online",
      status: "completed",
      macro_profile_key: "commerce",
      objective: "Macro mentorship for Commerce & Enterprise pathways",
      common_discussion:
        "Local enterprise examples, CUET commerce readiness and NSQF entrepreneurship modules aligned to Macro 3 profiling.",
      recommendations: "Draft a simple venture idea and list 3 skill gaps to close this term.",
      next_steps: "1. Complete entrepreneurship short course shortlist.\n2. Update career library saved roles.\n3. Book follow-up with career coach.",
      counsellor_email: counsellorEmail,
      counsellor_name: DEMO_COUNSELLOR_NAME,
      member_refs: ["EKH-2026-001", "EKH-2026-006", "EKH-2026-007", "EKH-2026-010"],
      feedback_summary: "Students valued practical examples from local enterprises.",
      created_date: iso(-12),
    },
  ];
}

/** Seed profiling shortlists for Macro Mentorship demos (counsellor-created + one unassigned). */
export function buildMockProfilingGroups(students = buildMockStudents(), counsellorEmail = DEMO_COUNSELLOR) {
  const assigned = students.filter((s) => s.counsellor_email === counsellorEmail && !s.archived).slice(0, 6);
  const refsA = assigned.slice(0, 3).map((s) => s.student_ref || s.id);
  const refsB = assigned.slice(3, 6).map((s) => s.student_ref || s.id);
  const school = assigned[0]?.school || SCHOOLS[0].name;
  return [
    {
      id: "prf-1",
      group_ref: "EKH-PRF-001",
      name: "STEM explorers",
      macro_profile_key: "technology",
      member_refs: refsA,
      member_count: refsA.length,
      district: "East Khasi Hills",
      block: "Shillong Urban",
      institution: school,
      cohort: assigned[0]?.cohort || "xi_xii",
      counsellor_email: counsellorEmail,
      counsellor_name: DEMO_COUNSELLOR_NAME,
      created_by_role: "counsellor",
      macro_assigned: false,
      status: "active",
      created_date: iso(-5),
      updated_date: iso(-5),
    },
    {
      id: "prf-2",
      group_ref: "EKH-PRF-002",
      name: "Healthcare focus",
      macro_profile_key: "biology",
      member_refs: refsB.length ? refsB : refsA,
      member_count: (refsB.length ? refsB : refsA).length,
      district: "East Khasi Hills",
      block: "Shillong Urban",
      institution: school,
      cohort: assigned[3]?.cohort || assigned[0]?.cohort || "xi_xii",
      counsellor_email: counsellorEmail,
      counsellor_name: DEMO_COUNSELLOR_NAME,
      created_by_role: "counsellor",
      macro_assigned: true,
      status: "active",
      created_date: iso(-3),
      updated_date: iso(-1),
    },
  ].filter((g) => g.member_count > 0);
}

export function buildMockParticipants(groups = buildMockGroups()) {
  const rows: any[] = [];
  groups.forEach((group) => {
    (group.member_refs || []).forEach((ref: string, index: number) => {
      const isPresent =
        group.status === "completed" &&
        (Array.isArray(group.present_refs) ? group.present_refs.includes(ref) : index % 5 !== 0);
      rows.push({
        id: `gp-${group.id}-${index + 1}`,
        group_ref: group.group_ref,
        student_ref: ref,
        attendance: group.status === "completed" ? (isPresent ? "present" : "absent") : "not_confirmed",
        participation_notes:
          group.status === "completed" && isPresent
            ? "Actively participated in profile-based group activity and compared regional college options."
            : "",
        questions_raised:
          group.status === "completed" && ref === "EKH-2026-002"
            ? "Asked about CUET subject eligibility for B.Sc. Nursing and Post-Matric ST scholarship documents."
            : "",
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
  const eligible = students.filter(
    (s) =>
      s.registration_status === "verified" &&
      ["completed", "reviewed"].includes(s.assessment_status) &&
      s.student_ref !== "EKH-2026-004",
  );
  const rows = eligible.slice(0, 5).map((student, index) => ({
    id: `ses-${index + 1}`,
    session_ref: `SES-EKH-${String(index + 1).padStart(3, "0")}`,
    request_ref: `REQ-EKH-${String(index + 1).padStart(3, "0")}`,
    student_id: student.id,
    student_email: student.email,
    student_ref: student.student_ref,
    counsellor_name: DEMO_COUNSELLOR_NAME,
    counsellor_email: DEMO_COUNSELLOR,
    focus: index === 0 ? "Psychometric report review & Healthcare vs Research pathways" : index % 2 ? "Stream & subject planning" : "Career action plan check-in",
    status: index === 0 ? "scheduled" : index % 2 ? "completed" : "scheduled",
    scheduled_for: `${daysFromNow(index === 0 ? 2 : index % 2 ? -4 : index + 1)}T10:30:00.000Z`,
    mode: index % 2 === 0 ? "video" : "in_person",
    venue_or_link: index % 2 === 0 ? "https://meet.avenues.demo/ekh-room-104" : "District Career Cell, Room 2",
    permitted_summary:
      index === 0
        ? "Upcoming check-in scheduled to finalise Allied Health & Science college shortlist."
        : "Discussed top two career clusters, required subjects and upcoming scholarship deadlines.",
    discussion_points:
      index === 0
        ? [
            "Review college shortlist prepared after the initial debrief",
            "Verify CUET-UG & NEIGRIHMS Nursing eligibility timelines",
          ]
        : [
            "Reviewed 106-question psychometric report (MBTI, RIASEC & Aptitude strengths)",
            "Compared regional colleges in Shillong vs national entrance routes",
            "Checked scholarship document readiness (ST Post-Matric & Ishan Uday)",
          ],
    recommendations:
      index === 0
        ? "Bring parent/guardian questions and your top 2 college choices to this session."
        : "Focus on Biology/Chemistry or Social Sciences electives and prepare a weekly revision timetable.",
    next_steps:
      index === 0
        ? [
            { task: "Confirm 2 priority colleges from College Library", timeline: "Before session", done: false },
          ]
        : [
            { task: "Shortlist 2 careers in Career Library and note required subjects", timeline: "This week", done: true },
            { task: "Download scholarship checklist for Post-Matric / Ishan Uday", timeline: "Within 2 weeks", done: false },
          ],
    career_roadmap: [
      { phase: "Phase 1 · Explore (Now – 2 weeks)", focus: "Profile clarity & career discovery", steps: ["Review 106-question Career DNA report", "Compare 2–3 aligned careers & salary/subject needs"] },
      { phase: "Phase 2 · Prepare (1 – 3 months)", focus: "Subject strength & skill building", steps: ["Align Class XI–XII / UG electives", "Complete 1 NSQF or digital skill short module"] },
      { phase: "Phase 3 · Achieve (3 – 12 months)", focus: "Admissions & scholarships", steps: ["Apply for CUET / NEET / State entrances on time", "Submit scholarship & college applications with M&E-verified ID"] },
    ],
    confidential_note: "Counsellor-only observation: Student expressed mild anxiety around family expectations; keep tone encouraging.",
    notes: "Operational session record",
    created_date: iso(-(index + 2)),
  }));

  // Also add a completed 1-on-1 session for Daphisha (EKH-2026-002) so she has both completed + upcoming 1-on-1 history.
  const daphisha = eligible[0];
  if (daphisha) {
    rows.push({
      id: "ses-daphisha-past",
      session_ref: "SES-EKH-002-REV",
      request_ref: "REQ-EKH-PAST-001",
      student_id: daphisha.id,
      student_email: daphisha.email,
      student_ref: daphisha.student_ref,
      counsellor_name: DEMO_COUNSELLOR_NAME,
      counsellor_email: DEMO_COUNSELLOR,
      focus: "Initial psychometric assessment debrief & career roadmap",
      status: "completed",
      scheduled_for: `${daysFromNow(-6)}T11:00:00.000Z`,
      mode: "in_person",
      venue_or_link: "St. Edmund's Counselling Room",
      permitted_summary: "Reviewed top Social & Investigative interests from the 106-question assessment and mapped a 3-phase Career Roadmap.",
      discussion_points: [
        "Walked through MBTI, top 3 RIASEC scores (Social, Investigative, Artistic) and Verbal/Reasoning aptitude",
        "Compared B.Sc. Nursing (NEIGRIHMS), B.Sc. Biotechnology (St. Edmund's) and Education/Counselling tracks",
        "Mapped backup NSQF Level 4 Healthcare Assistant skill certification",
      ],
      recommendations: "Compare NEHU, Lady Keane and NEIGRIHMS entry requirements and review Post-Matric ST & Ishan Uday scholarship criteria.",
      next_steps: [
        { task: "Shortlist 2 priority degree programmes in College Library", timeline: "Done", done: true },
        { task: "Check CUET-UG & NEIGRIHMS application dates in Entrance Exams", timeline: "Next 7 days", done: false },
        { task: "Gather income & domicile documents for scholarship application", timeline: "Next 3 weeks", done: false },
      ],
      career_roadmap: [
        { phase: "Phase 1 · Explore (Now – 2 weeks)", focus: "Validate Career DNA choices", steps: ["Discuss report with parents", "Attend Healthcare Careers Mentor Circle"] },
        { phase: "Phase 2 · Prepare (1 – 3 months)", focus: "Academic & entrance readiness", steps: ["Strengthen Biology, Chemistry & English test scores", "Enrol in Digital Productivity & Career Portfolio module"] },
        { phase: "Phase 3 · Achieve (3 – 12 months)", focus: "College & scholarship transition", steps: ["Apply to NEIGRIHMS / St. Edmund's / Lady Keane via CUET/entrance", "Submit Post-Matric & Ishan Uday scholarship forms"] },
      ],
      confidential_note: "Counsellor-only observation: Very motivated; check scholarship paperwork on follow-up.",
      notes: "Completed 1-on-1 session",
      created_date: iso(-8),
    });
  }
  return rows;
}

export function buildMockPathways() {
  // Shared catalogue = report pathways (same source used on student Plan & pathway).
  const report = buildDemoCareerReport(0);
  return report.pathways.map((pathway, index) => ({
    ...pathway,
    cluster: pathway.clusterLabel,
    created_date: iso(-(30 - index)),
  }));
  return [
    {
      id: "pw-1",
      title: "Healthcare & Life Sciences",
      cluster: "Investigative",
      stream: "Science",
      demand: "high",
      summary: "Clinical care, nursing, allied health diagnostics, public health and biomedical research.",
      subjects: "Biology, Chemistry, English",
      entrance_exams: "NEET-UG, State Nursing & Paramedical Entrance, CUET",
      created_date: iso(-30),
    },
    {
      id: "pw-2",
      title: "Education, Social Care & Community Leadership",
      cluster: "Social",
      stream: "Arts",
      demand: "high",
      summary: "Teaching, school counselling, social work, development sector and youth leadership.",
      subjects: "Psychology, Sociology, English, Education",
      entrance_exams: "CUET, State B.Ed / Integrated Teacher Education",
      created_date: iso(-28),
    },
    {
      id: "pw-3",
      title: "Creative Media, UX & Digital Design",
      cluster: "Artistic",
      stream: "Arts",
      demand: "growing",
      summary: "Visual communication, UI/UX design, storytelling, multimedia production and regional journalism.",
      subjects: "Fine Arts, English, Computer Applications",
      entrance_exams: "UCEED, NID DAT, CUET",
      created_date: iso(-25),
    },
    {
      id: "pw-4",
      title: "Business, Agri-Enterprise & Hospitality",
      cluster: "Enterprising",
      stream: "Commerce",
      demand: "high",
      summary: "Tourism management, local enterprise, financial literacy, banking and sustainable agribusiness.",
      subjects: "Accountancy, Economics, Business Studies",
      entrance_exams: "NCHMCT JEE, CUET, IPMAT",
      created_date: iso(-20),
    },
    {
      id: "pw-5",
      title: "Engineering, Renewable Energy & IT Systems",
      cluster: "Realistic",
      stream: "Science",
      demand: "high",
      summary: "Software development, civil & hydro infrastructure, solar technicians and data systems.",
      subjects: "Mathematics, Physics, Computer Science",
      entrance_exams: "JEE Main, State Polytechnic / NERIST NEE",
      created_date: iso(-18),
    },
    {
      id: "pw-6",
      title: "Public Administration, Law & Governance",
      cluster: "Conventional",
      stream: "Arts",
      demand: "steady",
      summary: "Civil services, legal studies, district administration, M&E analytics and policy research.",
      subjects: "Political Science, History, Economics, English",
      entrance_exams: "CLAT, CUET, State PSC",
      created_date: iso(-15),
    },
  ];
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

export function buildMockCorrections(students = buildMockStudents()) {
  return students
    .filter((s) => (s.quality?.corrections || 0) > 0)
    .slice(0, 6)
    .map((student, index) => ({
      id: `cor-${index + 1}`,
      student_ref: student.student_ref,
      student_name: student.full_name,
      institution: student.institution,
      field: index % 2 ? "block" : "date_of_birth",
      field_label: index % 2 ? "Block" : "Date of birth",
      previous: index % 2 ? "Mylliem" : "2007-01-01",
      next: index % 2 ? student.block : student.date_of_birth,
      reason: "Institution reported correction after verification check",
      group: `COR-DEMO-${index + 1}`,
      eligibility: true,
      reverification: student.quality?.reverification ? "required" : "not_required",
      record_status: student.quality?.reverification ? "pending_verification" : "applied",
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
      uploaded_by: "M&E Coordinator",
      uploaded_at: iso(-4),
      total: 48,
      imported: 44,
      skipped: 2,
      failed: 2,
      duplicates: 1,
      review: 0,
      status: "processed_with_errors",
      notes: "Two rows failed class validation; 1 duplicate flagged",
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

export function buildMockSuperAdminState(students = buildMockStudents()) {
  return {
    accounts: [
      { id: "acc-1", full_name: "Avenues Platform Lead", email: "super_admin@demo.avenues.local", workspace: "super_admin", scope: "All districts · Unrestricted", active: true, last_login: "Today, 09:15" },
      { id: "acc-2", full_name: "Programme Administrator", email: "admin@demo.avenues.local", workspace: "admin", scope: "East Khasi Hills · Operational", active: true, last_login: "Today, 10:02" },
      { id: "acc-3", full_name: "M&E Coordinator", email: "me@demo.avenues.local", workspace: "me", scope: "East Khasi Hills · Verification", active: true, last_login: "Today, 09:40" },
      { id: "acc-4", full_name: DEMO_COUNSELLOR_NAME, email: DEMO_COUNSELLOR, workspace: "counsellor", scope: "Shillong & Mylliem Cell", active: true, last_login: "Today, 08:50" },
      { id: "acc-5", full_name: "Rida Mawlong (Counsellor)", email: "rida.counsellor@demo.avenues.local", workspace: "counsellor", scope: "Mawphlang & Pynursla Cell", active: true, last_login: "Yesterday" },
      { id: "acc-6", full_name: "Banri Khongwir", email: "student@demo.avenues.local", workspace: "student", scope: "Student self-service", active: true, last_login: "Today, 11:05" },
      { id: "acc-7", full_name: "District Education Officer (Client)", email: "client@demo.avenues.local", workspace: "client", scope: "East Khasi Hills · Read-only", active: true, last_login: "Yesterday" },
    ],
    rbacMatrix: [
      { key: "student_records_view", label: "View student records", student: "Own", me: "All", counsellor: "Assigned", admin: "Assigned scope", super_admin: "All", client: "Aggregate only" },
      { key: "student_records_create", label: "Create / assisted student registration", student: "Self signup", me: "On behalf", counsellor: "—", admin: "Permitted", super_admin: "Full control", client: "—" },
      { key: "student_records_correct", label: "Edit & correct student records", student: "Own profile", me: "Permitted edits", counsellor: "—", admin: "Permitted", super_admin: "Full control", client: "—" },
      { key: "student_records_delete", label: "Delete / archive duplicate records", student: "—", me: "Duplicates", counsellor: "—", admin: "Permitted", super_admin: "Full control", client: "—" },
      { key: "me_verification", label: "Upload ID docs & verify / return / reject", student: "—", me: "Approve", counsellor: "—", admin: "Approve", super_admin: "Full control", client: "Count only" },
      { key: "retake_manage", label: "Review & approve assessment retake requests", student: "Request only", me: "Approve", counsellor: "—", admin: "View status", super_admin: "Full control", client: "Count only" },
      { key: "bulk_import", label: "Bulk import student spreadsheets & documents", student: "—", me: "Import", counsellor: "—", admin: "Permitted", super_admin: "Full control", client: "—" },
      { key: "assessments_manage", label: "Configure assessment modules & test codes", student: "Take assigned", me: "Issue codes & paper submit", counsellor: "View results", admin: "View status", super_admin: "Full control", client: "Aggregate" },
      { key: "counselling_notes", label: "Counselling sessions & confidential notes", student: "Permitted summary", me: "—", counsellor: "Assigned", admin: "Restricted", super_admin: "Authorised audit", client: "Restricted" },
      { key: "counselling_booking", label: "Request / schedule counselling sessions", student: "Request only", me: "—", counsellor: "Assigned", admin: "View status", super_admin: "Full control", client: "—" },
      { key: "counsellor_assign", label: "Manage counsellor accounts & student assignments", student: "—", me: "—", counsellor: "View assigned", admin: "Restricted", super_admin: "Full control", client: "—" },
      { key: "content_library", label: "Manage Career, College, Exam & Question libraries", student: "View only", me: "View only", counsellor: "View only", admin: "View only", super_admin: "Full control", client: "—" },
      { key: "accounts_roles", label: "Create accounts, assign, edit & revoke roles", student: "—", me: "—", counsellor: "—", admin: "Restricted", super_admin: "Full control", client: "—" },
      { key: "master_data", label: "Manage districts, blocks, institutions, categories & years", student: "—", me: "View", counsellor: "View", admin: "Restricted", super_admin: "Full control", client: "Filter" },
      { key: "programme_settings", label: "Programme settings, audit trails & exports", student: "Own PDF", me: "M&E exports", counsellor: "Case reports", admin: "Permitted reports", super_admin: "Full control", client: "Impact & annexures" },
    ],
    masterData: {
      districts: [
        { id: "dist-1", name: "East Khasi Hills", code: "EKH", state: "Meghalaya", active: true },
        { id: "dist-2", name: "West Khasi Hills", code: "WKH", state: "Meghalaya", active: true },
        { id: "dist-3", name: "Ri Bhoi", code: "RBH", state: "Meghalaya", active: true },
      ],
      blocks: [
        { id: "blk-1", name: "Shillong Urban", district: "East Khasi Hills", institutions: 3 },
        { id: "blk-2", name: "Mylliem", district: "East Khasi Hills", institutions: 1 },
        { id: "blk-3", name: "Mawphlang", district: "East Khasi Hills", institutions: 1 },
        { id: "blk-4", name: "Pynursla", district: "East Khasi Hills", institutions: 1 },
      ],
      institutions: SCHOOLS.map((s, idx) => ({
        id: `inst-${idx + 1}`,
        name: s.name,
        district: s.district,
        block: s.block,
        category: s.category,
        active: true,
      })),
      classes: ["Class IX", "Class X", "Class XI", "Class XII", "B.A 1st year", "B.Sc 2nd year"],
      institutionCategories: [
        { id: "cat-1", code: "government", label: "Government", active: true, description: "State government schools and colleges" },
        { id: "cat-2", code: "government_aided", label: "Government Aided", active: true, description: "Deficit / Ad-hoc aided institutions" },
        { id: "cat-3", code: "private", label: "Private", active: true, description: "Private recognised schools and colleges" },
        { id: "cat-4", code: "central", label: "Central / Autonomous", active: true, description: "Central university / national institutes" },
      ],
      academicYears: [
        { id: "ay-1", label: "2025–26", status: "archived", active: false },
        { id: "ay-2", label: "2026–27", status: "active", active: true },
        { id: "ay-3", label: "2027–28", status: "upcoming", active: false },
      ],
    },
    programmeSettings: {
      selfRegistrationOpen: true,
      requireMeIdVerificationForProgrammeBase: true,
      studentsCannotUploadIdDocs: true,
      restrictConfidentialNotesToCounsellorAndSuperAdmin: true,
      preserveCounsellingHistoryOnReassign: true,
      assessmentAccessEnabled: true,
      notificationsEnabled: true,
      activeAcademicYear: "2026–27",
      retakeAllowed: true,
    },
    assessmentModules: [
      {
        id: "mod-1",
        name: "Comprehensive Psychometric & Career Assessment (106 Questions)",
        code: "AVN-CORE-106",
        cohort: "All cohorts",
        enabled: true,
        retakeAllowed: true,
        autoAssignVerified: true,
        assignedCohorts: ["ix_x", "xi_xii", "college"],
        assignedCount: 24,
        sections: "Q1–30 Personality/Motivation/VARK · Q31–66 RIASEC Interests · Q67–106 Aptitude (8 Abilities)",
      },
    ],
    assignments: students
      .filter((s) => Boolean(s.counsellor_email))
      .slice(0, 8)
      .map((s, idx) => ({
        id: `asgn-${idx + 1}`,
        student_ref: s.student_ref,
        student_name: s.full_name,
        institution: s.institution,
        counsellor_name: DEMO_COUNSELLOR_NAME,
        counsellor_email: DEMO_COUNSELLOR,
        assigned_on: daysFromNow(-(25 - idx)),
        history_count: idx < 4 ? 2 : 1,
      })),
    sensitiveApprovals: [
      {
        id: "sap-1",
        type: "Record re-verification",
        student_ref: "EKH-2026-008",
        student_name: "Kitbok Nongkhlaw",
        requested_by: "Admin Demo",
        detail: "Updated Date of Birth and Block after school confirmation; requires Super Admin sign-off for re-verification.",
        status: "pending",
        requested_at: daysFromNow(-1),
      },
      {
        id: "sap-2",
        type: "Role scope change",
        student_ref: "—",
        student_name: "M&E Coordinator",
        requested_by: "Programme Administrator",
        detail: "Expand M&E review scope to include Ri Bhoi pilot schools.",
        status: "pending",
        requested_at: daysFromNow(-2),
      },
    ],
    auditTrail: [
      { id: "aud-1", actor: "Avenues Platform Lead", role: "Super Admin", action: "Configured RBAC permission matrix", action_type: "permission_change", target: "Platform RBAC", student_ref: "", student_name: "", district: "East Khasi Hills", institution: "All Institutions", status: "applied", detail: "Locked confidential counselling notes from Admin & Client views", timestamp: iso(-4) },
      { id: "aud-2", actor: "Banri Khongwir", role: "Student", action: "Student self-registration", action_type: "student_update", target: "EKH-2026-001 (Banri Khongwir)", student_ref: "EKH-2026-001", student_name: "Banri Khongwir", district: "East Khasi Hills", institution: "Government Girls Higher Secondary School, Shillong", status: "submitted", detail: "Created student record · Entered Registration Base", timestamp: iso(-4) },
      { id: "aud-3", actor: "M&E Coordinator", role: "M&E", action: "M&E assisted registration", action_type: "bulk_upload", target: "EKH-2026-002 (Daphisha Lyngdoh)", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "submitted", detail: "Created student on behalf · Entered Registration Base", timestamp: iso(-3) },
      { id: "aud-4", actor: "Programme Administrator", role: "Admin", action: "Executed CSV student roster import", action_type: "bulk_upload", target: "BATCH-2026-01", student_ref: "", student_name: "", district: "Ri Bhoi", institution: "Nongpoh Government Higher Secondary School", status: "completed", detail: "Imported 18 records; 1 duplicate reference flagged for M&E check", timestamp: iso(-3) },
      { id: "aud-5", actor: "M&E Coordinator", role: "M&E", action: "Verified student into Programme Base", action_type: "verification", target: "EKH-2026-002 (Daphisha Lyngdoh)", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "verified", detail: "Uploaded School ID Card and moved record to Programme Base", timestamp: iso(-2) },
      { id: "aud-6", actor: "M&E Coordinator", role: "M&E", action: "Returned registration for correction", action_type: "verification", target: "EKH-2026-009 (Badashisha Wahlang)", student_ref: "EKH-2026-009", student_name: "Badashisha Wahlang", district: "West Garo Hills", institution: "Tura Government Higher Secondary School", status: "returned", detail: "Date of birth does not match school admission record", timestamp: iso(-2) },
      { id: "aud-7", actor: "Programme Administrator", role: "Admin", action: "Corrected student record", action_type: "student_update", target: "EKH-2026-005 (Pynshai Marbaniang)", student_ref: "EKH-2026-005", student_name: "Pynshai Marbaniang", district: "East Khasi Hills", institution: "Pynursla Government Higher Secondary School", status: "applied", detail: "Updated block Mylliem -> Shillong Urban", timestamp: iso(-1) },
      { id: "aud-8", actor: "Daphisha Lyngdoh", role: "Student", action: "Completed assessment (Attempt #1) · Student online", action_type: "assessment", target: "EKH-2026-002 (Daphisha Lyngdoh)", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "completed", detail: "Submitted by Student · Profile INFJ · Investigative", timestamp: iso(-1) },
      { id: "aud-9", actor: "M&E Coordinator", role: "M&E", action: "Completed assessment (Attempt #1) · Paper submit by M&E", action_type: "assessment", target: "EKH-2026-004", student_ref: "EKH-2026-004", student_name: "Paper cohort student", district: "East Khasi Hills", institution: "Programme-wide", status: "completed", detail: "Paper OMR entered by M&E", timestamp: iso(-1) },
      { id: "aud-10", actor: "Avenues Platform Lead", role: "Super Admin", action: "Assigned counsellor to student", action_type: "counselling", target: "EKH-2026-002 (Daphisha Lyngdoh)", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "applied", detail: `Linked to ${DEMO_COUNSELLOR_NAME} after 106Q completion`, timestamp: iso(-1) },
      { id: "aud-11", actor: "Daphisha Lyngdoh", role: "Student", action: "Requested 1-on-1 counselling session", action_type: "counselling", target: "EKH-2026-002 (REQ-EKH-001)", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "requested", detail: "Preferred online session · Career pathway discussion", timestamp: iso(0) },
      { id: "aud-12", actor: DEMO_COUNSELLOR_NAME, role: "Counsellor", action: "Opened counselling request", action_type: "counselling", target: "EKH-2026-002 (REQ-EKH-001)", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "requested", detail: "Viewed case from Individual counselling queue", timestamp: iso(0) },
      { id: "aud-13", actor: DEMO_COUNSELLOR_NAME, role: "Counsellor", action: "Accepted 1-on-1 counselling request", action_type: "counselling", target: "EKH-2026-002 (REQ-EKH-001)", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "acknowledged", detail: "Request moved to Session pending", timestamp: iso(0) },
      { id: "aud-14", actor: DEMO_COUNSELLOR_NAME, role: "Counsellor", action: "Created individual counselling session", action_type: "counselling", target: "EKH-2026-002 (REQ-EKH-001)", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "scheduled", detail: "Scheduled video session", timestamp: iso(0) },
      { id: "aud-15", actor: DEMO_COUNSELLOR_NAME, role: "Counsellor", action: "Completed 1-on-1 counselling session", action_type: "counselling", target: "EKH-2026-002 (REQ-EKH-003)", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "completed", detail: "Attendance present · Remarks saved to student profile", timestamp: iso(0) },
      { id: "aud-16", actor: DEMO_COUNSELLOR_NAME, role: "Counsellor", action: "Completed group counselling session", action_type: "counselling", target: "GRP-EKH-002", student_ref: "", student_name: "", district: "East Khasi Hills", institution: "St. Edmund's Higher Secondary School", status: "completed", detail: "Attendance recorded · Group report available for download", timestamp: iso(0) },
    ],
    meAudit: [
      { id: "mea-1", student_ref: "EKH-2026-002", student_name: "Daphisha Lyngdoh", action: "Verified into Programme Base", status: "verified", document: "ekh-2026-002-school-id.pdf", detail: "ID document checked against St. Edmund's register", by: "M&E Coordinator", at: iso(-1) },
      { id: "mea-2", student_ref: "EKH-2026-009", student_name: "Badashisha Wahlang", action: "Returned for correction", status: "returned", document: "—", detail: "Date of birth does not match school admission record", by: "M&E Coordinator", at: iso(-2) },
      { id: "mea-3", student_ref: "EKH-2026-012", student_name: "Balawan Sohkhlet", action: "Exception flagged", status: "exception", document: "—", detail: "Duplicate reference suspected in Pynursla upload", by: "M&E Coordinator", at: iso(-3) },
    ],
  };
}

/** Full in-memory store used by mock entities + portal fns. */
export function createMockStore(options: { counsellorEmail?: string } = {}) {
  const counsellorEmail = options.counsellorEmail || DEMO_COUNSELLOR;
  const students = buildMockStudents(counsellorEmail);
  const assessments = buildMockAssessments(students);
  syncStudentsToLatestAssessments(students, assessments);
  const groups = buildMockGroups(students, counsellorEmail);
  const extras = buildMockClientExtras();
  const superAdmin = buildMockSuperAdminState(students);

  return {
    Student: students,
    Assessment: assessments,
    CounsellingGroup: groups,
    ProfilingGroup: buildMockProfilingGroups(students, counsellorEmail),
    CounsellingRequest: buildMockRequests(students, counsellorEmail),
    GuidanceRecord: buildMockGuidance(students, counsellorEmail),
    FollowUp: buildMockFollowUps(students, counsellorEmail),
    MentorshipEvent: buildMockMentorship(counsellorEmail),
    MacroMentorshipSession: (() => {
      const profiling = buildMockProfilingGroups(students, counsellorEmail);
      const assigned = profiling.find((g) => g.macro_assigned);
      if (!assigned) return [];
      return [
        {
          id: "mms-1",
          group_id: assigned.id,
          group_name: assigned.name,
          group_ref: assigned.group_ref,
          member_refs: assigned.member_refs || [],
          domain: assigned.macro_profile_key === "biology" ? "Biology & Life Sciences" : assigned.name,
          session_date: "",
          status: "request",
          notes_by_ref: {},
          counsellor_email: assigned.counsellor_email,
          counsellor_name: assigned.counsellor_name,
          created_by_email: "admin@demo.avenues.local",
          created_date: iso(-1),
          updated_date: iso(-1),
        },
      ];
    })(),
    MacroMentorshipReport: [],
    GroupParticipant: buildMockParticipants(groups),
    SupportTicket: buildMockTickets(),
    Session: buildMockSessions(students),
    Pathway: buildMockPathways(),
    Programme: buildMockProgrammes(),
    User: [
      { id: "u-1", email: "student@demo.avenues.local", full_name: "Banri Khongwir", role: "user", workspace: "student" },
      { id: "u-2", email: counsellorEmail, full_name: DEMO_COUNSELLOR_NAME, role: "counsellor", workspace: "counsellor" },
      { id: "u-3", email: "admin@demo.avenues.local", full_name: "Admin Demo", role: "admin", workspace: "admin" },
      { id: "u-4", email: "client@demo.avenues.local", full_name: "Client Demo", role: "user", workspace: "client" },
      { id: "u-5", email: "me@demo.avenues.local", full_name: "M&E Coordinator", role: "me", workspace: "me" },
      { id: "u-6", email: "super_admin@demo.avenues.local", full_name: "Avenues Platform Lead", role: "admin", workspace: "super_admin" },
    ],
    ClientReportLog: [
      { id: "crl-1", report_key: "impact", report_name: "Impact summary", status: "downloaded", generated_by_email: "client@demo.avenues.local", created_date: iso(-2) },
    ],
    RetakeRequest: [
      {
        id: "ret-1",
        request_ref: "RET-EKH-001",
        student_id: students[2]?.id || "stu-3",
        student_ref: students[2]?.student_ref || "EKH-2026-003",
        student_name: students[2]?.full_name || "Baiamonlang Syiem",
        student_email: students[2]?.email || "baiamonlang.syiem@student.demo",
        institution: students[2]?.institution || SCHOOLS[2].name,
        district: students[2]?.district || "East Khasi Hills",
        previous_attempt: 1,
        previous_date: daysFromNow(-12),
        reason: "Switched elective stream from Commerce to Humanities and want updated career recommendations.",
        status: "pending_approval",
        requested_at: iso(-1),
        reviewed_by: "",
        reviewed_at: "",
        remarks: "",
        issued_code: "",
      },
    ],
    StudentCorrection: [],
    BulkUploadBatch: [],
    AdminTask: [],
    AdminReportLog: [],
    // portal helpers — single Student list (no _adminStudents copy)
    _corrections: buildMockCorrections(students),
    _batches: buildMockBatches(),
    _tasks: buildMockTasks(),
    _adminReports: buildMockAdminReports(),
    _verificationEvents: [],
    _clientExtras: extras,
    _superAdmin: superAdmin,
    _notifications: [
      {
        id: "not-1",
        student_ref: "EKH-2026-001",
        title: "Registration added to Registration Base",
        message: "Your registration EKH-2026-001 is submitted and awaiting M&E ID document verification.",
        type: "verification",
        read: false,
        timestamp: iso(-1),
      },
      {
        id: "not-2",
        student_ref: "EKH-2026-009",
        title: "Action required: Returned by M&E",
        message: "Date of birth does not match school admission record. Please update your profile and resubmit for M&E verification.",
        type: "correction",
        read: false,
        timestamp: iso(-2),
      },
      {
        id: "not-3",
        student_ref: "EKH-2026-002",
        title: "1-on-1 & Group session reports available",
        message: "Dr. Ibadahun Lyngdoh published your Career Action Plan and session summaries. Download PDF anytime.",
        type: "counselling",
        read: false,
        timestamp: iso(0),
      },
    ],
    _careerHistory: [
      {
        id: "ch-1",
        student_ref: "EKH-2026-002",
        item_type: "Career",
        title: "Allied Health & Nursing Specialist",
        cluster: "Healthcare & Life Sciences",
        action: "Shortlisted after 1-on-1 session",
        date: daysFromNow(-2),
      },
      {
        id: "ch-2",
        student_ref: "EKH-2026-002",
        item_type: "Course",
        title: "B.Sc. Nursing (4 Years)",
        cluster: "Medical & Allied Health",
        action: "Saved from Career Explorer",
        date: daysFromNow(-1),
      },
      {
        id: "ch-3",
        student_ref: "EKH-2026-004",
        item_type: "Simulation",
        title: "Science (PCB) -> Allied Health Pathway",
        cluster: "Healthcare & Life Sciences",
        action: "Simulated eligibility & entrance roadmap",
        date: daysFromNow(-1),
      },
    ],
  };
}

let cachedStore: any = null;
/** Bumps on every successful localStorage write — used to abort stale reloads. */
let storeWriteEpoch = 0;

function loadStoreFromStorage() {
  if (typeof window === "undefined") return null;
  try {
    let raw = window.localStorage.getItem(STORE_STORAGE_KEY);
    if (!raw) {
      for (const key of LEGACY_STORE_KEYS) {
        raw = window.localStorage.getItem(key);
        if (raw) break;
      }
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.Student)) return null;
    parsed.Student = migrateStudentCollection(parsed.Student);
    // Drop deprecated Admin copy — quality already on Student after migrate
    if (parsed._adminStudents) {
      const qualityById = new Map(
        (parsed._adminStudents || []).map((row: any) => [row.id, row.quality]),
      );
      parsed.Student = parsed.Student.map((s: any) => ({
        ...s,
        quality: s.quality || qualityById.get(s.id) || s.quality,
      }));
      delete parsed._adminStudents;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function persistMockStore(store = cachedStore) {
  if (typeof window === "undefined" || !store) return;
  try {
    window.localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(store));
    storeWriteEpoch += 1;
  } catch {
    // Ignore storage quota or private mode failures; memory store stays active.
  }
}

/** @deprecated No-op — Admin reads store.Student directly. Kept so callers compile. */
export function syncAdminStudentsFromStudents(store = getMockStore()) {
  if (!store?.Student) return;
  store.Student = migrateStudentCollection(store.Student);
  delete store._adminStudents;
}

function hydrateMockStore(restored: any | null) {
  // Only rewrite localStorage when we create a fresh store or migrate fields.
  // Blind re-persist of a stale read was wiping MacroMentorshipSession assigns.
  let dirty = !restored;
  cachedStore = restored || createMockStore();
  if (cachedStore?.Student) {
    cachedStore.Student = migrateStudentCollection(cachedStore.Student);
    if (cachedStore._adminStudents) dirty = true;
    delete cachedStore._adminStudents;
  }
  // Older demo stores may predate Macro Mentorship collections
  if (!Array.isArray(cachedStore.MacroMentorshipSession)) {
    cachedStore.MacroMentorshipSession = [];
    dirty = true;
  }
  if (!Array.isArray(cachedStore.MacroMentorshipReport)) {
    cachedStore.MacroMentorshipReport = [];
    dirty = true;
  }
  if (!Array.isArray(cachedStore.ProfilingGroup)) {
    cachedStore.ProfilingGroup = buildMockProfilingGroups(cachedStore.Student || []);
    dirty = true;
  }
  if (cachedStore._superAdmin?.rbacMatrix) {
    const defaults = [
      { key: "counsellor_assign", label: "Manage counsellor accounts & student assignments", student: "—", me: "—", counsellor: "View assigned", admin: "Restricted", super_admin: "Full control", client: "—" },
      { key: "content_library", label: "Manage Career, College, Exam & Question libraries", student: "View only", me: "View only", counsellor: "View only", admin: "View only", super_admin: "Full control", client: "—" },
      { key: "counselling_booking", label: "Request / schedule counselling sessions", student: "Request only", me: "—", counsellor: "Assigned", admin: "View status", super_admin: "Full control", client: "—" },
    ];
    defaults.forEach((def) => {
      if (!cachedStore._superAdmin.rbacMatrix.some((r: any) => r.key === def.key)) {
        cachedStore._superAdmin.rbacMatrix.push(def);
        dirty = true;
      }
    });
    const contentRow = cachedStore._superAdmin.rbacMatrix.find((r: any) => r.key === "content_library");
    if (contentRow && String(contentRow.admin).toLowerCase() === "restricted") {
      contentRow.admin = "View only";
      dirty = true;
    }
    const verifyRow = cachedStore._superAdmin.rbacMatrix.find((r: any) => r.key === "me_verification");
    if (verifyRow && String(verifyRow.admin).toLowerCase() === "view only") {
      verifyRow.admin = "Approve";
      dirty = true;
    }
  }
  if (dirty) persistMockStore(cachedStore);
  return cachedStore;
}

export function getMockStore() {
  if (!cachedStore) {
    hydrateMockStore(loadStoreFromStorage());
  }
  return cachedStore;
}

/** Re-read localStorage into the in-memory cache (cross-tab admin → counsellor sync). */
export function reloadMockStoreFromStorage() {
  if (typeof window === "undefined") return getMockStore();
  const epochAtStart = storeWriteEpoch;
  const restored = loadStoreFromStorage();
  if (!restored) return getMockStore();
  // Same-tab assign wrote while we were reading — keep the newer in-memory store.
  if (epochAtStart !== storeWriteEpoch) return getMockStore();
  return hydrateMockStore(restored);
}

export function resetMockStore(options: { counsellorEmail?: string } = {}) {
  cachedStore = createMockStore(options);
  persistMockStore(cachedStore);
  return cachedStore;
}

export { DEMO_COUNSELLOR, DEMO_COUNSELLOR_NAME, SCHOOLS };
