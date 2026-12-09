import { getMockStore } from "@/lib/mockData";
import { readDemoSession } from "@/lib/demoAuth";
import { DEFAULT_PERMISSIONS } from "@/lib/client-permissions";
import { workspaceOf } from "@/lib/workspaces";
import { hasRbacPermission } from "@/lib/rbac";

function ageGroupOf(dob) {
  const year = Number(String(dob || "").slice(0, 4));
  if (!year) return "not_recorded";
  const age = new Date().getFullYear() - year;
  if (age <= 14) return "13-14";
  if (age <= 16) return "15-16";
  if (age <= 18) return "17-18";
  if (age <= 21) return "19-21";
  return "22+";
}

export async function getClientDataset() {
  const store = getMockStore();
  const demo = readDemoSession();
  if (demo && !["client", "admin", "super_admin"].includes(workspaceOf(demo))) {
    throw Object.assign(
      new Error("This workspace is restricted to Client accounts."),
      { status: 403 },
    );
  }
  const rawStudents = store.Student || [];
  const extras = store._clientExtras || {};

  const students = rawStudents.map((student) => {
    const classYear = String(student.class_year || student.grade || "").trim();
    const category = student.institution_category || student.category || "government";
    const registeredOn = student.registered_on || student.registration_date || "";
    return {
      id: student.id,
      ref: student.student_ref,
      name: student.full_name,
      institution: student.school,
      district: student.district || "East Khasi Hills",
      block: student.block,
      // Client analytics buckets use institution_category + class_year (requirements: class-wise).
      institution_category: category,
      category,
      gender: student.gender || "not_recorded",
      age_group: ageGroupOf(student.date_of_birth),
      grade: classYear,
      class_year: classYear,
      cohort: student.cohort,
      registration_status: student.registration_status,
      registration_date: registeredOn,
      registered_on: registeredOn,
      verified: student.registration_status === "verified" || student.programme_base === true,
      assessment_status: student.assessment_status,
      assessment_completed_on: ["completed", "reviewed"].includes(student.assessment_status)
        ? String(student.last_activity || "").slice(0, 10)
        : "",
      profile: student.interest_cluster || "",
      counselling_status: student.referral_status || "none",
      group_status: student.group_status || "not_assigned",
      guidance_status: student.pathway_status || "not_started",
      follow_up_status: student.follow_up_status || "none",
      mentorship_status: "none",
    };
  });

  const studentByRef = new Map(students.map((student) => [student.ref, student]));

  const assessments = (store.Assessment || []).map((row) => {
    const student = studentByRef.get(row.student_ref);
    return {
      id: row.id,
      student_ref: row.student_ref,
      student_email: row.student_email,
      type: row.type,
      status: row.status,
      completed_on: row.completed_on || row.taken_date,
      interest_primary: row.interest_primary,
      aptitude_top: row.aptitude_top,
      aptitude_scores: row.aptitude_scores,
      numerical: row.numerical,
      verbal: row.verbal,
      spatial: row.spatial,
      clerical: row.clerical,
      closure: row.closure,
      psychomotor: row.psychomotor,
      reasoning: row.reasoning,
      mechanical: row.mechanical,
      class_year: row.class_year || student?.class_year || "",
      cohort: row.cohort || student?.cohort || "",
      institution: row.institution || student?.institution || "",
      district: row.district || student?.district || "",
      gender: row.gender || student?.gender || "",
    };
  });

  const programmes = store.Programme || [];

  const masterDistricts = (store._superAdmin?.masterData?.districts || [])
    .filter((d) => d?.active !== false)
    .map((d) => d.name);
  const districtsScope = masterDistricts.length ? masterDistricts : ["East Khasi Hills"];
  const canViewParticipation = hasRbacPermission("client", "student_records_view", "view");
  const canViewAssessment = hasRbacPermission("client", "assessments_manage", "view");
  const canClientExport = hasRbacPermission("client", "programme_settings", "export");

  return {
    generated_at: new Date().toISOString(),
    scope: {
      programme: "EKH-IYEP",
      programme_name: "East Khasi Hills District Integrated Youth Empowerment Programme",
      districts: districtsScope,
      target: programmes.reduce((total, programme) => total + (programme.students_target || 0), 0) || 2400,
      period_start: programmes[0]?.start_date || "2025-06-01",
      period_end: programmes[0]?.end_date || "2026-05-31",
    },
    permissions: {
      views: {
        ...DEFAULT_PERMISSIONS.views,
        participation: canViewParticipation,
        assessment: canViewAssessment,
      },
      downloads: {
        pdf: canClientExport,
        excel: canClientExport,
        csv: canClientExport,
        package: canClientExport,
        impact: canClientExport,
        institution: canClientExport,
        assessment: canClientExport && canViewAssessment,
        counsellor: canClientExport,
        individual: false,
      },
      finance: false,
      scope: { districts: districtsScope, blocks: [], institutions: [] },
      source: "rbac_synced",
      organisation: demo?.full_name ? `${demo.full_name} organisation` : "District client",
    },
    students,
    assessments,
    groups: store.CounsellingGroup || [],
    requests: store.CounsellingRequest || [],
    guidance: store.GuidanceRecord || [],
    followUps: store.FollowUp || [],
    mentorship: store.MentorshipEvent || [],
    programmes,
    tickets: store.SupportTicket || [],
    deliverables: extras.deliverables || [],
    milestones: extras.milestones || [],
    incidents: extras.incidents || [],
    health: extras.health || null,
    finance: extras.finance || [],
    exportLog: {
      generated: 6,
      downloaded: 4,
      prepared: 2,
      lastActivity: new Date().toISOString(),
    },
    quality: {
      duplicateEmails: 1,
      duplicateNames: 1,
      incomplete: students.filter((student) => !student.institution || !student.class_year).length,
    },
  };
}
