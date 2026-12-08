import { getMockStore } from "@/lib/mockData";
import { readDemoSession } from "@/lib/demoAuth";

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
  const rawStudents = store.Student || [];
  const extras = store._clientExtras || {};

  const students = rawStudents.map((student) => ({
    id: student.id,
    ref: student.student_ref,
    name: student.full_name,
    institution: student.school,
    district: student.district || "East Khasi Hills",
    block: student.block,
    category: student.institution_category || "government",
    gender: student.gender || "not_recorded",
    age_group: ageGroupOf(student.date_of_birth),
    grade: student.grade,
    cohort: student.cohort,
    registration_status: student.registration_status,
    registration_date: student.registered_on,
    verified: student.registration_status === "verified",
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
  }));

  const assessments = (store.Assessment || []).map((row) => ({
    id: row.id,
    student_ref: row.student_ref,
    student_email: row.student_email,
    type: row.type,
    status: row.status,
    completed_on: row.completed_on || row.taken_date,
    interest_primary: row.interest_primary,
    aptitude_top: row.aptitude_top,
    verbal: row.verbal,
    numerical: row.numerical,
    spatial: row.spatial,
    reasoning: row.reasoning,
  }));

  const programmes = store.Programme || [];

  return {
    generated_at: new Date().toISOString(),
    scope: {
      programme: "EKH-IYEP",
      programme_name: "East Khasi Hills District Integrated Youth Empowerment Programme",
      districts: ["East Khasi Hills"],
      target: programmes.reduce((total, programme) => total + (programme.students_target || 0), 0) || 2400,
      period_start: programmes[0]?.start_date || "2025-06-01",
      period_end: programmes[0]?.end_date || "2026-05-31",
    },
    permissions: {
      views: ["overview", "participation", "outcomes", "governance", "reports"],
      downloads: true,
      finance: true,
      scope: "district",
      source: "demo",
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
      incomplete: students.filter((student) => !student.institution || !student.grade).length,
    },
  };
}
